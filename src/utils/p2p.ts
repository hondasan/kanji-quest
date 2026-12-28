import Peer, { type DataConnection } from 'peerjs';
import type { P2PMessage, P2PRole, P2PTransport } from '../types/game';

/** 紛らわしい文字（0/O, 1/I/L）を除いたルームコード文字セット */
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateRoomCode(length = 4): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function normalizeRoomCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

type InternalEnvelope =
  | { kind: 'HELLO'; senderId: string }
  | { kind: 'HELLO_ACK'; senderId: string }
  | { kind: 'BYE'; senderId: string }
  | { kind: 'MSG'; senderId: string; payload: P2PMessage };

export type ConnectionPhase =
  | 'idle'
  | 'hosting'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export interface P2PCallbacks {
  onPhaseChange?: (phase: ConnectionPhase, detail?: string) => void;
  onTransportChange?: (transport: P2PTransport) => void;
  onMessage?: (msg: P2PMessage) => void;
}

/**
 * PeerJS（WebRTC）＋ BroadcastChannel（同一ブラウザ2タブ用フォールバック）
 * デュアルトランスポート P2P クライアント
 */
export class P2PClient {
  private readonly senderId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  private roomCode = '';
  private role: P2PRole = 'host';
  private transport: P2PTransport = 'none';
  private phase: ConnectionPhase = 'idle';
  private callbacks: P2PCallbacks = {};

  private bc: BroadcastChannel | null = null;
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private connectTimer: number | null = null;
  private localProbeTimer: number | null = null;
  private destroyed = false;

  public setCallbacks(callbacks: P2PCallbacks): void {
    this.callbacks = callbacks;
  }

  public getTransport(): P2PTransport {
    return this.transport;
  }

  public getPhase(): ConnectionPhase {
    return this.phase;
  }

  public getRole(): P2PRole {
    return this.role;
  }

  public getRoomCode(): string {
    return this.roomCode;
  }

  private setPhase(phase: ConnectionPhase, detail?: string): void {
    this.phase = phase;
    this.callbacks.onPhaseChange?.(phase, detail);
  }

  private setTransport(transport: P2PTransport): void {
    this.transport = transport;
    this.callbacks.onTransportChange?.(transport);
  }

  /**
   * ホストとして部屋を作成（BroadcastChannel & PeerJS 同時待ち受け）
   */
  public hostRoom(rawCode: string): void {
    this.cleanupConnections();
    this.destroyed = false;
    this.role = 'host';
    this.roomCode = normalizeRoomCode(rawCode);
    this.setPhase('hosting', 'あいての参加を待っています…');

    // 1. 同一ブラウザ2タブ用の BroadcastChannel を即座に待ち受け
    this.setupBroadcastChannel(this.roomCode, 'host');

    // 2. 同時に PeerJS WebRTC シグナリングへ登録（失敗してもローカル接続は生かす）
    try {
      const peerId = `kanjiquest-room-${this.roomCode}`;
      const peer = new Peer(peerId, { debug: 0 });
      this.peer = peer;

      peer.on('open', () => {
        if (this.destroyed || this.phase === 'connected') return;
        this.setPhase('hosting', 'WebRTC・同じブラウザ2タブ両方で参加できます');
      });

      peer.on('connection', (incoming) => {
        if (this.destroyed || this.transport === 'local') {
          incoming.close();
          return;
        }
        this.attachWebRTCConnection(incoming);
      });

      peer.on('error', () => {
        if (this.destroyed || this.phase === 'connected') return;
        // PeerJSが繋がらない環境でもBroadcastChannelで2タブ検証可能にする
        this.setPhase(
          'hosting',
          'オフライン/ローカルモードで待機中（同じブラウザの別タブで参加できます）',
        );
      });
    } catch {
      this.setPhase(
        'hosting',
        'ローカルモードで待機中（同じブラウザの別タブで参加できます）',
      );
    }
  }

  /**
   * ゲストとして部屋へ参加（まずローカル2タブを350ms確認、応答なければPeerJS）
   */
  public joinRoom(rawCode: string): void {
    const code = normalizeRoomCode(rawCode);
    if (!code) {
      this.setPhase('error', 'あいことばを入力してください');
      return;
    }

    this.cleanupConnections();
    this.destroyed = false;
    this.role = 'guest';
    this.roomCode = code;
    this.setPhase('connecting', `部屋「${code}」を探しています…`);

    // まず BroadcastChannel で同一ブラウザホストへ挨拶
    if (typeof BroadcastChannel !== 'undefined') {
      this.setupBroadcastChannel(code, 'guest');
      this.postBc({ kind: 'HELLO', senderId: this.senderId });

      this.localProbeTimer = window.setTimeout(() => {
        this.localProbeTimer = null;
        if (this.destroyed || this.phase === 'connected') return;
        // ローカル応答なし → WebRTC (PeerJS) で接続
        this.connectViaWebRTC(code);
      }, 350);
    } else {
      this.connectViaWebRTC(code);
    }
  }

  private setupBroadcastChannel(code: string, mode: P2PRole): void {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      const bc = new BroadcastChannel(`kanjiquest-bc-${code}`);
      this.bc = bc;
      bc.onmessage = (event: MessageEvent<InternalEnvelope>) => {
        if (this.destroyed) return;
        const data = event.data;
        if (!data || data.senderId === this.senderId) return;

        if (data.kind === 'HELLO' && mode === 'host') {
          if (this.transport === 'webrtc') return;
          this.setTransport('local');
          this.postBc({ kind: 'HELLO_ACK', senderId: this.senderId });
          this.setPhase('connected', '同じブラウザの2タブ接続に成功！');
          return;
        }

        if (data.kind === 'HELLO_ACK' && mode === 'guest') {
          this.clearTimers();
          this.setTransport('local');
          this.setPhase('connected', '同じブラウザの2タブ接続に成功！');
          return;
        }

        if (data.kind === 'BYE') {
          this.handleRemoteDisconnect('あいてが接続を終了しました');
          return;
        }

        if (data.kind === 'MSG' && this.transport === 'local') {
          this.callbacks.onMessage?.(data.payload);
        }
      };
    } catch {
      // BroadcastChannel非対応環境は無視
    }
  }

  private connectViaWebRTC(code: string): void {
    if (this.destroyed) return;
    this.setPhase('connecting', `WebRTCで部屋「${code}」へ接続中…`);

    try {
      const peer = new Peer({ debug: 0 });
      this.peer = peer;

      this.connectTimer = window.setTimeout(() => {
        if (this.destroyed || this.phase === 'connected') return;
        this.setPhase(
          'error',
          '接続がタイムアウトしました。ルームコードを確認してもう一度お試しください。',
        );
        this.cleanupConnections();
      }, 10000);

      peer.on('open', () => {
        if (this.destroyed || this.transport === 'local') return;
        const targetId = `kanjiquest-room-${code}`;
        const conn = peer.connect(targetId, { reliable: true });
        this.attachWebRTCConnection(conn);
      });

      peer.on('error', () => {
        if (this.destroyed || this.phase === 'connected') return;
        this.clearTimers();
        this.setPhase(
          'error',
          '部屋が見つからないか、通信に接続できませんでした。',
        );
      });
    } catch {
      this.clearTimers();
      this.setPhase('error', 'WebRTCの初期化に失敗しました。');
    }
  }

  private attachWebRTCConnection(conn: DataConnection): void {
    this.conn = conn;

    conn.on('open', () => {
      if (this.destroyed) return;
      this.clearTimers();
      this.setTransport('webrtc');
      this.setPhase('connected', 'WebRTCで接続しました！');
    });

    conn.on('data', (raw) => {
      if (this.destroyed) return;
      const env = raw as InternalEnvelope;
      if (env?.kind === 'BYE') {
        this.handleRemoteDisconnect('あいてが接続を終了しました');
        return;
      }
      if (env?.kind === 'MSG') {
        this.callbacks.onMessage?.(env.payload);
      } else if (raw && typeof raw === 'object' && 'type' in (raw as object)) {
        this.callbacks.onMessage?.(raw as P2PMessage);
      }
    });

    conn.on('close', () => {
      if (this.destroyed) return;
      this.handleRemoteDisconnect('あいてとの通信が切断されました');
    });

    conn.on('error', () => {
      if (this.destroyed) return;
      this.handleRemoteDisconnect('通信エラーが発生しました');
    });
  }

  private handleRemoteDisconnect(message: string): void {
    if (this.phase === 'disconnected') return;
    this.setPhase('disconnected', message);
  }

  private postBc(envelope: InternalEnvelope): void {
    try {
      this.bc?.postMessage(envelope);
    } catch {
      // ignore
    }
  }

  public send(payload: P2PMessage): void {
    const env: InternalEnvelope = {
      kind: 'MSG',
      senderId: this.senderId,
      payload,
    };

    if (this.transport === 'local') {
      this.postBc(env);
      return;
    }

    if (this.transport === 'webrtc' && this.conn?.open) {
      try {
        this.conn.send(env);
      } catch {
        this.handleRemoteDisconnect('送信に失敗しました');
      }
    }
  }

  private clearTimers(): void {
    if (this.connectTimer !== null) {
      window.clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    if (this.localProbeTimer !== null) {
      window.clearTimeout(this.localProbeTimer);
      this.localProbeTimer = null;
    }
  }

  private cleanupConnections(): void {
    this.clearTimers();
    if (this.transport === 'local') {
      this.postBc({ kind: 'BYE', senderId: this.senderId });
    } else if (this.transport === 'webrtc' && this.conn?.open) {
      try {
        this.conn.send({ kind: 'BYE', senderId: this.senderId } as InternalEnvelope);
      } catch {
        // ignore
      }
    }

    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // ignore
      }
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
    if (this.bc) {
      try {
        this.bc.close();
      } catch {
        // ignore
      }
      this.bc = null;
    }
    this.transport = 'none';
  }

  public destroy(): void {
    this.destroyed = true;
    this.cleanupConnections();
    this.phase = 'idle';
  }
}
