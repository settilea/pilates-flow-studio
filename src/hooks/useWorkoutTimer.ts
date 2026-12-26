import { useCallback, useEffect, useRef, useState } from 'react';
import {
  advanceSeconds,
  createInitialTimerState,
  skipToNextStep,
  skipToPreviousStep,
  togglePause as togglePauseEngine,
} from '../engine/timerEngine';
import { audioCueService } from '../services/audioCue';
import { createWakeLockController } from '../services/wakeLock';
import type { WakeLockController } from '../services/wakeLock';
import type { AppPreferences, Exercise, Routine, TimerState, WorkoutStep } from '../types/workout';

export interface UseWorkoutTimerResult {
  state: TimerState | null;
  currentStep: WorkoutStep | null;
  togglePause: () => void;
  nextStep: () => void;
  previousStep: () => void;
  restart: () => void;
}

export function useWorkoutTimer(
  routine: Routine | null,
  exerciseMap: ReadonlyMap<string, Exercise>,
  preferences: AppPreferences
): UseWorkoutTimerResult {
  const [state, setState] = useState<TimerState | null>(() =>
    routine ? createInitialTimerState(routine, exerciseMap, { autoStart: true }) : null
  );

  const stateRef = useRef<TimerState | null>(state);
  const preferencesRef = useRef<AppPreferences>(preferences);
  const lastAnchorMsRef = useRef<number>(Date.now());
  const lastCueKeyRef = useRef<string | null>(null);
  const wakeLockRef = useRef<WakeLockController | null>(null);
  const prevRoutineRef = useRef<{
    routine: Routine | null;
    exerciseMap: ReadonlyMap<string, Exercise>;
  }>({
    routine,
    exerciseMap,
  });

  stateRef.current = state;
  preferencesRef.current = preferences;

  useEffect(() => {
    if (
      prevRoutineRef.current.routine === routine &&
      prevRoutineRef.current.exerciseMap === exerciseMap
    ) {
      return;
    }
    prevRoutineRef.current = { routine, exerciseMap };
    lastAnchorMsRef.current = Date.now();
    lastCueKeyRef.current = null;
    const nextState = routine
      ? createInitialTimerState(routine, exerciseMap, { autoStart: true })
      : null;
    stateRef.current = nextState;
    setState(nextState);
  }, [routine, exerciseMap]);

  useEffect(() => {
    if (!routine) {
      return undefined;
    }

    lastAnchorMsRef.current = Date.now();

    const intervalId = window.setInterval(() => {
      const prev = stateRef.current;
      if (!prev || !prev.isRunning || prev.phase === 'completed') {
        lastAnchorMsRef.current = Date.now();
        return;
      }

      const now = Date.now();
      const elapsedSec = Math.floor((now - lastAnchorMsRef.current) / 1000);
      if (elapsedSec < 1) {
        return;
      }

      lastAnchorMsRef.current += elapsedSec * 1000;
      const next = advanceSeconds(prev, elapsedSec);
      stateRef.current = next;
      setState(next);

      const prefs = preferencesRef.current;

      if (next.phase !== prev.phase || next.currentStepIndex !== prev.currentStepIndex) {
        if (next.phase === 'completed') {
          audioCueService.playCue('complete', prefs.audioCueMode);
        } else if (next.phase === 'work') {
          audioCueService.playCue('work-start', prefs.audioCueMode);
        } else if (next.phase === 'rest') {
          audioCueService.playCue('rest-start', prefs.audioCueMode);
        }
      }

      if (
        prefs.countdownBeepLast3Sec &&
        elapsedSec === 1 &&
        next.isRunning &&
        next.phase !== 'completed' &&
        (next.remainingSec === 3 || next.remainingSec === 2 || next.remainingSec === 1)
      ) {
        const cueKey = `${next.currentStepIndex}:${next.remainingSec}`;
        if (lastCueKeyRef.current !== cueKey) {
          lastCueKeyRef.current = cueKey;
          audioCueService.playCue('countdown-tick', prefs.audioCueMode);
        }
      }
    }, 200);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [routine]);

  const shouldKeepAwake = Boolean(
    preferences.keepScreenAwake && state?.isRunning && state.phase !== 'completed'
  );

  useEffect(() => {
    if (!wakeLockRef.current) {
      wakeLockRef.current = createWakeLockController();
    }
    const controller = wakeLockRef.current;

    if (shouldKeepAwake) {
      void controller.request();
    } else {
      void controller.release();
    }
  }, [shouldKeepAwake]);

  useEffect(() => {
    if (!shouldKeepAwake) {
      return undefined;
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void wakeLockRef.current?.request();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [shouldKeepAwake]);

  useEffect(() => {
    return () => {
      void wakeLockRef.current?.release();
    };
  }, []);

  const togglePause = useCallback(() => {
    const prev = stateRef.current;
    if (!prev || prev.phase === 'completed') {
      return;
    }
    if (!prev.isRunning) {
      audioCueService.unlock(preferencesRef.current.audioCueMode);
    }
    lastAnchorMsRef.current = Date.now();
    const next = togglePauseEngine(prev);
    stateRef.current = next;
    setState(next);
  }, []);

  const nextStep = useCallback(() => {
    const prev = stateRef.current;
    if (!prev) {
      return;
    }
    lastAnchorMsRef.current = Date.now();
    lastCueKeyRef.current = null;
    const next = skipToNextStep(prev);
    stateRef.current = next;
    setState(next);
  }, []);

  const previousStep = useCallback(() => {
    const prev = stateRef.current;
    if (!prev) {
      return;
    }
    lastAnchorMsRef.current = Date.now();
    lastCueKeyRef.current = null;
    const next = skipToPreviousStep(prev);
    stateRef.current = next;
    setState(next);
  }, []);

  const restart = useCallback(() => {
    if (!routine) {
      return;
    }
    audioCueService.unlock(preferencesRef.current.audioCueMode);
    lastAnchorMsRef.current = Date.now();
    lastCueKeyRef.current = null;
    const next = createInitialTimerState(routine, exerciseMap, { autoStart: true });
    stateRef.current = next;
    setState(next);
  }, [routine, exerciseMap]);

  const currentStep =
    state && state.phase !== 'completed' ? (state.steps[state.currentStepIndex] ?? null) : null;

  return {
    state,
    currentStep,
    togglePause,
    nextStep,
    previousStep,
    restart,
  };
}
