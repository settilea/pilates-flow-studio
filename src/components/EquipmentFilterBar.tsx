import { EQUIPMENT_CATEGORIES } from '../data/categories';
import type { EquipmentType } from '../types/workout';

export interface EquipmentFilterBarProps {
  selectedEquipment: EquipmentType | 'all';
  onSelectEquipment: (equipment: EquipmentType | 'all') => void;
  ariaLabel?: string;
}

export function EquipmentFilterBar({
  selectedEquipment,
  onSelectEquipment,
  ariaLabel = 'Filtrar por equipamiento',
}: EquipmentFilterBarProps) {
  return (
    <div className="category-filter-bar" role="group" aria-label={ariaLabel}>
      <button
        type="button"
        className={`category-chip${selectedEquipment === 'all' ? ' is-active' : ''}`}
        aria-pressed={selectedEquipment === 'all'}
        data-testid="filter-eq-all"
        onClick={() => onSelectEquipment('all')}
      >
        Todos
      </button>
      {EQUIPMENT_CATEGORIES.map((eq) => {
        const active = selectedEquipment === eq.id;
        return (
          <button
            key={eq.id}
            type="button"
            className={`category-chip${active ? ' is-active' : ''}`}
            aria-pressed={active}
            data-testid={`filter-eq-${eq.id}`}
            onClick={() => onSelectEquipment(eq.id)}
          >
            <span
              className="category-dot"
              style={{ color: `var(${eq.colorToken})` }}
              aria-hidden="true"
            />
            <span>{eq.label}</span>
          </button>
        );
      })}
    </div>
  );
}
