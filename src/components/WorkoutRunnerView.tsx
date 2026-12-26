import { useEffect, useRef, useState } from 'react';
import { getEquipmentMeta } from '../data/categories';
import { EXERCISE_MAP } from '../data/exercises';
import { clampInt } from '../engine/timerEngine';
import { useWorkoutTimer } from '../hooks/useWorkoutTimer';
import { audioCueService } from '../services/audioCue';
import type { WorkoutHistoryEntry } from '../types/history';
import type { AppPreferences, AudioCueMode, Routine } from '../types/workout';
import { getRoutineEquipmentSet } from './RoutineCard';
import { PilatesMotionFigure } from './motion';

export interface WorkoutRunnerViewProps {
  routine: Routine;
  preferences: AppPreferences;
  onChangeAudioMode: (mode: AudioCueMode) => void;
  onExit: () => void;
  onWorkoutCompleted?: (entry: WorkoutHistoryEntry) => void;
}

function formatMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const AUDIO_MODE_LABEL: Record<AudioCueMode, string> = {
  'web-audio-mixed': '🔔 Campana',
  'vibration-only': '📳 Vibración',
  silent: '🔇 Silencio',
};

const AUDIO_MODE_ORDER: readonly AudioCueMode[] = [
  'web-audio-mixed',
  'vibration-only',
  'silent',
];

export function WorkoutRunnerView({
  routine,
  preferences,
  onChangeAudioMode,
  onExit,
  onWorkoutCompleted,
}: WorkoutRunnerViewProps) {
  const { state, currentStep, togglePause, nextStep, previousStep, restart } =
    useWorkoutTimer(routine, EXERCISE_MAP, preferences);
  const [confirmingExit, setConfirmingExit] = useState(false);
  const savedCompletionRef = useRef(false);

  const isCompletedState = state?.phase === 'completed';

  useEffect(() => {
    if (!isCompletedState) {
      savedCompletionRef.current = false;
      return;
    }
    if (savedCompletionRef.current || !state || !onWorkoutCompleted) {
      return;
    }
    savedCompletionRef.current = true;
    onWorkoutCompleted({
      id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      routineId: routine.id,
      routineName: routine.name,
      focusLabel: routine.focusLabel,
      completedAt: new Date().toISOString(),
      durationSec: state.totalElapsedSec,
      roundsCompleted: state.steps[0]?.totalRounds ?? clampInt(routine.rounds, 1, 20),
      exercisesCount: routine.items.length,
      equipmentUsed: getRoutineEquipmentSet(routine),
    });
  }, [isCompletedState, state, onWorkoutCompleted, routine]);

  if (!state) {
    return (
      <div className="workout-runner" data-testid="workout-runner">
        <div className="runner-stage">
          <p>No se pudo iniciar la rutina.</p>
          <button type="button" className="btn btn-primary" onClick={onExit}>
            Volver a rutinas
          </button>
        </div>
      </div>
    );
  }

  const isCompleted = state.phase === 'completed';
  const isPrepOrRest = state.phase === 'prep' || state.phase === 'rest';
  const upcomingStep = isPrepOrRest ? (state.steps[state.currentStepIndex + 1] ?? null) : null;
  const progressRatio =
    state.steps.length > 0
      ? Math.min(1, (state.currentStepIndex + (isCompleted ? 1 : 0)) / state.steps.length)
      : 1;

  const handleCycleAudioMode = () => {
    const idx = AUDIO_MODE_ORDER.indexOf(preferences.audioCueMode);
    const nextMode = AUDIO_MODE_ORDER[(idx + 1) % AUDIO_MODE_ORDER.length];
    if (nextMode === 'web-audio-mixed') {
      audioCueService.unlock('web-audio-mixed');
    }
    onChangeAudioMode(nextMode);
  };

  const handleExitClick = () => {
    if (isCompleted) {
      onExit();
      return;
    }
    setConfirmingExit(true);
  };

  return (
    <div
      className="workout-runner"
      data-testid="workout-runner"
      data-phase={state.phase}
    >
      <header className="runner-topbar">
        <div className="runner-topbar-row">
          <h1 className="runner-routine-title">{routine.name}</h1>
          <div className="runner-topbar-actions">
            <button
              type="button"
              className="runner-mini-btn"
              aria-label={`Cambiar modo de alerta: ${AUDIO_MODE_LABEL[preferences.audioCueMode]}`}
              data-testid="runner-audio-mode-btn"
              onClick={handleCycleAudioMode}
            >
              {AUDIO_MODE_LABEL[preferences.audioCueMode]}
            </button>
            <button
              type="button"
              className="runner-mini-btn"
              data-testid="runner-exit-btn"
              onClick={handleExitClick}
            >
              Salir
            </button>
          </div>
        </div>

        <div className="runner-topbar-meta">
          <span className="tabular-nums" data-testid="runner-progress">
            {currentStep
              ? currentStep.phase === 'prep'
                ? `ALINEACIÓN · Preparación · Ronda 1/${currentStep.totalRounds}`
                : `Ejercicio ${currentStep.exercisePosition}/${currentStep.totalExercisesInRound} · Ronda ${currentStep.round}/${currentStep.totalRounds}`
              : 'Sesión completada'}
          </span>
          <span className="runner-tempo-hint">Powerhouse · 3s/3s</span>
        </div>

        <div className="runner-progress-track" aria-hidden="true">
          <div
            className="runner-progress-fill"
            style={{ width: `${Math.round(progressRatio * 100)}%` }}
          />
        </div>
      </header>

      {confirmingExit && !isCompleted ? (
        <div
          className="runner-exit-confirm"
          role="alertdialog"
          aria-label="Confirmar salida de la sesión"
          data-testid="runner-exit-confirm"
        >
          <strong>¿Salir de la sesión actual de Pilates?</strong>
          <div className="runner-exit-confirm-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setConfirmingExit(false)}
            >
              Seguir en el mat
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              data-testid="runner-confirm-exit-btn"
              onClick={onExit}
            >
              Sí, salir
            </button>
          </div>
        </div>
      ) : null}

      <main className="runner-stage">
        {state.phase === 'work' && currentStep ? (
          <>
            <div className="runner-badges-row">
              <span className="phase-banner is-work">
                {currentStep.currentExercise.isIsometric
                  ? 'ISOMETRÍA · SOSTENÉ Y RESPIRÁ'
                  : 'FLUJO CONTROLADO · EJECUCIÓN'}
              </span>
              <span
                className="category-badge"
                style={{
                  color: `var(${getEquipmentMeta(currentStep.currentExercise.equipment).colorToken})`,
                }}
              >
                <span className="category-dot" aria-hidden="true" />
                <span>{getEquipmentMeta(currentStep.currentExercise.equipment).label}</span>
              </span>
            </div>

            <div
              className="runner-timer-display tabular-nums"
              data-testid="runner-timer"
            >
              {formatMMSS(state.remainingSec)}
            </div>

            {currentStep.repNote ? (
              <div className="runner-repnote-pill" data-testid="runner-repnote">
                {currentStep.repNote}
              </div>
            ) : null}

            <PilatesMotionFigure
              exercise={currentStep.currentExercise}
              paused={!state.isRunning}
              variant="work"
              showBreathing={preferences.showBreathingGuide}
              testId="active-exercise-animation"
            />

            <h2 className="runner-exercise-name" data-testid="runner-exercise-name">
              {currentStep.currentExercise.name}
            </h2>

            <p className="runner-breath-line">
              <strong>Respiración:</strong> {currentStep.currentExercise.breathingCue}
            </p>

            <p className="runner-tip">
              <strong>Clave:</strong> {currentStep.currentExercise.pilatesTip}
            </p>
          </>
        ) : null}

        {(state.phase === 'prep' || state.phase === 'rest') &&
        currentStep &&
        currentStep.nextExercise ? (
          <>
            <span
              className={`phase-banner ${state.phase === 'prep' ? 'is-prep' : 'is-rest'}`}
              data-testid="phase-banner"
            >
              {state.phase === 'prep'
                ? 'RESPIRÁ · PREPARÁ TU MAT'
                : currentStep.isRoundRest
                  ? 'DESCANSO ENTRE RONDAS · SOLTÁ HOMBROS'
                  : 'TRANSICIÓN SUAVE · CAMBIO DE POSTURA'}
            </span>

            <div
              className={`runner-timer-display tabular-nums ${
                state.phase === 'prep' ? 'is-prep' : 'is-rest'
              }`}
              data-testid="runner-timer"
            >
              {formatMMSS(state.remainingSec)}
            </div>

            <section
              className={`runner-upcoming-card ${state.phase === 'prep' ? 'is-prep' : ''}`}
              aria-label={state.phase === 'prep' ? 'Primer ejercicio' : 'Siguiente ejercicio'}
              data-testid="upcoming-exercise-card"
            >
              <div className="runner-upcoming-header">
                <span
                  className={`runner-upcoming-kicker ${
                    state.phase === 'prep' ? 'is-prep' : ''
                  }`}
                >
                  {state.phase === 'prep' ? 'Primer ejercicio' : 'Siguiente postura'}
                </span>
                <span
                  className="category-badge"
                  style={{
                    color: `var(${getEquipmentMeta(currentStep.nextExercise.equipment).colorToken})`,
                  }}
                >
                  <span className="category-dot" aria-hidden="true" />
                  <span>{getEquipmentMeta(currentStep.nextExercise.equipment).label}</span>
                </span>
              </div>

              <div className="runner-upcoming-header">
                <h2 className="runner-upcoming-name" data-testid="upcoming-exercise-name">
                  {currentStep.nextExercise.name}
                </h2>
                <span className="pill tabular-nums">
                  {upcomingStep?.durationSec ?? routine.workSec}s
                </span>
              </div>

              <PilatesMotionFigure
                exercise={currentStep.nextExercise}
                paused={!state.isRunning}
                variant="rest"
                showBreathing={false}
                testId="upcoming-exercise-animation"
              />

              {currentStep.nextExercise.instructions.length > 0 ? (
                <div
                  className="runner-upcoming-instructions"
                  data-testid="upcoming-exercise-instructions"
                >
                  <span className="runner-upcoming-instructions-title">Alineación:</span>
                  <ol className="runner-upcoming-instructions-list">
                    {currentStep.nextExercise.instructions.map((stepText, idx) => (
                      <li key={idx}>{stepText}</li>
                    ))}
                  </ol>
                </div>
              ) : null}
            </section>
          </>
        ) : null}

        {isCompleted ? (
          <section className="runner-completed-card" data-testid="runner-completed">
            <span className="phase-banner is-rest">PRÁCTICA COMPLETADA</span>
            <h2 className="section-title">¡Excelente sesión de Pilates!</h2>
            <p className="routine-description">
              Vuelta a la calma (3 a 5 min): quedate sentada en el mat con respiraciones profundas, estirando suavemente cuello, hombros, glúteos y zona lumbar.
            </p>

            <div className="runner-completed-stats">
              <div className="stat-tile">
                <div className="stat-value tabular-nums">
                  {formatMMSS(state.totalElapsedSec)}
                </div>
                <div className="stat-label">Tiempo guiado</div>
              </div>
              <div className="stat-tile">
                <div className="stat-value tabular-nums">
                  {state.steps[0]?.totalRounds ?? clampInt(routine.rounds, 1, 20)}
                </div>
                <div className="stat-label">Rondas completadas</div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-block"
              data-testid="runner-repeat-btn"
              onClick={restart}
            >
              Repetir rutina
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-block"
              data-testid="runner-back-to-routines-btn"
              onClick={onExit}
            >
              Volver a rutinas
            </button>
          </section>
        ) : null}
      </main>

      <footer className="runner-controls" aria-label="Controles de sesión">
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="runner-prev-btn"
          onClick={previousStep}
        >
          Anterior
        </button>
        <button
          type="button"
          className={`btn ${state.isRunning ? 'btn-secondary' : 'btn-primary'}`}
          data-testid="runner-pause-btn"
          disabled={isCompleted}
          onClick={togglePause}
        >
          {state.isRunning ? 'Pausar' : 'Reanudar'}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="runner-next-btn"
          disabled={isCompleted}
          onClick={nextStep}
        >
          Siguiente
        </button>
      </footer>
    </div>
  );
}
