import { describe, expect, it } from 'vitest';
import { computeLandmarks, POSE_CATALOG } from '../../components/motion';
import { EQUIPMENT_CATEGORIES } from '../categories';
import { EXERCISE_MAP, EXERCISES } from '../exercises';
import { PREBUILT_ROUTINES } from '../routines';

describe('Catálogo de Pilates y las 10 rutinas predeterminadas', () => {
  it('incluye ejercicios en las 4 modalidades de equipamiento requeridas', () => {
    for (const eq of EQUIPMENT_CATEGORIES) {
      const matches = EXERCISES.filter((ex) => ex.equipment === eq.id);
      expect(matches.length).toBeGreaterThanOrEqual(8);
    }
  });

  it('contiene exactamente las 10 rutinas predeterminadas del documento .md con ejercicios válidos', () => {
    expect(PREBUILT_ROUTINES).toHaveLength(10);

    for (const routine of PREBUILT_ROUTINES) {
      expect(routine.isPrebuilt).toBe(true);
      expect(routine.items.length).toBeGreaterThanOrEqual(6);
      for (const item of routine.items) {
        expect(EXERCISE_MAP.has(item.exerciseId)).toBe(true);
      }
    }
  });

  it('mantiene todas las articulaciones de las 49 posturas dentro del viewBox y sobre la colchoneta', () => {
    for (const exercise of EXERCISES) {
      const spec = POSE_CATALOG[exercise.animationId];
      expect(spec).toBeDefined();
      expect(spec.equipment).toBe(exercise.equipment);

      for (const phase of ['start', 'peak'] as const) {
        const lm = computeLandmarks(spec[phase]);
        const points = [
          lm.hip,
          lm.shoulder,
          lm.headCenter,
          lm.elbowFront,
          lm.handFront,
          lm.kneeFront,
          lm.ankleFront,
          lm.toeFront,
        ];

        for (const pt of points) {
          expect(Number.isFinite(pt.x)).toBe(true);
          expect(Number.isFinite(pt.y)).toBe(true);
          expect(pt.x, `${exercise.id} (${phase}) x out of bounds`).toBeGreaterThanOrEqual(16);
          expect(pt.x, `${exercise.id} (${phase}) x out of bounds`).toBeLessThanOrEqual(226);
          expect(pt.y, `${exercise.id} (${phase}) y too high`).toBeGreaterThanOrEqual(10);
          // Ningún segmento debe atravesar por debajo de la colchoneta (y <= 151)
          expect(pt.y, `${exercise.id} (${phase}) y below mat`).toBeLessThanOrEqual(151);
        }
      }
    }
  });
});
