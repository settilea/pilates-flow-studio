import { useCallback, useMemo, useState } from 'react';
import type React from 'react';
import { EXERCISE_MAP } from '../data/exercises';
import { PREBUILT_ROUTINE_MAP, PREBUILT_ROUTINES } from '../data/routines';
import { calculateRoutineDurationSec, clampInt } from '../engine/timerEngine';
import {
  loadCustomRoutines,
  loadPrebuiltOverrides,
  saveCustomRoutines,
  savePrebuiltOverrides,
} from '../services/storage';
import type { Routine, RoutineDraft, RoutineExerciseItem } from '../types/workout';

export type SaveRoutineResult =
  | { ok: true; routine: Routine }
  | { ok: false; error: string };

export interface SaveDraftOptions {
  asNewCopy?: boolean;
}

export interface UseRoutinesResult {
  prebuiltRoutines: Routine[];
  customRoutines: Routine[];
  allRoutines: Routine[];
  draft: RoutineDraft;
  setDraft: React.Dispatch<React.SetStateAction<RoutineDraft>>;
  addExerciseToDraft: (exerciseId: string) => void;
  resetDraft: () => void;
  startEditRoutine: (routine: Routine) => void;
  saveDraftAsRoutine: (options?: SaveDraftOptions) => SaveRoutineResult;
  restorePrebuiltRoutine: (routineId: string) => void;
  deleteCustomRoutine: (routineId: string) => void;
  duplicateRoutine: (routine: Routine) => Routine;
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createEmptyDraft(): RoutineDraft {
  return {
    editingId: null,
    isEditingPrebuilt: false,
    name: '',
    description: '',
    formatSummary: '',
    focusLabel: 'Personalizada · Pilates Flow',
    workSec: 45,
    restSec: 15,
    roundRestSec: 40,
    rounds: 3,
    items: [],
  };
}

function sanitizeItem(item: RoutineExerciseItem, seenIds: Set<string>): RoutineExerciseItem {
  let instanceId = typeof item.instanceId === 'string' ? item.instanceId.trim() : '';
  if (!instanceId || seenIds.has(instanceId)) {
    do {
      instanceId = generateId('item');
    } while (seenIds.has(instanceId));
  }
  seenIds.add(instanceId);

  const cleaned: RoutineExerciseItem = {
    instanceId,
    exerciseId: item.exerciseId,
  };
  if (typeof item.workSec === 'number' && Number.isFinite(item.workSec)) {
    cleaned.workSec = clampInt(item.workSec, 5, 600);
  }
  if (typeof item.restSec === 'number' && Number.isFinite(item.restSec)) {
    cleaned.restSec = clampInt(item.restSec, 0, 300);
  }
  if (typeof item.repNote === 'string' && item.repNote.trim().length > 0) {
    cleaned.repNote = item.repNote.trim();
  }
  return cleaned;
}

export function useRoutines(): UseRoutinesResult {
  const [customRoutines, setCustomRoutines] = useState<Routine[]>(() => loadCustomRoutines());
  const [prebuiltOverrides, setPrebuiltOverrides] = useState<Record<string, Routine>>(() =>
    loadPrebuiltOverrides()
  );
  const [draft, setDraft] = useState<RoutineDraft>(() => createEmptyDraft());

  const prebuiltRoutines = useMemo<Routine[]>(
    () =>
      PREBUILT_ROUTINES.map((base) => {
        const override = prebuiltOverrides[base.id];
        if (!override) {
          return base;
        }
        return {
          ...override,
          id: base.id,
          isPrebuilt: true,
          isModifiedPrebuilt: true,
        };
      }),
    [prebuiltOverrides]
  );

  const allRoutines = useMemo(
    () => [...customRoutines, ...prebuiltRoutines],
    [customRoutines, prebuiltRoutines]
  );

  const addExerciseToDraft = useCallback((exerciseId: string) => {
    const exercise = EXERCISE_MAP.get(exerciseId);
    if (!exercise) {
      return;
    }
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          instanceId: generateId('item'),
          exerciseId,
          repNote: exercise.defaultRepNote,
        },
      ],
    }));
  }, []);

  const resetDraft = useCallback(() => {
    setDraft(createEmptyDraft());
  }, []);

  const startEditRoutine = useCallback((routine: Routine) => {
    const seenIds = new Set<string>();
    const items = routine.items.map((item) => {
      const trimmedId = typeof item.instanceId === 'string' ? item.instanceId.trim() : '';
      let instanceId = trimmedId;
      if (!instanceId || seenIds.has(instanceId)) {
        do {
          instanceId = generateId('item');
        } while (seenIds.has(instanceId));
      }
      seenIds.add(instanceId);
      return {
        ...item,
        instanceId,
      };
    });

    const workSec = clampInt(routine.workSec, 5, 600);
    const restSec = clampInt(routine.restSec, 0, 300);

    setDraft({
      editingId: routine.id,
      isEditingPrebuilt: routine.isPrebuilt,
      name: routine.name,
      description: routine.description,
      formatSummary: routine.formatSummary,
      focusLabel: routine.focusLabel,
      workSec,
      restSec,
      roundRestSec: clampInt(routine.roundRestSec ?? restSec, 0, 300),
      rounds: clampInt(routine.rounds, 1, 20),
      items,
    });
  }, []);

  const saveDraftAsRoutine = useCallback(
    (options?: SaveDraftOptions): SaveRoutineResult => {
      const trimmedName = draft.name.trim();
      if (!trimmedName) {
        return { ok: false, error: 'Escribí un nombre para la rutina.' };
      }

      const seenIds = new Set<string>();
      const validItems = draft.items
        .filter((item) => EXERCISE_MAP.has(item.exerciseId))
        .map((item) => sanitizeItem(item, seenIds));

      if (validItems.length === 0) {
        return { ok: false, error: 'Agregá al menos un ejercicio a la rutina.' };
      }

      const now = new Date().toISOString();
      const workSec = clampInt(draft.workSec, 5, 600);
      const restSec = clampInt(draft.restSec, 0, 300);
      const roundRestSec = clampInt(draft.roundRestSec, 0, 300);
      const rounds = clampInt(draft.rounds, 1, 20);

      const durationSec = calculateRoutineDurationSec({
        workSec,
        restSec,
        roundRestSec,
        rounds,
        items: validItems,
      });
      // Sumamos ~8 min estimados de calentamiento + vuelta a la calma como en el .md
      const estimatedMinutes = Math.max(10, Math.round(durationSec / 60) + 8);
      const autoFormat = `${rounds} ${rounds === 1 ? 'ronda' : 'rondas'} · ${workSec}s ejecución / ${restSec}s transición`;

      const saveIntoPrebuilt =
        !options?.asNewCopy &&
        draft.isEditingPrebuilt &&
        Boolean(draft.editingId && PREBUILT_ROUTINE_MAP.has(draft.editingId));

      if (saveIntoPrebuilt && draft.editingId) {
        const basePrebuilt = PREBUILT_ROUTINE_MAP.get(draft.editingId)!;
        const updatedPrebuilt: Routine = {
          id: basePrebuilt.id,
          name: trimmedName,
          description: draft.description.trim() || basePrebuilt.description,
          formatSummary: draft.formatSummary.trim() || autoFormat,
          estimatedMinutes,
          isPrebuilt: true,
          isModifiedPrebuilt: true,
          focusLabel: draft.focusLabel.trim() || basePrebuilt.focusLabel,
          workSec,
          restSec,
          roundRestSec,
          rounds,
          items: validItems,
          createdAt: basePrebuilt.createdAt,
          updatedAt: now,
        };

        const nextOverrides = {
          ...prebuiltOverrides,
          [basePrebuilt.id]: updatedPrebuilt,
        };
        setPrebuiltOverrides(nextOverrides);
        savePrebuiltOverrides(nextOverrides);
        setDraft(createEmptyDraft());

        return { ok: true, routine: updatedPrebuilt };
      }

      const existingCustom =
        !options?.asNewCopy && draft.editingId && !draft.isEditingPrebuilt
          ? customRoutines.find((routine) => routine.id === draft.editingId)
          : undefined;

      const copyName =
        options?.asNewCopy && draft.isEditingPrebuilt && trimmedName === PREBUILT_ROUTINE_MAP.get(draft.editingId ?? '')?.name
          ? `${trimmedName} (Copia)`
          : trimmedName;

      const savedCustom: Routine = {
        id: existingCustom ? existingCustom.id : generateId('custom'),
        name: copyName,
        description: draft.description.trim(),
        formatSummary: draft.formatSummary.trim() || autoFormat,
        estimatedMinutes,
        isPrebuilt: false,
        focusLabel: draft.focusLabel.trim() || 'Personalizada · Pilates Flow',
        workSec,
        restSec,
        roundRestSec,
        rounds,
        items: validItems,
        createdAt: existingCustom ? existingCustom.createdAt : now,
        updatedAt: now,
      };

      const nextCustom = existingCustom
        ? customRoutines.map((routine) =>
            routine.id === existingCustom.id ? savedCustom : routine
          )
        : [savedCustom, ...customRoutines];

      setCustomRoutines(nextCustom);
      saveCustomRoutines(nextCustom);
      setDraft(createEmptyDraft());

      return { ok: true, routine: savedCustom };
    },
    [customRoutines, draft, prebuiltOverrides]
  );

  const restorePrebuiltRoutine = useCallback((routineId: string) => {
    setPrebuiltOverrides((prev) => {
      if (!(routineId in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[routineId];
      savePrebuiltOverrides(next);
      return next;
    });
    setDraft((prev) =>
      prev.editingId === routineId ? createEmptyDraft() : prev
    );
  }, []);

  const deleteCustomRoutine = useCallback((routineId: string) => {
    setCustomRoutines((prev) => {
      const next = prev.filter((routine) => routine.id !== routineId);
      saveCustomRoutines(next);
      return next;
    });
    setDraft((prev) =>
      prev.editingId === routineId ? createEmptyDraft() : prev
    );
  }, []);

  const duplicateRoutine = useCallback((routine: Routine): Routine => {
    const now = new Date().toISOString();
    const duplicated: Routine = {
      id: generateId('custom'),
      name: `${routine.name} (Copia)`,
      description: routine.description,
      formatSummary: routine.formatSummary,
      estimatedMinutes: routine.estimatedMinutes,
      isPrebuilt: false,
      focusLabel: routine.focusLabel,
      workSec: clampInt(routine.workSec, 5, 600),
      restSec: clampInt(routine.restSec, 0, 300),
      roundRestSec: clampInt(routine.roundRestSec ?? routine.restSec, 0, 300),
      rounds: clampInt(routine.rounds, 1, 20),
      items: routine.items.map((item) => ({
        ...item,
        instanceId: generateId('item'),
      })),
      createdAt: now,
      updatedAt: now,
    };

    setCustomRoutines((prev) => {
      const next = [duplicated, ...prev];
      saveCustomRoutines(next);
      return next;
    });

    return duplicated;
  }, []);

  return {
    prebuiltRoutines,
    customRoutines,
    allRoutines,
    draft,
    setDraft,
    addExerciseToDraft,
    resetDraft,
    startEditRoutine,
    saveDraftAsRoutine,
    restorePrebuiltRoutine,
    deleteCustomRoutine,
    duplicateRoutine,
  };
}
