import type { EquipmentType } from './workout';

export interface WorkoutHistoryEntry {
  id: string;
  routineId: string;
  routineName: string;
  focusLabel: string;
  completedAt: string;
  durationSec: number;
  roundsCompleted: number;
  exercisesCount: number;
  equipmentUsed: EquipmentType[];
}
