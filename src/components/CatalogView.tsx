import { useMemo, useState } from 'react';
import { FOCUS_AREAS } from '../data/categories';
import { EXERCISE_MAP, EXERCISES } from '../data/exercises';
import type { EquipmentType, FocusArea } from '../types/workout';
import { EquipmentFilterBar } from './EquipmentFilterBar';
import { ExerciseCard } from './ExerciseCard';

export interface CatalogViewProps {
  onAddToBuilder: (exerciseId: string) => void;
  onGoToBuilder: () => void;
  draftCount: number;
}

export function CatalogView({
  onAddToBuilder,
  onGoToBuilder,
  draftCount,
}: CatalogViewProps) {
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentType | 'all'>('all');
  const [selectedFocus, setSelectedFocus] = useState<FocusArea | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastAddedName, setLastAddedName] = useState<string | null>(null);

  const filteredExercises = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return EXERCISES.filter((exercise) => {
      if (selectedEquipment !== 'all' && exercise.equipment !== selectedEquipment) {
        return false;
      }
      if (selectedFocus !== 'all' && exercise.focus !== selectedFocus) {
        return false;
      }
      if (!query) {
        return true;
      }
      const inName = exercise.name.toLowerCase().includes(query);
      const inMuscles = exercise.muscleGroups.some((muscle) =>
        muscle.toLowerCase().includes(query)
      );
      const inTip = exercise.pilatesTip.toLowerCase().includes(query);
      return inName || inMuscles || inTip;
    });
  }, [selectedEquipment, selectedFocus, searchQuery]);

  const handleAdd = (exerciseId: string) => {
    onAddToBuilder(exerciseId);
    const exercise = EXERCISE_MAP.get(exerciseId);
    setLastAddedName(exercise ? exercise.name : 'Ejercicio');
  };

  return (
    <div className="main-content" data-testid="catalog-view">
      <div className="section-header">
        <h2 className="section-title">Biblioteca de Pilates</h2>
        <span className="section-meta tabular-nums">
          {filteredExercises.length} de {EXERCISES.length}
        </span>
      </div>

      {lastAddedName ? (
        <div className="toast-banner" role="status" data-testid="catalog-added-toast">
          <span>Añadido: {lastAddedName} ({draftCount})</span>
          <button
            type="button"
            className="btn btn-rest btn-sm"
            onClick={onGoToBuilder}
          >
            Ir a Armar
          </button>
        </div>
      ) : null}

      <EquipmentFilterBar
        selectedEquipment={selectedEquipment}
        onSelectEquipment={setSelectedEquipment}
        ariaLabel="Filtrar biblioteca por equipamiento"
      />

      <div className="focus-filter-row" role="group" aria-label="Filtrar por zona corporal">
        <button
          type="button"
          className={`focus-pill${selectedFocus === 'all' ? ' is-active' : ''}`}
          aria-pressed={selectedFocus === 'all'}
          onClick={() => setSelectedFocus('all')}
        >
          Todo el cuerpo
        </button>
        {FOCUS_AREAS.map((area) => {
          const active = selectedFocus === area.id;
          return (
            <button
              key={area.id}
              type="button"
              className={`focus-pill${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => setSelectedFocus(area.id)}
            >
              {area.shortLabel}
            </button>
          );
        })}
      </div>

      <div className="field-group">
        <label htmlFor="catalog-search-input" className="field-label">
          Buscar postura, ejercicio o músculo
        </label>
        <input
          id="catalog-search-input"
          type="search"
          className="text-input"
          placeholder="Ej. roll up, puente, reformer, glúteo, columna..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
        />
      </div>

      {filteredExercises.length > 0 ? (
        <div className="card-list">
          {filteredExercises.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              onAddToBuilder={handleAdd}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>No encontramos ejercicios con esos filtros.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSelectedEquipment('all');
              setSelectedFocus('all');
              setSearchQuery('');
            }}
          >
            Limpiar filtros
          </button>
        </div>
      )}
    </div>
  );
}
