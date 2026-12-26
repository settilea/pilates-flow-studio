import type { EquipmentMeta, EquipmentType, FocusArea, FocusMeta } from '../types/workout';

export const EQUIPMENT_CATEGORIES: readonly EquipmentMeta[] = [
  {
    id: 'sin-equipo',
    label: 'Sin equipo',
    shortLabel: 'Sin equipo',
    colorToken: '--eq-mat',
    description: 'Colchoneta, peso corporal y control isométrico del Powerhouse',
  },
  {
    id: 'barra',
    label: 'Barra',
    shortLabel: 'Barra',
    colorToken: '--eq-barra',
    description: 'Barra de Pilates sin tensión para alineación, movilidad y guía axial',
  },
  {
    id: 'barra-elasticos',
    label: 'Barra + Elásticos',
    shortLabel: 'Barra + Elást.',
    colorToken: '--eq-barra-elasticos',
    description: 'Barra con tensores y estriberas estilo Reformer en casa',
  },
  {
    id: 'bandas',
    label: 'Bandas elásticas',
    shortLabel: 'Bandas',
    colorToken: '--eq-bandas',
    description: 'Banda larga o circular (mini-band) para resistencia progresiva',
  },
];

export const FOCUS_AREAS: readonly FocusMeta[] = [
  {
    id: 'core-powerhouse',
    label: 'Core y Powerhouse',
    shortLabel: 'Powerhouse',
    colorToken: '--focus-core',
  },
  {
    id: 'gluteos-piernas',
    label: 'Glúteos y Piernas',
    shortLabel: 'Glúteos/Piernas',
    colorToken: '--focus-glutes',
  },
  {
    id: 'espalda-postura',
    label: 'Espalda y Postura',
    shortLabel: 'Espalda',
    colorToken: '--focus-back',
  },
  {
    id: 'brazos-hombros',
    label: 'Brazos y Hombros',
    shortLabel: 'Tren Superior',
    colorToken: '--focus-arms',
  },
  {
    id: 'movilidad-flow',
    label: 'Movilidad y Flow',
    shortLabel: 'Movilidad',
    colorToken: '--focus-flow',
  },
];

const EQUIPMENT_MAP = new Map<EquipmentType, EquipmentMeta>(
  EQUIPMENT_CATEGORIES.map((item) => [item.id, item])
);

const FOCUS_MAP = new Map<FocusArea, FocusMeta>(
  FOCUS_AREAS.map((item) => [item.id, item])
);

export function getEquipmentMeta(id: EquipmentType): EquipmentMeta {
  return EQUIPMENT_MAP.get(id) ?? EQUIPMENT_CATEGORIES[0];
}

export function getFocusMeta(id: FocusArea): FocusMeta {
  return FOCUS_MAP.get(id) ?? FOCUS_AREAS[0];
}
