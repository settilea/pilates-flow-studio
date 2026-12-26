import type { WorkoutHistoryEntry } from '../types/history';
import type { EquipmentType } from '../types/workout';

export const WORKOUT_HISTORY_STORAGE_KEY = 'pilates-flow:workout-history:v1';
const MAX_HISTORY_ENTRIES = 200;

const VALID_EQUIPMENT: readonly EquipmentType[] = [
  'sin-equipo',
  'barra',
  'barra-elasticos',
  'bandas',
];

function isValidEntry(raw: unknown): raw is WorkoutHistoryEntry {
  if (!raw || typeof raw !== 'object') {
    return false;
  }
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.routineId === 'string' &&
    typeof obj.routineName === 'string' &&
    typeof obj.completedAt === 'string' &&
    typeof obj.durationSec === 'number' &&
    Number.isFinite(obj.durationSec) &&
    typeof obj.roundsCompleted === 'number' &&
    Number.isFinite(obj.roundsCompleted) &&
    typeof obj.exercisesCount === 'number' &&
    Number.isFinite(obj.exercisesCount) &&
    Array.isArray(obj.equipmentUsed) &&
    obj.equipmentUsed.every((eq) => VALID_EQUIPMENT.includes(eq as EquipmentType))
  );
}

export function loadWorkoutHistory(): WorkoutHistoryEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(WORKOUT_HISTORY_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isValidEntry);
  } catch {
    return [];
  }
}

export function saveWorkoutHistory(entries: readonly WorkoutHistoryEntry[]): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    const trimmed = entries.slice(0, MAX_HISTORY_ENTRIES);
    window.localStorage.setItem(WORKOUT_HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignorar errores de cuota
  }
}

export function addWorkoutHistoryEntry(entry: WorkoutHistoryEntry): WorkoutHistoryEntry[] {
  const existing = loadWorkoutHistory();
  const next = [entry, ...existing.filter((item) => item.id !== entry.id)].slice(
    0,
    MAX_HISTORY_ENTRIES
  );
  saveWorkoutHistory(next);
  return next;
}

export function deleteWorkoutHistoryEntry(id: string): WorkoutHistoryEntry[] {
  const existing = loadWorkoutHistory();
  const next = existing.filter((item) => item.id !== id);
  saveWorkoutHistory(next);
  return next;
}

export function clearWorkoutHistory(): WorkoutHistoryEntry[] {
  saveWorkoutHistory([]);
  return [];
}
