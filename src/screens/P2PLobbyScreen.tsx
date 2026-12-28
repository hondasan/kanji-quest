import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Link2,
  Loader2,
  Shield,
  Swords,
  Timer,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  HandicapConfig,
  P2PMessage,
  P2PMode,
  P2PRole,
  P2PTransport,
  PlayerSaveData,
} from '../types/game';
import { generateP2PQuestionIds } from '../utils/gameLogic';
import {
  generateRoomCode,
  normalizeRoomCode,
  type ConnectionPhase,
  type P2PClient,
} from '../utils/p2p';

interface P2PLobbyScreenProps {
  client: P2PClient;
  save: PlayerSaveData;
  initialRoomCode?: string;
  onUpdatePlayerName: (name: string) => void;
  onUpdateHandicap: (handicap: HandicapConfig) => void;
  onMatchStart: (params: {
    role: P2PRole;
    mode: P2PMode;
    roomCode: string;
    seed: number;
    questionIds: string[];
    startAt: number;
    playerName: string;
    opponentName: string;
    playerHandicap: HandicapConfig;
    opponentHandicap: HandicapConfig;
  }) => void;
  onBack: () => void;
}

export const P2PLobbyScreen: React.FC<P2PLobbyScreenProps> = ({
  client,
  save,
  initialRoomCode,
  onUpdatePlayerName,
  onUpdateHandicap,
  onMatchStart,
  onBack,
}) => {
  const [tab, setTab] = useState<'host' | 'guest'>(
    initialRoomCode ? 'guest' : 'host',
  );
  const [roomCode, setRoomCode] = useState<string>(() =>
    initialRoomCode ? normalizeRoomCode(initialRoomCode) : '',
  );
  const [playerName, setPlayerName] = useState<string>(save.playerName);
  const [mode, setMode] = useState<P2PMode>('hp');
  const [phase, setPhase] = useState<ConnectionPhase>('idle');
  const [statusDetail, setStatusDetail] = useState<string>('');
  const [transport, setTransport] = useState<P2PTransport>('none');
  const [copied, setCopied] = useState<'code' | 'url' | null>(null);

  const [myReady, setMyReady] = useState(false);
  const [opponentReady, setOpponentReady] = useState(false);
  const [opponentName, setOpponentName] = useState('あいて');
  const [opponentHandicap, setOpponentHandicap] = useState<HandicapConfig>({
    hpMultiplier: 1,
    alwaysShowHint: false,
    dummyMode: 'standard',
  });
  const [countdown, setCountdown] = useState<number | null>(null);

  const pendingMatchRef = useRef<{
    role: P2PRole;
    mode: P2PMode;
    roomCode: string;
    seed: number;
    questionIds: string[];
    startAt: number;
  } | null>(null);

  const stateRef = useRef({
    tab,
    roomCode,
    playerName,
    opponentName,
    handicap: save.handicap,
    opponentHandicap,
    mode,
  });
  stateRef.current = {
    tab,
    roomCode,
    playerName,
    opponentName,
    handicap: save.handicap,
    opponentHandicap,
    mode,
  };

  useEffect(() => {
    client.setCallbacks({
      onPhaseChange: (nextPhase, detail) => {
        setPhase(nextPhase);
        setStatusDetail(detail ?? '');
        if (nextPhase === 'connected') {
          setOpponentReady(false);
          setMyReady(false);
        }
      },
      onTransportChange: (t) => setTransport(t),
      onMessage: (msg: P2PMessage) => {
        if (msg.type === 'READY') {
          setOpponentReady(true);
          setOpponentName(msg.name || 'あいて');
          setOpponentHandicap(msg.handicap);
          return;
        }
        if (msg.type === 'MATCH_START') {
          const s = stateRef.current;
          pendingMatchRef.current = {
            role: 'guest',
            mode: msg.mode,
            roomCode: s.roomCode,
            seed: msg.seed,
            questionIds: msg.questionIds,
            startAt: msg.startAt,
          };
          setCountdown(3);
        }
      },
    });
  }, [client]);

  // ?room=XXXX が渡されたら自動で接続開始
  useEffect(() => {
    if (initialRoomCode) {
      const normalized = normalizeRoomCode(initialRoomCode);
      setRoomCode(normalized);
      setTab('guest');
      client.joinRoom(normalized);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRoomCode]);

  // 同期カウントダウン 3, 2, 1, GO!
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      const match = pendingMatchRef.current;
      const s = stateRef.current;
      if (match) {
        onMatchStart({
          ...match,
          playerName: s.playerName.trim() || '漢字ファイター',
          opponentName: s.opponentName || 'あいて',
          playerHandicap: s.handicap,
          opponentHandicap: s.opponentHandicap,
        });
      }
      return;
    }
    const timer = window.setTimeout(() => setCountdown((c) => (c ?? 1) - 1), 750);
    return () => window.clearTimeout(timer);
  }, [countdown, onMatchStart]);

  // ホストが双方 READY になったら自動で MATCH_START 発行
  useEffect(() => {
    if (tab !== 'host' || !myReady || !opponentReady || countdown !== null) return;
    const seed = Math.floor(Math.random() * 1_000_000_000) + 1;
    const questionIds = generateP2PQuestionIds(seed, mode === 'score' ? 35 : 24);
    const startAt = Date.now() + 2400;

    client.send({
      type: 'MATCH_START',
      mode,
      seed,
      questionIds,
      startAt,
    });

    pendingMatchRef.current = {
      role: 'host',
      mode,
      roomCode,
      seed,
      questionIds,
      startAt,
    };
    setCountdown(3);
  }, [tab, myReady, opponentReady, countdown, mode, roomCode, client]);

  const handleCreateRoom = () => {
    onUpdatePlayerName(playerName);
    const newCode = generateRoomCode(4);
    setRoomCode(newCode);
    setMyReady(false);
    setOpponentReady(false);
    client.hostRoom(newCode);
  };

  const handleJoinRoom = () => {
    onUpdatePlayerName(playerName);
    const normalized = normalizeRoomCode(roomCode);
    if (!normalized) return;
    setRoomCode(normalized);
    setMyReady(false);
    setOpponentReady(false);
    client.joinRoom(normalized);
  };

  const handleToggleReady = () => {
    onUpdatePlayerName(playerName);
    const nextReady = !myReady;
    setMyReady(nextReady);
    if (nextReady) {
      client.send({
        type: 'READY',
        name: playerName.trim() || '漢字ファイター',
        handicap: save.handicap,
      });
    }
  };

  const inviteUrl =
    typeof window !== 'undefined' && roomCode
      ? `${window.location.origin}${window.location.pathname}?room=${roomCode}`
      : '';

  const copyText = async (text: string, kind: 'code' | 'url') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      // ignore
    }
  };

  const handleBack = () => {
    client.destroy();
    onBack();
  };

  return (
    <div className="min-h-[100dvh] bg-washi-dark overflow-y-auto scroll-subtle">
      <div className="max-w-lg mx-auto px-4 pt-4 pb-10 flex flex-col gap-4">
        {/* ヘッダー */}
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold hover:bg-slate-700 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>ホーム</span>
          </button>

          <h1 className="font-brush text-2xl text-amber-200 flex items-center gap-1.5">
            <Users className="w-5 h-5 text-rose-400" />
            P2P ふたり対戦
          </h1>
        </header>

        {/* 名前入力 */}
        <div className="rounded-2xl bg-[#181e30]/90 border border-slate-700/80 p-3.5">
          <label className="block text-[11px] font-bold text-slate-400 mb-1">
            あなたの名前（最大12文字）
          </label>
          <input
            type="text"
            value={playerName}
            maxLength={12}
            onChange={(e) => setPlayerName(e.target.value)}
            onBlur={() => onUpdatePlayerName(playerName)}
            className="w-full rounded-xl bg-slate-900 border border-slate-600 focus:border-amber-400 px-3 py-2 text-sm font-bold text-white outline-none"
            placeholder="漢字ファイター"
          />
        </div>

        {/* 未接続時：作成 / 参加タブ */}
        {phase !== 'connected' && (
          <div className="rounded-2xl bg-[#181e30]/95 border border-amber-400/35 p-4 flex flex-col gap-3.5">
            <div className="grid grid-cols-2 gap-1.5 bg-slate-900 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setTab('host');
                  client.destroy();
                  setPhase('idle');
                  setStatusDetail('');
                }}
                className={`py-2 rounded-lg text-xs font-black transition ${
                  tab === 'host'
                    ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                部屋をつくる（ホスト）
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('guest');
                  client.destroy();
                  setPhase('idle');
                  setStatusDetail('');
                }}
                className={`py-2 rounded-lg text-xs font-black transition ${
                  tab === 'guest'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                あいことばで入る
              </button>
            </div>

            {tab === 'host' ? (
              <div className="flex flex-col gap-3">
                {!roomCode || phase === 'idle' ? (
                  <button
                    type="button"
                    onClick={handleCreateRoom}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 border-2 border-amber-200/70 text-white font-black text-base shadow-lg hover:brightness-110 active:scale-[0.98] transition"
                  >
                    対戦ルームを作成する
                  </button>
                ) : (
                  <div className="text-center flex flex-col gap-2.5">
                    <div className="text-xs font-bold text-slate-300">
                      このルームコードを相手につたえてね！
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <div className="px-6 py-3 rounded-2xl bg-slate-950 border-2 border-amber-400 text-3xl font-black tracking-[0.28em] text-amber-300 select-all">
                        {roomCode}
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(roomCode, 'code')}
                        className="p-3 rounded-xl bg-slate-800 border border-slate-600 text-slate-200 hover:bg-slate-700"
                        title="コードをコピー"
                      >
                        {copied === 'code' ? (
                          <Check className="w-5 h-5 text-emerald-400" />
                        ) : (
                          <Copy className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyText(inviteUrl, 'url')}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-cyan-900/60 border border-cyan-400/50 text-cyan-200 text-xs font-bold hover:bg-cyan-800/70 transition"
                    >
                      {copied === 'url' ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-300" />
                          招待URLをコピーしました！
                        </>
                      ) : (
                        <>
                          <Link2 className="w-4 h-4" />
                          招待URLをコピー（?room={roomCode}）
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-center gap-2 text-xs font-bold text-amber-200 mt-1">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{statusDetail || 'あいての参加を待っています…'}</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(normalizeRoomCode(e.target.value))}
                  placeholder="例: K7M4"
                  className="w-full text-center tracking-[0.25em] text-2xl font-black uppercase rounded-xl bg-slate-950 border-2 border-cyan-400/60 focus:border-cyan-300 py-3 text-cyan-200 outline-none"
                />
                <button
                  type="button"
                  disabled={!roomCode || phase === 'connecting'}
                  onClick={handleJoinRoom}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 border-2 border-cyan-200/70 text-white font-black text-base shadow-lg hover:brightness-110 active:scale-[0.98] transition disabled:opacity-50"
                >
                  {phase === 'connecting' ? '接続中…' : '部屋に入る'}
                </button>
              </div>
            )}

            {(phase === 'error' || phase === 'disconnected') && (
              <div className="rounded-xl bg-rose-950/60 border border-rose-400/60 p-3 text-xs font-bold text-rose-200 flex items-center gap-2">
                <WifiOff className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{statusDetail || '接続できませんでした。'}</span>
              </div>
            )}

            <div className="text-[11px] text-slate-400 text-center leading-relaxed">
              💡 同じブラウザで別タブを開いてルームコードを入力すると、その場で2人対戦テストができます。
            </div>
          </div>
        )}

        {/* 接続済み：ルール・個別ハンデ・準備OK */}
        {phase === 'connected' && (
          <div className="rounded-2xl bg-[#181e30]/95 border-2 border-emerald-400/60 p-4 flex flex-col gap-3.5 shadow-xl">
            <div className="flex items-center justify-between text-xs font-black">
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <Wifi className="w-4 h-4" />
                接続完了（{transport === 'local' ? 'ローカル2タブ' : 'WebRTC'}）
              </span>
              <span className="text-amber-300">部屋: {roomCode}</span>
            </div>

            {/* 対戦ルール選択（ホストのみ変更可） */}
            <div>
              <div className="text-[11px] font-bold text-slate-400 mb-1.5">
                対戦ルール {tab === 'guest' && '（ホストが設定）'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={tab === 'guest'}
                  onClick={() => setMode('hp')}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    mode === 'hp'
                      ? 'bg-rose-500/25 border-rose-400 text-white'
                      : 'bg-slate-900/70 border-slate-700 text-slate-400'
                  }`}
                >
                  <div className="font-black text-xs flex items-center gap-1">
                    <Swords className="w-3.5 h-3.5" />
                    HPバトル（標準）
                  </div>
                  <div className="text-[10px] opacity-80 mt-0.5">
                    同期早押し＋2秒ガード
                  </div>
                </button>
                <button
                  type="button"
                  disabled={tab === 'guest'}
                  onClick={() => setMode('score')}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    mode === 'score'
                      ? 'bg-cyan-500/25 border-cyan-400 text-white'
                      : 'bg-slate-900/70 border-slate-700 text-slate-400'
                  }`}
                >
                  <div className="font-black text-xs flex items-center gap-1">
                    <Timer className="w-3.5 h-3.5" />
                    90秒スコア
                  </div>
                  <div className="text-[10px] opacity-80 mt-0.5">
                    各自ペースで合計点勝負
                  </div>
                </button>
              </div>
            </div>

            {/* 個別ハンデ設定 */}
            <div className="rounded-xl bg-slate-900/75 border border-slate-700/80 p-3 flex flex-col gap-2.5">
              <div className="text-[11px] font-black text-amber-200 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" />
                あなたの個別ハンデ設定
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300">HP倍率</span>
                <div className="flex gap-1.5">
                  {([1, 1.5] as const).map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      disabled={myReady}
                      onClick={() =>
                        onUpdateHandicap({ ...save.handicap, hpMultiplier: mult })
                      }
                      className={`px-2.5 py-1 rounded-lg font-black border ${
                        save.handicap.hpMultiplier === mult
                          ? 'bg-amber-400 text-slate-950 border-yellow-200'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {mult.toFixed(1)}倍
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300">ヒント常時表示</span>
                <button
                  type="button"
                  disabled={myReady}
                  onClick={() =>
                    onUpdateHandicap({
                      ...save.handicap,
                      alwaysShowHint: !save.handicap.alwaysShowHint,
                    })
                  }
                  className={`px-3 py-1 rounded-lg font-black border ${
                    save.handicap.alwaysShowHint
                      ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  {save.handicap.alwaysShowHint ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300">ダミーパーツ数</span>
                <div className="flex gap-1.5">
                  {(['few', 'standard'] as const).map((dm) => (
                    <button
                      key={dm}
                      type="button"
                      disabled={myReady}
                      onClick={() =>
                        onUpdateHandicap({ ...save.handicap, dummyMode: dm })
                      }
                      className={`px-2.5 py-1 rounded-lg font-black border ${
                        save.handicap.dummyMode === dm
                          ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {dm === 'few' ? '少なめ' : '標準'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 準備状況 */}
            <div className="flex items-center justify-between text-xs font-bold px-1">
              <span className={myReady ? 'text-emerald-300' : 'text-slate-400'}>
                あなた：{myReady ? '準備OK!' : '準備中'}
              </span>
              <span className={opponentReady ? 'text-emerald-300' : 'text-slate-400'}>
                {opponentName}：{opponentReady ? '準備OK!' : '準備中…'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleToggleReady}
              className={`w-full py-3.5 rounded-2xl font-black text-base shadow-lg transition active:scale-[0.98] ${
                myReady
                  ? 'bg-emerald-500 text-slate-950 border-2 border-emerald-200'
                  : 'bg-gradient-to-r from-amber-500 to-rose-500 text-white border-2 border-amber-200'
              }`}
            >
              {myReady ? '準備完了！（相手のOK待ち）' : '準備OK！対戦をはじめる'}
            </button>
          </div>
        )}
      </div>

      {/* 同期カウントダウン 3, 2, 1, GO! */}
      {countdown !== null && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center">
          <div className="text-center">
            <div className="text-sm font-bold text-amber-200 mb-2">
              {mode === 'hp' ? 'リアルタイムHPバトル' : '90秒スコアアタック'}
            </div>
            <div className="font-brush text-9xl text-amber-300 drop-shadow-[0_0_28px_rgba(245,158,11,0.95)] animate-pulse">
              {countdown > 0 ? countdown : 'GO!'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
