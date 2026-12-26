import { useMemo, useState } from 'react';
import { PILATES_EXECUTION_KEYS } from '../data/routines';
import type { AppPreferences, AudioCueMode, EquipmentType, Routine } from '../types/workout';
import { EquipmentFilterBar } from './EquipmentFilterBar';
import { getRoutineEquipmentSet, RoutineCard } from './RoutineCard';

export interface RoutinesViewProps {
  prebuiltRoutines: readonly Routine[];
  customRoutines: Routine[];
  preferences: AppPreferences;
  onUpdatePreferences: (next: AppPreferences) => void;
  onSelectAudioMode: (mode: AudioCueMode) => void;
  onStartRoutine: (routine: Routine) => void;
  onEditRoutine: (routine: Routine) => void;
  onDuplicateRoutine: (routine: Routine) => void;
  onRestorePrebuiltRoutine: (routineId: string) => void;
  onDeleteRoutine: (routineId: string) => void;
  onCreateNew: () => void;
}

const AUDIO_MODE_OPTIONS: readonly { mode: AudioCueMode; label: string }[] = [
  { mode: 'web-audio-mixed', label: 'Campana + Música' },
  { mode: 'vibration-only', label: 'Solo vibración' },
  { mode: 'silent', label: 'Silencio' },
];

export function RoutinesView({
  prebuiltRoutines,
  customRoutines,
  preferences,
  onUpdatePreferences,
  onSelectAudioMode,
  onStartRoutine,
  onEditRoutine,
  onDuplicateRoutine,
  onRestorePrebuiltRoutine,
  onDeleteRoutine,
  onCreateNew,
}: RoutinesViewProps) {
  const [showGuide, setShowGuide] = useState(false);
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentType | 'all'>('all');

  const filteredPrebuilt = useMemo(() => {
    if (equipmentFilter === 'all') {
      return prebuiltRoutines;
    }
    return prebuiltRoutines.filter((routine) =>
      getRoutineEquipmentSet(routine).includes(equipmentFilter)
    );
  }, [prebuiltRoutines, equipmentFilter]);

  const filteredCustom = useMemo(() => {
    if (equipmentFilter === 'all') {
      return customRoutines;
    }
    return customRoutines.filter((routine) =>
      getRoutineEquipmentSet(routine).includes(equipmentFilter)
    );
  }, [customRoutines, equipmentFilter]);

  return (
    <div className="main-content" data-testid="routines-view">
      {/* Tarjeta desplegable con las Claves de ejecución del documento .md */}
      <section className="studio-guide-card" aria-label="Claves de ejecución de Pilates">
        <button
          type="button"
          className="studio-guide-toggle"
          aria-expanded={showGuide}
          data-testid="toggle-pilates-guide"
          onClick={() => setShowGuide((prev) => !prev)}
        >
          <div className="studio-guide-header-copy">
            <span className="studio-guide-title">Claves de ejecución · Método Pilates</span>
            <span className="studio-guide-subtitle">
              Respiración costal · Ritmo 3s/3s · Powerhouse activo
            </span>
          </div>
          <span className="studio-guide-chevron" aria-hidden="true">
            {showGuide ? '▴' : '▾'}
          </span>
        </button>

        {showGuide ? (
          <div className="studio-guide-body" data-testid="pilates-guide-content">
            {PILATES_EXECUTION_KEYS.map((item) => (
              <div key={item.title} className="studio-guide-item">
                <strong>{item.title}:</strong> <span>{item.detail}</span>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {/* Preferencias de sonido, respiración y pantalla */}
      <section className="audio-strip" aria-label="Preferencias de sesión y sonido">
        <div className="audio-strip-header">
          <span className="audio-strip-title">Sonido y guía de sesión</span>
          <span className="audio-strip-note">Compatible con tu música</span>
        </div>

        <div className="audio-mode-group" role="group" aria-label="Modo de alerta sonora">
          {AUDIO_MODE_OPTIONS.map((option) => {
            const active = preferences.audioCueMode === option.mode;
            return (
              <button
                key={option.mode}
                type="button"
                className={`audio-mode-btn${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => onSelectAudioMode(option.mode)}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <label className="toggle-row">
          <span>Guía visual de respiración (Inhalá / Exhalá)</span>
          <input
            type="checkbox"
            checked={preferences.showBreathingGuide}
            onChange={(event) =>
              onUpdatePreferences({
                ...preferences,
                showBreathingGuide: event.target.checked,
              })
            }
          />
        </label>

        <label className="toggle-row">
          <span>Pulso suave en últimos 3 segundos</span>
          <input
            type="checkbox"
            checked={preferences.countdownBeepLast3Sec}
            onChange={(event) =>
              onUpdatePreferences({
                ...preferences,
                countdownBeepLast3Sec: event.target.checked,
              })
            }
          />
        </label>

        <label className="toggle-row">
          <span>Mantener pantalla encendida en el mat</span>
          <input
            type="checkbox"
            checked={preferences.keepScreenAwake}
            onChange={(event) =>
              onUpdatePreferences({
                ...preferences,
                keepScreenAwake: event.target.checked,
              })
            }
          />
        </label>
      </section>

      <section aria-label="Filtrar rutinas por equipamiento">
        <EquipmentFilterBar
          selectedEquipment={equipmentFilter}
          onSelectEquipment={setEquipmentFilter}
          ariaLabel="Filtrar rutinas por equipamiento incluido"
        />
      </section>

      {/* Rutinas personalizadas */}
      <section aria-labelledby="custom-routines-heading">
        <div className="section-header" style={{ marginBottom: '10px' }}>
          <h2 id="custom-routines-heading" className="section-title">
            Tus rutinas personalizadas
          </h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            data-testid="create-new-routine-btn"
            onClick={onCreateNew}
          >
            + Nueva rutina
          </button>
        </div>

        {filteredCustom.length > 0 ? (
          <div className="card-list">
            {filteredCustom.map((routine) => (
              <RoutineCard
                key={routine.id}
                routine={routine}
                onStart={onStartRoutine}
                onEdit={onEditRoutine}
                onDuplicate={onDuplicateRoutine}
                onDelete={onDeleteRoutine}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>
              {customRoutines.length === 0
                ? 'Aún no creaste rutinas nuevas desde cero.'
                : 'Ninguna rutina personalizada coincide con este filtro de equipo.'}
            </p>
            <p className="section-meta">
              Podés editar y guardar directamente cualquiera de las 10 rutinas predeterminadas de abajo, o armar una propia.
            </p>
          </div>
        )}
      </section>

      {/* 10 Rutinas Predeterminadas editables */}
      <section aria-labelledby="prebuilt-routines-heading">
        <div className="section-header" style={{ marginBottom: '10px' }}>
          <div>
            <h2 id="prebuilt-routines-heading" className="section-title">
              Rutinas de Pilates Full Body
            </h2>
            <p className="section-meta">
              Editables y guardables · Sin equipo, Barra, Barra + Elásticos y Bandas
            </p>
          </div>
          <span className="section-meta tabular-nums">{filteredPrebuilt.length} listas</span>
        </div>

        <div className="card-list">
          {filteredPrebuilt.map((routine) => (
            <RoutineCard
              key={routine.id}
              routine={routine}
              onStart={onStartRoutine}
              onEdit={onEditRoutine}
              onDuplicate={onDuplicateRoutine}
              onRestoreOriginal={onRestorePrebuiltRoutine}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
