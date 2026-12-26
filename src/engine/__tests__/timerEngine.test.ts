import { describe, expect, it } from 'vitest';
import { EXERCISE_MAP } from '../../data/exercises';
import { PREBUILT_ROUTINES } from '../../data/routines';
import {
  advanceSeconds,
  buildWorkoutSteps,
  calculateRoutineDurationSec,
  createInitialTimerState,
  skipToNextStep,
  togglePause,
} from '../timerEngine';

describe('timerEngine de Pilates', () => {
  it('aplica descanso entre ejercicios y roundRestSec entre rondas correctamente', () => {
    const routine1 = PREBUILT_ROUTINES[0]; // 6 ejercicios, 3 rondas, restSec=15, roundRestSec=45
    const steps = buildWorkoutSteps(routine1, EXERCISE_MAP, { prepSec: 10 });

    expect(steps[0].phase).toBe('prep');
    expect(steps[1].phase).toBe('work');
    expect(steps[2].phase).toBe('rest');
    expect(steps[2].isRoundRest).toBe(false);
    expect(steps[2].durationSec).toBe(15);

    // Fin de ronda 1 (6 work + 5 rest + prep = índice 12 es el descanso entre ronda 1 y 2)
    const endOfRound1Rest = steps[12];
    expect(endOfRound1Rest.phase).toBe('rest');
    expect(endOfRound1Rest.isRoundRest).toBe(true);
    expect(endOfRound1Rest.durationSec).toBe(45);

    const workAndRestSum = steps
      .filter((s) => s.phase !== 'prep')
      .reduce((acc, s) => acc + s.durationSec, 0);
    expect(calculateRoutineDurationSec(routine1)).toBe(workAndRestSum);
  });

  it('avanza segundos, pausa y completa la sesión', () => {
    const miniRoutine = {
      ...PREBUILT_ROUTINES[0],
      rounds: 1,
      workSec: 10,
      restSec: 5,
      items: PREBUILT_ROUTINES[0].items.slice(0, 2),
    };

    let state = createInitialTimerState(miniRoutine, EXERCISE_MAP, { prepSec: 5 });
    expect(state.phase).toBe('prep');

    state = advanceSeconds(state, 5);
    expect(state.phase).toBe('work');
    expect(state.remainingSec).toBe(10);

    state = togglePause(state);
    expect(state.isRunning).toBe(false);
    state = advanceSeconds(state, 5);
    expect(state.remainingSec).toBe(10);

    state = togglePause(state);
    state = skipToNextStep(state); // pasa a rest
    expect(state.phase).toBe('rest');
    state = skipToNextStep(state); // pasa a último work
    expect(state.phase).toBe('work');
    state = advanceSeconds(state, 10);
    expect(state.phase).toBe('completed');
  });
});
