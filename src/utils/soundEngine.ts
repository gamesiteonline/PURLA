import { PURLA_NOTIFICATION_TONES, type NotificationToneDefinition } from '../../packages/shared-utils';

class PurlaSoundEngine {
  private ctx: AudioContext | null = null;
  private activeOscillators: OscillatorNode[] = [];
  private stopTimer: ReturnType<typeof setTimeout> | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  stop(): void {
    if (this.stopTimer) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    for (const osc of this.activeOscillators) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore stopped nodes
      }
    }
    this.activeOscillators = [];
  }

  playTone(toneOrId: string | NotificationToneDefinition, onFinished?: () => void): void {
    this.stop();
    const tone =
      typeof toneOrId === 'string'
        ? PURLA_NOTIFICATION_TONES.find((t) => t.id === toneOrId) || PURLA_NOTIFICATION_TONES[0]
        : toneOrId;

    const ctx = this.ensureContext();
    if (!ctx) {
      this.stopTimer = setTimeout(() => onFinished?.(), tone.durationMs);
      return;
    }

    const now = ctx.currentTime;
    const stepSec = Math.max(0.11, tone.durationMs / 1000 / Math.max(tone.notesHz.length, 1));

    tone.notesHz.forEach((freq, idx) => {
      const start = now + idx * stepSec;
      const stop = start + stepSec * 1.45;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.waveform;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, stop);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(stop + 0.02);
      this.activeOscillators.push(osc);
    });

    this.stopTimer = setTimeout(() => {
      this.activeOscillators = [];
      onFinished?.();
    }, tone.durationMs + 140);
  }
}

export const purlaSoundEngine = new PurlaSoundEngine();
