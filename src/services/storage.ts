import { EXERCISE_MAP } from '../data/exercises';
import { PREBUILT_ROUTINE_MAP } from '../data/routines';
import { clampInt } from '../engine/timerEngine';
import type {
  AppPreferences,
  AudioCueMode,
  Routine,
  RoutineExerciseItem,
} from '../types/workout';

export const CUSTOM_ROUTINES_STORAGE_KEY = 'pilates-flow:custom-routines:v1';
export const PREBUILT_OVERRIDES_STORAGE_KEY = 'pilates-flow:prebuilt-overrides:v1';
export const PREFERENCES_STORAGE_KEY = 'pilates-flow:preferences:v1';

export const DEFAULT_PREFERENCES: AppPreferences = {
  audioCueMode: 'web-audio-mixed',
  countdownBeepLast3Sec: true,
  keepScreenAwake: true,
  showBreathingGuide: true,
};

const VALID_AUDIO_MODES: readonly AudioCueMode[] = [
  'web-audio-mixed',
  'vibration-only',
  'silent',
];

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateRoutineItem(raw: unknown): RoutineExerciseItem | null {
  if (!isPlainObject(raw)) {
    return null;
  }

  if (typeof raw.instanceId !== 'string' || raw.instanceId.trim().length === 0) {
    return null;
  }

  if (typeof raw.exerciseId !== 'string' || raw.exerciseId.trim().length === 0) {
    return null;
  }

  const exerciseId = raw.exerciseId.trim();
  if (!EXERCISE_MAP.has(exerciseId)) {
    return null;
  }

  const item: RoutineExerciseItem = {
    instanceId: raw.instanceId.trim(),
    exerciseId,
  };

  if (typeof raw.workSec === 'number' && Number.isFinite(raw.workSec)) {
    item.workSec = clampInt(raw.workSec, 5, 600);
  }
  if (typeof raw.restSec === 'number' && Number.isFinite(raw.restSec)) {
    item.restSec = clampInt(raw.restSec, 0, 300);
  }
  if (typeof raw.repNote === 'string' && raw.repNote.trim().length > 0) {
    item.repNote = raw.repNote.trim();
  }

  return item;
}

function generateUniqueInstanceId(seen: Set<string>): string {
  let candidate: string;
  do {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      candidate = `item-${crypto.randomUUID()}`;
    } else {
      candidate = `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
  } while (seen.has(candidate));
  return candidate;
}

function validateRoutine(raw: unknown, isPrebuilt: boolean): Routine | null {
  if (!isPlainObject(raw)) {
    return null;
  }

  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    return null;
  }
  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) {
    return null;
  }
  if (!Array.isArray(raw.items)) {
    return null;
  }

  const validItems = raw.items
    .map(validateRoutineItem)
    .filter((item): item is RoutineExerciseItem => item !== null);

  if (validItems.length === 0) {
    return null;
  }

  const seenInstanceIds = new Set<string>();
  const deduplicatedItems = validItems.map((item) => {
    if (!seenInstanceIds.has(item.instanceId)) {
      seenInstanceIds.add(item.instanceId);
      return item;
    }
    const uniqueId = generateUniqueInstanceId(seenInstanceIds);
    seenInstanceIds.add(uniqueId);
    return {
      ...item,
      instanceId: uniqueId,
    };
  });

  const nowIso = new Date().toISOString();
  const workSec =
    typeof raw.workSec === 'number' && Number.isFinite(raw.workSec)
      ? clampInt(raw.workSec, 5, 600)
      : 45;
  const restSec =
    typeof raw.restSec === 'number' && Number.isFinite(raw.restSec)
      ? clampInt(raw.restSec, 0, 300)
      : 15;
  const roundRestSec =
    typeof raw.roundRestSec === 'number' && Number.isFinite(raw.roundRestSec)
      ? clampInt(raw.roundRestSec, 0, 300)
      : restSec;
  const rounds =
    typeof raw.rounds === 'number' && Number.isFinite(raw.rounds)
      ? clampInt(raw.rounds, 1, 20)
      : 3;

  return {
    id: raw.id.trim(),
    name: raw.name.trim(),
    description: typeof raw.description === 'string' ? raw.description : '',
    formatSummary:
      typeof raw.formatSummary === 'string' && raw.formatSummary.trim().length > 0
        ? raw.formatSummary.trim()
        : `${rounds} rondas · ${workSec}s ejecución / ${restSec}s pausa`,
    estimatedMinutes:
      typeof raw.estimatedMinutes === 'number' && Number.isFinite(raw.estimatedMinutes)
        ? clampInt(raw.estimatedMinutes, 5, 180)
        : 30,
    isPrebuilt,
    isModifiedPrebuilt: isPrebuilt ? true : undefined,
    focusLabel:
      typeof raw.focusLabel === 'string' && raw.focusLabel.trim().length > 0
        ? raw.focusLabel.trim()
        : 'Personalizada · Pilates',
    workSec,
    restSec,
    roundRestSec,
    rounds,
    items: deduplicatedItems,
    createdAt:
      typeof raw.createdAt === 'string' && raw.createdAt.trim().length > 0
        ? raw.createdAt
        : nowIso,
    updatedAt:
      typeof raw.updatedAt === 'string' && raw.updatedAt.trim().length > 0
        ? raw.updatedAt
        : nowIso,
  };
}

export function loadCustomRoutines(): Routine[] {
  const storage = getSafeStorage();
  if (!storage) {
    return [];
  }

  try {
    const raw = storage.getItem(CUSTOM_ROUTINES_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .map((item) => validateRoutine(item, false))
      .filter((routine): routine is Routine => routine !== null);
  } catch {
    return [];
  }
}

export function saveCustomRoutines(routines: Routine[]): boolean {
  const storage = getSafeStorage();
  if (!storage) {
    return false;
  }

  try {
    const sanitized = routines.map((routine) => ({
      ...routine,
      isPrebuilt: false,
      isModifiedPrebuilt: undefined,
    }));
    storage.setItem(CUSTOM_ROUTINES_STORAGE_KEY, JSON.stringify(sanitized));
    return true;
  } catch {
    return false;
  }
}

export function loadPrebuiltOverrides(): Record<string, Routine> {
  const storage = getSafeStorage();
  if (!storage) {
    return {};
  }

  try {
    const raw = storage.getItem(PREBUILT_OVERRIDES_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      return {};
    }

    const result: Record<string, Routine> = {};
    for (const [id, value] of Object.entries(parsed)) {
      if (!PREBUILT_ROUTINE_MAP.has(id)) {
        continue;
      }
      const validated = validateRoutine(value, true);
      if (validated && validated.id === id) {
        result[id] = validated;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function savePrebuiltOverrides(overrides: Record<string, Routine>): boolean {
  const storage = getSafeStorage();
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(PREBUILT_OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
    return true;
  } catch {
    return false;
  }
}

export function loadPreferences(): AppPreferences {
  const storage = getSafeStorage();
  if (!storage) {
    return { ...DEFAULT_PREFERENCES };
  }

  try {
    const raw = storage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_PREFERENCES };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      return { ...DEFAULT_PREFERENCES };
    }

    const audioCueMode = VALID_AUDIO_MODES.includes(parsed.audioCueMode as AudioCueMode)
      ? (parsed.audioCueMode as AudioCueMode)
      : DEFAULT_PREFERENCES.audioCueMode;

    const countdownBeepLast3Sec =
      typeof parsed.countdownBeepLast3Sec === 'boolean'
        ? parsed.countdownBeepLast3Sec
        : DEFAULT_PREFERENCES.countdownBeepLast3Sec;

    const keepScreenAwake =
      typeof parsed.keepScreenAwake === 'boolean'
        ? parsed.keepScreenAwake
        : DEFAULT_PREFERENCES.keepScreenAwake;

    const showBreathingGuide =
      typeof parsed.showBreathingGuide === 'boolean'
        ? parsed.showBreathingGuide
        : DEFAULT_PREFERENCES.showBreathingGuide;

    return {
      audioCueMode,
      countdownBeepLast3Sec,
      keepScreenAwake,
      showBreathingGuide,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: AppPreferences): boolean {
  const storage = getSafeStorage();
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}
