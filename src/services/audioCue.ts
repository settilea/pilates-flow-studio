import type { AudioCueMode } from '../types/workout';

export type CueKind = 'work-start' | 'rest-start' | 'countdown-tick' | 'complete';

export interface AudioCueService {
  unlock(mode?: AudioCueMode): void;
  playCue(kind: CueKind, mode: AudioCueMode): void;
  dispose(): void;
}

interface ToneSpec {
  freq: number;
  offsetSec: number;
  durationSec: number;
  peakGain: number;
  type: OscillatorType;
}

type AudioContextConstructor = typeof AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as Window &
    typeof globalThis & { webkitAudioContext?: AudioContextConstructor };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function safeVibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignorar si el navegador no soporta vibración
  }
}

function getToneSequence(kind: CueKind): ToneSpec[] {
  switch (kind) {
    case 'work-start':
      // Campana armónica ascendente suave de estudio (clara sobre música de fondo sin sobresaltar)
      return [
        { freq: 587.33, offsetSec: 0, durationSec: 0.16, peakGain: 0.72, type: 'triangle' },
        { freq: 880.0, offsetSec: 0.14, durationSec: 0.24, peakGain: 0.78, type: 'triangle' },
      ];
    case 'rest-start':
      // Doble nota cálida descendente para transición / descanso
      return [
        { freq: 783.99, offsetSec: 0, durationSec: 0.16, peakGain: 0.68, type: 'sine' },
        { freq: 523.25, offsetSec: 0.15, durationSec: 0.24, peakGain: 0.72, type: 'sine' },
      ];
    case 'countdown-tick':
      // Pulso delicado en últimos 3 segundos
      return [
        { freq: 659.25, offsetSec: 0, durationSec: 0.11, peakGain: 0.6, type: 'triangle' },
      ];
    case 'complete':
      // Acorde arpegiado de cierre de sesión (Do-Mi-Sol-Do)
      return [
        { freq: 523.25, offsetSec: 0, durationSec: 0.15, peakGain: 0.7, type: 'triangle' },
        { freq: 659.25, offsetSec: 0.13, durationSec: 0.15, peakGain: 0.72, type: 'triangle' },
        { freq: 783.99, offsetSec: 0.26, durationSec: 0.16, peakGain: 0.75, type: 'triangle' },
        { freq: 1046.5, offsetSec: 0.4, durationSec: 0.25, peakGain: 0.8, type: 'sine' },
      ];
  }
}

function getVibrationPattern(kind: CueKind, mode: AudioCueMode): number | number[] | null {
  if (mode === 'silent') {
    return null;
  }

  switch (kind) {
    case 'work-start':
      return 120;
    case 'rest-start':
      return 95;
    case 'countdown-tick':
      return 30;
    case 'complete':
      return [110, 60, 160];
  }
}

export function createAudioCueService(): AudioCueService {
  let ctx: AudioContext | null = null;

  const ensureContext = (): AudioContext | null => {
    try {
      if (!ctx) {
        const Ctor = getAudioContextConstructor();
        if (!Ctor) {
          return null;
        }
        ctx = new Ctor();
      }
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  };

  const playTransientTones = (audioCtx: AudioContext, tones: ToneSpec[]): void => {
    const baseTime = audioCtx.currentTime;

    for (const tone of tones) {
      try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const startTime = baseTime + tone.offsetSec;
        const duration = Math.min(tone.durationSec, 0.28);
        const peakGain = Math.min(tone.peakGain, 0.9);
        const attackEnd = startTime + Math.min(0.015, duration * 0.2);
        const releaseStart = Math.max(
          attackEnd,
          startTime + duration - Math.min(0.05, duration * 0.35)
        );

        osc.type = tone.type;
        osc.frequency.setValueAtTime(tone.freq, startTime);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(peakGain, attackEnd);
        gain.gain.setValueAtTime(peakGain, releaseStart);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // Ignorar desconexión
          }
        };

        osc.start(startTime);
        osc.stop(startTime + duration);
      } catch {
        // No interrumpir el temporizador si falla un nodo Web Audio
      }
    }
  };

  return {
    unlock(mode: AudioCueMode = 'web-audio-mixed'): void {
      if (mode !== 'web-audio-mixed') {
        return;
      }
      ensureContext();
    },

    playCue(kind: CueKind, mode: AudioCueMode): void {
      if (mode === 'silent') {
        return;
      }

      const vibration = getVibrationPattern(kind, mode);
      if (vibration !== null) {
        safeVibrate(vibration);
      }

      if (mode !== 'web-audio-mixed') {
        return;
      }

      const audioCtx = ensureContext();
      if (!audioCtx) {
        return;
      }

      playTransientTones(audioCtx, getToneSequence(kind));
    },

    dispose(): void {
      if (!ctx) {
        return;
      }
      const toClose = ctx;
      ctx = null;
      try {
        void toClose.close().catch(() => {});
      } catch {
        // Ignorar errores al cerrar
      }
    },
  };
}

export const audioCueService: AudioCueService = createAudioCueService();
