import { getEquipmentMeta } from '../data/categories';
import type { WorkoutHistoryEntry } from '../types/history';

export interface HistoryViewProps {
  entries: readonly WorkoutHistoryEntry[];
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onGoToRoutines: () => void;
}

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

function formatDateLabel(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function HistoryView({
  entries,
  onDeleteEntry,
  onClearAll,
  onGoToRoutines,
}: HistoryViewProps) {
  const totalSessions = entries.length;
  const totalDurationSec = entries.reduce((sum, item) => sum + item.durationSec, 0);
  const totalRounds = entries.reduce((sum, item) => sum + item.roundsCompleted, 0);

  return (
    <section className="main-content" data-testid="history-view">
      <div className="section-header">
        <div>
          <h2 className="section-title">Historial de sesiones</h2>
          <p className="section-meta">
            Guardado en este dispositivo · Sin conexión requerida
          </p>
        </div>
        {entries.length > 0 ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            data-testid="history-clear-btn"
            onClick={onClearAll}
          >
            Limpiar
          </button>
        ) : null}
      </div>

      <div className="history-summary-grid" data-testid="history-summary">
        <div className="stat-tile">
          <div className="stat-value tabular-nums" data-testid="history-total-sessions">
            {totalSessions}
          </div>
          <div className="stat-label">Sesiones</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value tabular-nums">
            {Math.round(totalDurationSec / 60)} min
          </div>
          <div className="stat-label">Tiempo en mat</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value tabular-nums">{totalRounds}</div>
          <div className="stat-label">Rondas totales</div>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="empty-state" data-testid="history-empty">
          <p>Todavía no registraste sesiones finalizadas.</p>
          <p className="section-meta">
            Cada vez que completes una rutina de Pilates quedará guardada acá con tiempo, rondas y equipo utilizado.
          </p>
          <button type="button" className="btn btn-primary" onClick={onGoToRoutines}>
            Ir a Rutinas
          </button>
        </div>
      ) : (
        <div className="card-list" data-testid="history-list">
          {entries.map((entry) => (
            <article
              key={entry.id}
              className="history-card"
              data-testid={`history-entry-${entry.id}`}
            >
              <div className="history-card-top">
                <div className="history-card-title-wrap">
                  <h3 className="history-card-title">{entry.routineName}</h3>
                  <span className="history-card-date">{formatDateLabel(entry.completedAt)}</span>
                </div>
                <button
                  type="button"
                  className="runner-mini-btn"
                  aria-label={`Eliminar sesión ${entry.routineName}`}
                  data-testid={`history-delete-${entry.id}`}
                  onClick={() => onDeleteEntry(entry.id)}
                >
                  ✕
                </button>
              </div>

              <div className="history-card-metrics">
                <span className="pill tabular-nums">⏱ {formatDuration(entry.durationSec)}</span>
                <span className="pill tabular-nums">
                  {entry.roundsCompleted} {entry.roundsCompleted === 1 ? 'ronda' : 'rondas'}
                </span>
                <span className="pill tabular-nums">{entry.exercisesCount} ejercicios</span>
                {entry.equipmentUsed.map((eqId) => {
                  const meta = getEquipmentMeta(eqId);
                  return (
                    <span
                      key={eqId}
                      className="pill"
                      style={{ color: `var(${meta.colorToken})` }}
                    >
                      ● {meta.shortLabel}
                    </span>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
