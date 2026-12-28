/**
 * Web Audio API 効果音シンセサイザー
 * 外部音声ファイル不要・遅延ゼロ・jsdom等の非対応環境では安全にno-op
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        now + durationSec,
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  /** パーツ選択: 「コツッ」 */
  public playSelect(): void {
    this.playTone(980, 620, 0.055, 'sine', 0.14);
  }

  /** 枠に装着: 「カチッ」 */
  public playSnap(): void {
    this.playTone(620, 1280, 0.075, 'triangle', 0.16);
  }

  /** 枠から返却 */
  public playReturn(): void {
    this.playTone(540, 320, 0.07, 'sine', 0.1);
  }

  /** 合体成功: 「シャキーン＋ドォン」（コンボ数で半音上昇） */
  public playCombineSuccess(combo: number): void {
    const semitone = Math.min(12, Math.max(0, combo));
    const base = 440 * Math.pow(2, semitone / 12);

    // シャキーン（倍音和音）
    this.playTone(base, base * 1.5, 0.22, 'triangle', 0.16, 0);
    this.playTone(base * 1.25, base * 2, 0.26, 'sine', 0.14, 0.04);
    this.playTone(base * 2, base * 2.5, 0.24, 'sine', 0.1, 0.08);
    // ドォン（低音インパクト）
    this.playTone(150, 48, 0.28, 'sine', 0.28, 0.05);
  }

  /** クリティカル上乗せ */
  public playCritical(): void {
    this.playTone(880, 1760, 0.18, 'triangle', 0.14, 0.06);
    this.playTone(1320, 2200, 0.22, 'sine', 0.12, 0.12);
  }

  /** 誤答: 「ブブッ」 */
  public playMistake(): void {
    this.playTone(185, 130, 0.13, 'square', 0.1, 0);
    this.playTone(155, 105, 0.18, 'square', 0.11, 0.15);
  }

  /** 必殺スキル発動 */
  public playSkill(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.04, 0.16, 'triangle', 0.14, idx * 0.045);
    });
  }

  /** ガード成功 */
  public playGuard(): void {
    this.playTone(740, 1180, 0.14, 'triangle', 0.16, 0);
    this.playTone(1480, 980, 0.22, 'sine', 0.12, 0.04);
  }

  /** おじゃま発動 */
  public playOjama(): void {
    this.playTone(320, 160, 0.25, 'sawtooth', 0.09, 0);
    this.playTone(260, 110, 0.25, 'triangle', 0.1, 0.1);
  }

  /** 勝利ジングル（和風ヨナ抜き音階） */
  public playVictory(): void {
    const melody = [523.25, 587.33, 659.25, 783.99, 1046.5];
    melody.forEach((freq, idx) => {
      this.playTone(freq, freq, idx === melody.length - 1 ? 0.5 : 0.18, 'triangle', 0.16, idx * 0.1);
    });
  }

  /** 敗北ジングル */
  public playDefeat(): void {
    const melody = [392.0, 349.23, 329.63, 261.63];
    melody.forEach((freq, idx) => {
      this.playTone(freq, freq * 0.96, 0.28, 'sine', 0.14, idx * 0.16);
    });
  }

  /** FEVER TIME 突入 */
  public playFeverStart(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, freq * 1.03, 0.18, 'triangle', 0.16, idx * 0.05);
    });
  }

  /** レベルアップ祝福 */
  public playLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      this.playTone(
        freq,
        freq,
        idx === notes.length - 1 ? 0.52 : 0.14,
        'triangle',
        0.18,
        idx * 0.075,
      );
    });
  }

  /** 宝箱開封 */
  public playChestOpen(tier: 'wood' | 'gold' | 'rainbow'): void {
    const base = tier === 'rainbow' ? 659.25 : tier === 'gold' ? 587.33 : 493.88;
    this.playTone(base, base * 1.5, 0.2, 'triangle', 0.18, 0);
    this.playTone(base * 1.25, base * 2, 0.25, 'sine', 0.16, 0.09);
    if (tier !== 'wood') {
      this.playTone(base * 2, base * 2.5, 0.34, 'sine', 0.15, 0.18);
    }
  }

  /** 小判チャリン */
  public playCoin(): void {
    this.playTone(1318.5, 1760, 0.09, 'sine', 0.12, 0);
    this.playTone(1760, 2093, 0.14, 'sine', 0.12, 0.06);
  }

  /** 漢字カード進化 */
  public playCardEvolve(): void {
    const notes = [659.25, 783.99, 1046.5, 1567.98];
    notes.forEach((freq, idx) => {
      this.playTone(freq, freq * 1.02, 0.22, 'sine', 0.15, idx * 0.07);
    });
  }
}

export const sound = new SoundEngine();
