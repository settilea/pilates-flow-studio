import { getEquipmentMeta } from '../data/categories';
import { EXERCISE_MAP } from '../data/exercises';
import { calculateRoutineDurationSec } from '../engine/timerEngine';
import type { EquipmentType, Routine } from '../types/workout';

export interface RoutineCardProps {
  routine: Routine;
  onStart: (routine: Routine) => void;
  onEdit: (routine: Routine) => void;
  onDuplicate: (routine: Routine) => void;
  onRestoreOriginal?: (routineId: string) => void;
  onDelete?: (routineId: string) => void;
}

function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getRoutineEquipmentSet(routine: Routine): EquipmentType[] {
  const seen = new Set<EquipmentType>();
  for (const item of routine.items) {
    const ex = EXERCISE_MAP.get(item.exerciseId);
    if (ex) {
      seen.add(ex.equipment);
    }
  }
  return Array.from(seen);
}

export function RoutineCard({
  routine,
  onStart,
  onEdit,
  onDuplicate,
  onRestoreOriginal,
  onDelete,
}: RoutineCardProps) {
  const totalDurationSec = calculateRoutineDurationSec(routine);
  const equipmentUsed = getRoutineEquipmentSet(routine);
  const previewNames = routine.items
    .slice(0, 4)
    .map((item) => EXERCISE_MAP.get(item.exerciseId)?.name ?? item.exerciseId);
  const remainingCount = Math.max(0, routine.items.length - previewNames.length);

  return (
    <article
      className={`routine-card${routine.isPrebuilt ? ' is-prebuilt' : ''}${
        routine.isModifiedPrebuilt ? ' is-modified' : ''
      }`}
      data-testid={`routine-card-${routine.id}`}
    >
      <div className="routine-card-top">
        <div>
          <div className="routine-title-row">
            <h3 className="routine-card-title">{routine.name}</h3>
            {routine.isModifiedPrebuilt ? (
              <span className="modified-badge" data-testid={`routine-modified-${routine.id}`}>
                Editada
              </span>
            ) : null}
          </div>
          <span className="section-meta">{routine.focusLabel}</span>
        </div>
        <div className="routine-duration-stack">
          <span
            className="routine-duration-badge tabular-nums"
            title="Duración activa en temporizador"
          >
            {formatDurationMMSS(totalDurationSec)}
          </span>
          <span className="routine-session-note tabular-nums">
            Clase ~{routine.estimatedMinutes} min
          </span>
        </div>
      </div>

      {routine.formatSummary ? (
        <p className="routine-format-note">{routine.formatSummary}</p>
      ) : null}

      {routine.description ? (
        <p className="routine-description">{routine.description}</p>
      ) : null}

      {equipmentUsed.length > 0 ? (
        <div className="routine-equipment-row" aria-label="Equipamiento requerido">
          {equipmentUsed.map((eqId) => {
            const meta = getEquipmentMeta(eqId);
            return (
              <span
                key={eqId}
                className="category-badge"
                style={{ color: `var(${meta.colorToken})` }}
              >
                <span className="category-dot" aria-hidden="true" />
                <span>{meta.shortLabel}</span>
              </span>
            );
          })}
        </div>
      ) : null}

      <div className="routine-stats">
        <span className="pill tabular-nums">{routine.workSec}s ejecución</span>
        <span className="pill tabular-nums">{routine.restSec}s transición</span>
        {routine.roundRestSec && routine.roundRestSec !== routine.restSec ? (
          <span className="pill tabular-nums">{routine.roundRestSec}s entre rondas</span>
        ) : null}
        <span className="pill tabular-nums">{routine.rounds} rondas</span>
        <span className="pill tabular-nums">{routine.items.length} ejercicios</span>
      </div>

      <div className="routine-preview-chips" aria-label="Vista previa de ejercicios">
        {previewNames.map((name, idx) => (
          <span key={`${routine.id}-prev-${idx}`} className="exercise-mini-chip">
            {name}
          </span>
        ))}
        {remainingCount > 0 ? (
          <span className="exercise-mini-chip">+{remainingCount} más</span>
        ) : null}
      </div>

      <div className="routine-actions">
        <button
          type="button"
          className="btn btn-primary"
          data-testid={`start-routine-${routine.id}`}
          onClick={() => onStart(routine)}
        >
          Entrenar
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          data-testid={`edit-routine-${routine.id}`}
          onClick={() => onEdit(routine)}
        >
          Editar
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          data-testid={`duplicate-routine-${routine.id}`}
          onClick={() => onDuplicate(routine)}
        >
          Duplicar
        </button>
        {routine.isPrebuilt && routine.isModifiedPrebuilt && onRestoreOriginal ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            data-testid={`restore-routine-${routine.id}`}
            onClick={() => onRestoreOriginal(routine.id)}
          >
            Restaurar original
          </button>
        ) : null}
        {!routine.isPrebuilt && onDelete ? (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            data-testid={`delete-routine-${routine.id}`}
            onClick={() => onDelete(routine.id)}
          >
            Eliminar
          </button>
        ) : null}
      </div>
    </article>
  );
}
