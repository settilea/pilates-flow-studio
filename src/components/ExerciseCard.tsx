import { useState } from 'react';
import { getEquipmentMeta, getFocusMeta } from '../data/categories';
import type { Exercise } from '../types/workout';
import { PilatesMotionFigure } from './motion';

export interface ExerciseCardProps {
  exercise: Exercise;
  onAddToBuilder: (exerciseId: string) => void;
}

const DIFFICULTY_LABEL: Record<Exercise['difficulty'], string> = {
  suave: 'Suave',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
};

export function ExerciseCard({ exercise, onAddToBuilder }: ExerciseCardProps) {
  const [expanded, setExpanded] = useState(false);
  const equipmentMeta = getEquipmentMeta(exercise.equipment);
  const focusMeta = getFocusMeta(exercise.focus);

  return (
    <article className="exercise-card" data-testid={`exercise-card-${exercise.id}`}>
      <div className="exercise-card-header">
        <div className="exercise-card-badges">
          <span
            className="category-badge"
            style={{ color: `var(${equipmentMeta.colorToken})` }}
          >
            <span className="category-dot" aria-hidden="true" />
            <span>{equipmentMeta.label}</span>
          </span>
          <span
            className="pill"
            style={{ borderColor: `var(${focusMeta.colorToken})` }}
          >
            {focusMeta.shortLabel}
          </span>
          <span className="pill">{DIFFICULTY_LABEL[exercise.difficulty]}</span>
          {exercise.isIsometric ? <span className="pill">Isométrico</span> : null}
        </div>

        <h3 className="exercise-card-title">{exercise.name}</h3>
        <p className="exercise-card-muscles">
          Enfoque: {exercise.muscleGroups.join(' · ')}
        </p>
        <p className="exercise-card-repnote">{exercise.defaultRepNote}</p>
      </div>

      {expanded ? (
        <div className="exercise-details">
          <PilatesMotionFigure
            exercise={exercise}
            paused={false}
            variant="catalog"
            testId={`catalog-animation-${exercise.id}`}
          />
          <div className="breathing-cue-box">
            <strong>Respiración:</strong> {exercise.breathingCue}
          </div>
          <ol className="exercise-instructions">
            {exercise.instructions.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
          <div className="pilates-tip-box">
            <strong>Clave Powerhouse:</strong> {exercise.pilatesTip}
          </div>
        </div>
      ) : null}

      <div className="exercise-card-actions">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          aria-expanded={expanded}
          data-testid={`toggle-exercise-${exercise.id}`}
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? 'Ocultar movimiento' : 'Ver animación y técnica'}
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          data-testid={`add-exercise-${exercise.id}`}
          onClick={() => onAddToBuilder(exercise.id)}
        >
          Añadir a rutina
        </button>
      </div>
    </article>
  );
}
