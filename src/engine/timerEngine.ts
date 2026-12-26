import type { Exercise, Routine, TimerState, WorkoutStep } from '../types/workout';

export const DEFAULT_PREP_SEC = 10;

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  const rounded = Math.round(value);
  return Math.min(max, Math.max(min, rounded));
}

export function calculateRoutineDurationSec(
  routine: Pick<Routine, 'workSec' | 'restSec' | 'roundRestSec' | 'rounds' | 'items'>
): number {
  if (routine.items.length === 0) {
    return 0;
  }

  const totalRounds = clampInt(routine.rounds, 1, 20);
  const defaultWork = clampInt(routine.workSec, 5, 600);
  const defaultRest = clampInt(routine.restSec, 0, 300);
  const betweenRoundsRest = clampInt(routine.roundRestSec ?? defaultRest, 0, 300);

  let totalSec = 0;
  for (let round = 1; round <= totalRounds; round += 1) {
    for (let idx = 0; idx < routine.items.length; idx += 1) {
      const item = routine.items[idx];
      totalSec += clampInt(item.workSec ?? defaultWork, 5, 600);

      const isLastInRound = idx === routine.items.length - 1;
      if (!isLastInRound) {
        const restDuration = clampInt(item.restSec ?? defaultRest, 0, 300);
        if (restDuration > 0) {
          totalSec += restDuration;
        }
      } else if (round < totalRounds) {
        const roundRest =
          typeof item.restSec === 'number'
            ? clampInt(item.restSec, 0, 300)
            : betweenRoundsRest;
        if (roundRest > 0) {
          totalSec += roundRest;
        }
      }
    }
  }

  return totalSec;
}

export function buildWorkoutSteps(
  routine: Routine,
  exerciseMap: ReadonlyMap<string, Exercise>,
  options?: { prepSec?: number }
): WorkoutStep[] {
  const validEntries = routine.items
    .map((item) => {
      const exercise = exerciseMap.get(item.exerciseId);
      return exercise ? { item, exercise } : null;
    })
    .filter(
      (entry): entry is { item: Routine['items'][number]; exercise: Exercise } =>
        entry !== null
    );

  if (validEntries.length === 0) {
    return [];
  }

  const totalRounds = clampInt(routine.rounds, 1, 20);
  const defaultWork = clampInt(routine.workSec, 5, 600);
  const defaultRest = clampInt(routine.restSec, 0, 300);
  const betweenRoundsRest = clampInt(routine.roundRestSec ?? defaultRest, 0, 300);
  const prepDuration = clampInt(options?.prepSec ?? DEFAULT_PREP_SEC, 0, 60);
  const totalExercisesInRound = validEntries.length;

  const steps: WorkoutStep[] = [];

  if (prepDuration > 0) {
    steps.push({
      stepIndex: steps.length,
      phase: 'prep',
      round: 1,
      totalRounds,
      exercisePosition: 1,
      totalExercisesInRound,
      durationSec: prepDuration,
      repNote: validEntries[0].item.repNote ?? validEntries[0].exercise.defaultRepNote,
      currentExercise: validEntries[0].exercise,
      nextExercise: validEntries[0].exercise,
    });
  }

  for (let round = 1; round <= totalRounds; round += 1) {
    for (let idx = 0; idx < totalExercisesInRound; idx += 1) {
      const { item, exercise } = validEntries[idx];
      const isLastInRound = idx === totalExercisesInRound - 1;
      const upcomingEntry = !isLastInRound
        ? validEntries[idx + 1]
        : round < totalRounds
          ? validEntries[0]
          : null;

      steps.push({
        stepIndex: steps.length,
        phase: 'work',
        round,
        totalRounds,
        exercisePosition: idx + 1,
        totalExercisesInRound,
        durationSec: clampInt(item.workSec ?? defaultWork, 5, 600),
        repNote: item.repNote ?? exercise.defaultRepNote,
        currentExercise: exercise,
        nextExercise: upcomingEntry ? upcomingEntry.exercise : null,
      });

      if (upcomingEntry !== null) {
        const restDuration = !isLastInRound
          ? clampInt(item.restSec ?? defaultRest, 0, 300)
          : typeof item.restSec === 'number'
            ? clampInt(item.restSec, 0, 300)
            : betweenRoundsRest;

        if (restDuration > 0) {
          steps.push({
            stepIndex: steps.length,
            phase: 'rest',
            isRoundRest: isLastInRound,
            round,
            totalRounds,
            exercisePosition: idx + 1,
            totalExercisesInRound,
            durationSec: restDuration,
            repNote: upcomingEntry.item.repNote ?? upcomingEntry.exercise.defaultRepNote,
            currentExercise: exercise,
            nextExercise: upcomingEntry.exercise,
          });
        }
      }
    }
  }

  return steps;
}

export function createInitialTimerState(
  routine: Routine,
  exerciseMap: ReadonlyMap<string, Exercise>,
  options?: { autoStart?: boolean; prepSec?: number }
): TimerState {
  const steps = buildWorkoutSteps(routine, exerciseMap, { prepSec: options?.prepSec });
  if (steps.length === 0) {
    return {
      routineId: routine.id,
      routineName: routine.name,
      steps: [],
      currentStepIndex: 0,
      phase: 'completed',
      remainingSec: 0,
      isRunning: false,
      totalElapsedSec: 0,
    };
  }

  const firstStep = steps[0];
  return {
    routineId: routine.id,
    routineName: routine.name,
    steps,
    currentStepIndex: 0,
    phase: firstStep.phase,
    remainingSec: firstStep.durationSec,
    isRunning: options?.autoStart ?? true,
    totalElapsedSec: 0,
  };
}

export function tickOneSecond(state: TimerState): TimerState {
  if (!state.isRunning || state.phase === 'completed' || state.steps.length === 0) {
    return state;
  }

  if (state.remainingSec > 1) {
    return {
      ...state,
      remainingSec: state.remainingSec - 1,
      totalElapsedSec: state.totalElapsedSec + 1,
    };
  }

  const nextIndex = state.currentStepIndex + 1;
  if (nextIndex >= state.steps.length) {
    return {
      ...state,
      phase: 'completed',
      remainingSec: 0,
      isRunning: false,
      totalElapsedSec: state.totalElapsedSec + 1,
    };
  }

  const nextStep = state.steps[nextIndex];
  return {
    ...state,
    currentStepIndex: nextIndex,
    phase: nextStep.phase,
    remainingSec: nextStep.durationSec,
    totalElapsedSec: state.totalElapsedSec + 1,
  };
}

export function advanceSeconds(state: TimerState, seconds: number): TimerState {
  const count = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  let current = state;
  for (let i = 0; i < count; i += 1) {
    if (!current.isRunning || current.phase === 'completed') {
      break;
    }
    current = tickOneSecond(current);
  }
  return current;
}

export function skipToNextStep(state: TimerState): TimerState {
  if (state.phase === 'completed' || state.steps.length === 0) {
    return state;
  }

  if (state.currentStepIndex >= state.steps.length - 1) {
    return {
      ...state,
      phase: 'completed',
      remainingSec: 0,
      isRunning: false,
    };
  }

  const nextIndex = state.currentStepIndex + 1;
  const nextStep = state.steps[nextIndex];
  return {
    ...state,
    currentStepIndex: nextIndex,
    phase: nextStep.phase,
    remainingSec: nextStep.durationSec,
  };
}

export function skipToPreviousStep(state: TimerState): TimerState {
  if (state.steps.length === 0) {
    return state;
  }

  if (state.phase === 'completed') {
    const lastIndex = state.steps.length - 1;
    const lastStep = state.steps[lastIndex];
    return {
      ...state,
      currentStepIndex: lastIndex,
      phase: lastStep.phase,
      remainingSec: lastStep.durationSec,
      isRunning: false,
    };
  }

  if (state.currentStepIndex <= 0) {
    const firstStep = state.steps[0];
    return {
      ...state,
      currentStepIndex: 0,
      phase: firstStep.phase,
      remainingSec: firstStep.durationSec,
    };
  }

  const prevIndex = state.currentStepIndex - 1;
  const prevStep = state.steps[prevIndex];
  return {
    ...state,
    currentStepIndex: prevIndex,
    phase: prevStep.phase,
    remainingSec: prevStep.durationSec,
  };
}

export function togglePause(state: TimerState): TimerState {
  if (state.phase === 'completed') {
    return state;
  }
  return {
    ...state,
    isRunning: !state.isRunning,
  };
}
