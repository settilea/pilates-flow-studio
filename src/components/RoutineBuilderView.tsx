import { useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { getEquipmentMeta } from '../data/categories';
import { EXERCISE_MAP, EXERCISES } from '../data/exercises';
import { calculateRoutineDurationSec, clampInt } from '../engine/timerEngine';
import type { SaveDraftOptions, SaveRoutineResult } from '../hooks/useRoutines';
import type { EquipmentType, Routine, RoutineDraft } from '../types/workout';
import { EquipmentFilterBar } from './EquipmentFilterBar';

export interface RoutineBuilderViewProps {
  draft: RoutineDraft;
  setDraft: Dispatch<SetStateAction<RoutineDraft>>;
  onAddExercise: (exerciseId: string) => void;
  onResetDraft: () => void;
  onSaveDraft: (options?: SaveDraftOptions) => SaveRoutineResult;
  onSavedNavigate: (routine: Routine, startImmediately: boolean) => void;
  onUnlockAudio: () => void;
}

function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function RoutineBuilderView({
  draft,
  setDraft,
  onAddExercise,
  onResetDraft,
  onSaveDraft,
  onSavedNavigate,
  onUnlockAudio,
}: RoutineBuilderViewProps) {
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [expandedOverrides, setExpandedOverrides] = useState<Record<string, boolean>>({});

  const totalDurationSec = useMemo(
    () =>
      calculateRoutineDurationSec({
        workSec: draft.workSec,
        restSec: draft.restSec,
        roundRestSec: draft.roundRestSec,
        rounds: draft.rounds,
        items: draft.items,
      }),
    [draft]
  );

  const filteredExercises = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return EXERCISES.filter((exercise) => {
      if (selectedEquipment !== 'all' && exercise.equipment !== selectedEquipment) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        exercise.name.toLowerCase().includes(query) ||
        exercise.muscleGroups.some((m) => m.toLowerCase().includes(query))
      );
    });
  }, [selectedEquipment, searchQuery]);

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draft.items.length) {
      return;
    }
    setDraft((prev) => {
      const nextItems = [...prev.items];
      const [moved] = nextItems.splice(index, 1);
      nextItems.splice(target, 0, moved);
      return { ...prev, items: nextItems };
    });
  };

  const removeItem = (instanceId: string) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.instanceId !== instanceId),
    }));
  };

  const updateItemTimeOverride = (
    instanceId: string,
    field: 'workSec' | 'restSec',
    rawValue: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.instanceId !== instanceId) {
          return item;
        }
        if (rawValue.trim() === '') {
          const copy = { ...item };
          delete copy[field];
          return copy;
        }
        const parsed = Number(rawValue);
        if (!Number.isFinite(parsed)) {
          return item;
        }
        return {
          ...item,
          [field]:
            field === 'workSec'
              ? clampInt(parsed, 5, 600)
              : clampInt(parsed, 0, 300),
        };
      }),
    }));
  };

  const updateItemRepNote = (instanceId: string, value: string) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.instanceId !== instanceId) {
          return item;
        }
        return {
          ...item,
          repNote: value,
        };
      }),
    }));
  };

  const handleSave = (startImmediately: boolean, asNewCopy = false) => {
    if (startImmediately) {
      onUnlockAudio();
    }

    const trimmedName = draft.name.trim();
    if (!trimmedName) {
      setErrorMessage('Escribí un nombre para la rutina antes de guardarla.');
      return;
    }
    if (draft.items.length === 0) {
      setErrorMessage('Agregá al menos un ejercicio a la rutina.');
      return;
    }

    const result = onSaveDraft({ asNewCopy });
    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    setErrorMessage(null);
    onSavedNavigate(result.routine, startImmediately);
  };

  return (
    <div className="main-content" data-testid="builder-view">
      <div className="section-header">
        <h2 className="section-title">
          {draft.editingId
            ? draft.isEditingPrebuilt
              ? 'Modificar Rutina Predeterminada'
              : 'Editar Rutina Personalizada'
            : 'Armar Rutina de Pilates'}
        </h2>
        {draft.name || draft.items.length > 0 || draft.editingId ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            data-testid="builder-reset-btn"
            onClick={() => {
              onResetDraft();
              setErrorMessage(null);
            }}
          >
            Cancelar / Limpiar
          </button>
        ) : null}
      </div>

      {draft.isEditingPrebuilt ? (
        <div className="info-banner" data-testid="prebuilt-edit-banner">
          Estás modificando una rutina predeterminada. Podés guardar los cambios directamente sobre ella (siempre podrás restaurar la original) o guardarla como una copia nueva.
        </div>
      ) : null}

      {errorMessage ? (
        <div className="error-banner" role="alert" data-testid="builder-error">
          {errorMessage}
        </div>
      ) : null}

      <section className="builder-panel" aria-label="Configuración general de la rutina">
        <div className="field-group">
          <label htmlFor="routine-name-input" className="field-label">
            Nombre de la rutina
          </label>
          <input
            id="routine-name-input"
            type="text"
            className="text-input"
            placeholder="Ej. Pilates Mañanero con Barra y Banda"
            value={draft.name}
            onChange={(event) => {
              setErrorMessage(null);
              setDraft((prev) => ({ ...prev, name: event.target.value }));
            }}
          />
        </div>

        <div className="field-group">
          <label htmlFor="routine-description-input" className="field-label">
            Objetivo o notas (opcional)
          </label>
          <input
            id="routine-description-input"
            type="text"
            className="text-input"
            placeholder="Ej. Foco en movilidad dorsal, respiración suave y glúteo medio"
            value={draft.description}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, description: event.target.value }))
            }
          />
        </div>

        <div className="builder-metrics-grid-4">
          <div className="field-group">
            <label htmlFor="routine-work-input" className="field-label">
              Ejecución (s)
            </label>
            <input
              id="routine-work-input"
              type="number"
              min={5}
              max={600}
              className="number-input tabular-nums"
              value={draft.workSec === 0 ? '' : draft.workSec}
              onChange={(event) => {
                const raw = event.target.value;
                if (raw === '') {
                  setDraft((prev) => ({ ...prev, workSec: 0 }));
                  return;
                }
                const val = Number(raw);
                if (Number.isFinite(val)) {
                  setDraft((prev) => ({ ...prev, workSec: Math.round(val) }));
                }
              }}
              onBlur={() =>
                setDraft((prev) => ({
                  ...prev,
                  workSec: clampInt(prev.workSec, 5, 600),
                }))
              }
            />
          </div>

          <div className="field-group">
            <label htmlFor="routine-rest-input" className="field-label">
              Transición (s)
            </label>
            <input
              id="routine-rest-input"
              type="number"
              min={0}
              max={300}
              className="number-input tabular-nums"
              value={draft.restSec}
              onChange={(event) => {
                const raw = event.target.value;
                if (raw === '') {
                  setDraft((prev) => ({ ...prev, restSec: 0 }));
                  return;
                }
                const val = Number(raw);
                if (Number.isFinite(val)) {
                  setDraft((prev) => ({ ...prev, restSec: Math.round(val) }));
                }
              }}
              onBlur={() =>
                setDraft((prev) => ({
                  ...prev,
                  restSec: clampInt(prev.restSec, 0, 300),
                }))
              }
            />
          </div>

          <div className="field-group">
            <label htmlFor="routine-round-rest-input" className="field-label">
              Entre rondas (s)
            </label>
            <input
              id="routine-round-rest-input"
              type="number"
              min={0}
              max={300}
              className="number-input tabular-nums"
              value={draft.roundRestSec}
              onChange={(event) => {
                const raw = event.target.value;
                if (raw === '') {
                  setDraft((prev) => ({ ...prev, roundRestSec: 0 }));
                  return;
                }
                const val = Number(raw);
                if (Number.isFinite(val)) {
                  setDraft((prev) => ({ ...prev, roundRestSec: Math.round(val) }));
                }
              }}
              onBlur={() =>
                setDraft((prev) => ({
                  ...prev,
                  roundRestSec: clampInt(prev.roundRestSec, 0, 300),
                }))
              }
            />
          </div>

          <div className="field-group">
            <label htmlFor="routine-rounds-input" className="field-label">
              Rondas
            </label>
            <input
              id="routine-rounds-input"
              type="number"
              min={1}
              max={20}
              className="number-input tabular-nums"
              value={draft.rounds === 0 ? '' : draft.rounds}
              onChange={(event) => {
                const raw = event.target.value;
                if (raw === '') {
                  setDraft((prev) => ({ ...prev, rounds: 0 }));
                  return;
                }
                const val = Number(raw);
                if (Number.isFinite(val)) {
                  setDraft((prev) => ({ ...prev, rounds: Math.round(val) }));
                }
              }}
              onBlur={() =>
                setDraft((prev) => ({
                  ...prev,
                  rounds: clampInt(prev.rounds, 1, 20),
                }))
              }
            />
          </div>
        </div>

        <div className="builder-summary-bar">
          <span className="section-meta">
            {draft.items.length} ejercicios seleccionados
          </span>
          <strong className="tabular-nums" data-testid="builder-total-duration">
            Tiempo guiado: {formatDurationMMSS(totalDurationSec)}
          </strong>
        </div>

        <div className="builder-save-actions">
          <button
            type="button"
            className="btn btn-primary btn-block"
            data-testid="builder-save-and-start-btn"
            onClick={() => handleSave(true, false)}
          >
            Guardar y entrenar
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-block"
            data-testid="builder-save-btn"
            onClick={() => handleSave(false, false)}
          >
            {draft.editingId ? 'Guardar cambios en rutina' : 'Guardar rutina'}
          </button>
          {draft.editingId ? (
            <button
              type="button"
              className="btn btn-ghost btn-block"
              data-testid="builder-save-copy-btn"
              onClick={() => handleSave(false, true)}
            >
              Guardar como copia nueva
            </button>
          ) : null}
        </div>
      </section>

      <section className="builder-panel" aria-labelledby="selected-exercises-heading">
        <h3 id="selected-exercises-heading" className="section-title">
          Secuencia de ejercicios ({draft.items.length})
        </h3>

        {draft.items.length > 0 ? (
          <div className="card-list" data-testid="builder-selected-list">
            {draft.items.map((item, index) => {
              const exercise = EXERCISE_MAP.get(item.exerciseId);
              const showOverride = Boolean(expandedOverrides[item.instanceId]);
              const eqMeta = exercise ? getEquipmentMeta(exercise.equipment) : null;

              return (
                <div
                  key={item.instanceId}
                  className="builder-item-row"
                  data-testid={`builder-item-${index}`}
                >
                  <div className="builder-item-top">
                    <div>
                      <div className="builder-item-title">
                        {index + 1}. {exercise?.name ?? item.exerciseId}
                      </div>
                      <div className="builder-item-subrow">
                        {eqMeta ? (
                          <span
                            className="builder-eq-tag"
                            style={{ color: `var(${eqMeta.colorToken})` }}
                          >
                            ● {eqMeta.label}
                          </span>
                        ) : null}
                        {item.repNote ? (
                          <span className="section-meta">· {item.repNote}</span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="builder-item-controls">
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Subir ${exercise?.name ?? 'ejercicio'}`}
                      disabled={index === 0}
                      onClick={() => moveItem(index, -1)}
                    >
                      ↑ Subir
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Bajar ${exercise?.name ?? 'ejercicio'}`}
                      disabled={index === draft.items.length - 1}
                      onClick={() => moveItem(index, 1)}
                    >
                      ↓ Bajar
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-expanded={showOverride}
                      onClick={() =>
                        setExpandedOverrides((prev) => ({
                          ...prev,
                          [item.instanceId]: !prev[item.instanceId],
                        }))
                      }
                    >
                      Ajustar
                    </button>
                    <button
                      type="button"
                      className="icon-btn btn-danger"
                      aria-label={`Quitar ${exercise?.name ?? 'ejercicio'}`}
                      onClick={() => removeItem(item.instanceId)}
                    >
                      Quitar
                    </button>
                  </div>

                  {showOverride ? (
                    <div className="builder-overrides-stack">
                      <div className="builder-overrides">
                        <div className="field-group">
                          <label
                            htmlFor={`override-work-${item.instanceId}`}
                            className="field-label"
                          >
                            Ejecución propia (s)
                          </label>
                          <input
                            id={`override-work-${item.instanceId}`}
                            type="number"
                            min={5}
                            max={600}
                            placeholder={`${clampInt(draft.workSec, 5, 600)}`}
                            className="number-input tabular-nums"
                            value={item.workSec ?? ''}
                            onChange={(event) =>
                              updateItemTimeOverride(
                                item.instanceId,
                                'workSec',
                                event.target.value
                              )
                            }
                          />
                        </div>
                        <div className="field-group">
                          <label
                            htmlFor={`override-rest-${item.instanceId}`}
                            className="field-label"
                          >
                            Transición propia (s)
                          </label>
                          <input
                            id={`override-rest-${item.instanceId}`}
                            type="number"
                            min={0}
                            max={300}
                            placeholder={`${clampInt(draft.restSec, 0, 300)}`}
                            className="number-input tabular-nums"
                            value={item.restSec ?? ''}
                            onChange={(event) =>
                              updateItemTimeOverride(
                                item.instanceId,
                                'restSec',
                                event.target.value
                              )
                            }
                          />
                        </div>
                      </div>
                      <div className="field-group">
                        <label
                          htmlFor={`override-repnote-${item.instanceId}`}
                          className="field-label"
                        >
                          Indicaciones / repeticiones
                        </label>
                        <input
                          id={`override-repnote-${item.instanceId}`}
                          type="text"
                          className="text-input"
                          placeholder={exercise?.defaultRepNote ?? 'Ej. 10 a 12 reps lentas'}
                          value={item.repNote ?? ''}
                          onChange={(event) =>
                            updateItemRepNote(item.instanceId, event.target.value)
                          }
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <p>Aún no agregaste ejercicios a esta secuencia.</p>
            <p className="section-meta">
              Elegí abajo filtrando por Sin equipo, Barra, Barra + Elásticos o Bandas elásticas.
            </p>
          </div>
        )}
      </section>

      <section className="builder-panel" aria-labelledby="builder-picker-heading">
        <h3 id="builder-picker-heading" className="section-title">
          Agregar ejercicios de la biblioteca
        </h3>

        <EquipmentFilterBar
          selectedEquipment={selectedEquipment}
          onSelectEquipment={setSelectedEquipment}
          ariaLabel="Filtrar ejercicios en el constructor"
        />

        <div className="field-group">
          <label htmlFor="builder-search-input" className="field-label">
            Buscar para agregar
          </label>
          <input
            id="builder-search-input"
            type="search"
            className="text-input"
            placeholder="Filtrar por nombre o músculo..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>

        <div className="card-list" data-testid="builder-exercise-picker">
          {filteredExercises.map((exercise) => {
            const eqMeta = getEquipmentMeta(exercise.equipment);
            return (
              <div key={exercise.id} className="builder-picker-row">
                <div>
                  <div className="builder-item-title">{exercise.name}</div>
                  <span
                    className="builder-eq-tag"
                    style={{ color: `var(${eqMeta.colorToken})` }}
                  >
                    ● {eqMeta.label}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  data-testid={`builder-add-${exercise.id}`}
                  onClick={() => {
                    setErrorMessage(null);
                    onAddExercise(exercise.id);
                  }}
                >
                  Agregar
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
