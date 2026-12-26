export type EquipmentType =
  | 'sin-equipo'
  | 'barra'
  | 'barra-elasticos'
  | 'bandas';

export type FocusArea =
  | 'core-powerhouse'
  | 'gluteos-piernas'
  | 'espalda-postura'
  | 'brazos-hombros'
  | 'movilidad-flow';

export type Difficulty = 'suave' | 'intermedio' | 'avanzado';

export type AnimationId =
  | 'cat-cow'
  | 'roll-up-asistido'
  | 'puente-gluteos-banda'
  | 'sentadilla-barra-elasticos'
  | 'remo-sentado-banda'
  | 'spine-twist-barra'
  | 'cisne-barra'
  | 'hundred-modificado'
  | 'dead-bug'
  | 'press-pallof-banda'
  | 'plancha-abdominal'
  | 'inclinacion-lateral-barra'
  | 'puente-isometrico-banda'
  | 'clamshell-banda'
  | 'elevacion-lateral-pierna'
  | 'floor-hip-thrust'
  | 'patada-gluteo-cuadrupedia'
  | 'sentadilla-sumo-elasticos'
  | 'wall-sit'
  | 'pasajes-hombro-barra'
  | 'band-pull-apart'
  | 'remo-inclinado-elasticos'
  | 'face-pull-banda'
  | 'vuelos-laterales-banda'
  | 'superman-isometrico'
  | 'footwork-reformer'
  | 'leg-circles-banda'
  | 'chest-press-suelo'
  | 'curl-biceps-sentada'
  | 'extension-triceps-cabeza'
  | 'zancada-sostenida-barra'
  | 'plancha-lateral'
  | 'guerrero-iii-barra'
  | 'plancha-inversa-mesa'
  | 'estiramiento-isquiotibiales'
  | 'caminata-lateral-banda'
  | 'childs-pose'
  | 'press-militar-elasticos'
  | 'patada-triceps-banda'
  | 'flexiones-rodillas'
  | 'lenador-giros-elasticos'
  | 'plancha-toque-hombros'
  | 'curl-biceps-pie'
  | 'puente-abduccion-banda'
  | 'curl-femoral-prono'
  | 'teaser-asistido-barra'
  | 'bird-dog'
  | 'peso-muerto-rumano'
  | 'press-pecho-pie';

export interface EquipmentMeta {
  id: EquipmentType;
  label: string;
  shortLabel: string;
  colorToken: string;
  description: string;
}

export interface FocusMeta {
  id: FocusArea;
  label: string;
  shortLabel: string;
  colorToken: string;
}

export interface Exercise {
  id: string;
  name: string;
  equipment: EquipmentType;
  focus: FocusArea;
  muscleGroups: string[];
  difficulty: Difficulty;
  isIsometric?: boolean;
  defaultRepNote: string;
  breathingCue: string;
  instructions: string[];
  pilatesTip: string;
  animationId: AnimationId;
  defaultWorkSec: number;
  defaultRestSec: number;
}

export interface RoutineExerciseItem {
  instanceId: string;
  exerciseId: string;
  workSec?: number;
  restSec?: number;
  repNote?: string;
}

export interface Routine {
  id: string;
  name: string;
  description: string;
  formatSummary: string;
  estimatedMinutes: number;
  isPrebuilt: boolean;
  isModifiedPrebuilt?: boolean;
  focusLabel: string;
  workSec: number; // default global [5..600]
  restSec: number; // descanso entre ejercicios [0..300]
  roundRestSec?: number; // descanso entre rondas [0..300]
  rounds: number; // [1..20]
  items: RoutineExerciseItem[];
  createdAt: string;
  updatedAt: string;
}

export interface RoutineDraft {
  editingId: string | null;
  isEditingPrebuilt: boolean;
  name: string;
  description: string;
  formatSummary: string;
  focusLabel: string;
  workSec: number;
  restSec: number;
  roundRestSec: number;
  rounds: number;
  items: RoutineExerciseItem[];
}

export type AudioCueMode = 'web-audio-mixed' | 'vibration-only' | 'silent';

export interface AppPreferences {
  audioCueMode: AudioCueMode;
  countdownBeepLast3Sec: boolean;
  keepScreenAwake: boolean;
  showBreathingGuide: boolean;
}

export type TimerPhase = 'prep' | 'work' | 'rest' | 'completed';

export interface WorkoutStep {
  stepIndex: number;
  phase: 'prep' | 'work' | 'rest';
  isRoundRest?: boolean;
  round: number;
  totalRounds: number;
  exercisePosition: number;
  totalExercisesInRound: number;
  durationSec: number;
  repNote?: string;
  currentExercise: Exercise;
  nextExercise: Exercise | null;
}

export interface TimerState {
  routineId: string;
  routineName: string;
  steps: WorkoutStep[];
  currentStepIndex: number;
  phase: TimerPhase;
  remainingSec: number;
  isRunning: boolean;
  totalElapsedSec: number;
}
