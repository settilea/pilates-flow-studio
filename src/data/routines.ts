import type { Routine } from '../types/workout';

export interface ExecutionKeyItem {
  title: string;
  detail: string;
}

export const PILATES_EXECUTION_KEYS: readonly ExecutionKeyItem[] = [
  {
    title: 'Respiración costal',
    detail:
      'Inhalá por la nariz preparando el movimiento y exhalá por la boca activando el abdomen profundo (ombligo suave hacia la columna) en el mayor esfuerzo.',
  },
  {
    title: 'Ritmo 3s / 3s',
    detail:
      'Lento, consciente y sin impacto articular: aproximadamente 3 segundos para ir y 3 segundos para volver.',
  },
  {
    title: 'Calentamiento (5 min)',
    detail:
      'Movilidad articular suave, respiración torácica y Cat-Cow (gato-vaca) en colchoneta antes de iniciar.',
  },
  {
    title: 'Vuelta a la calma (3-5 min)',
    detail:
      'Cerrá sentada en el mat con respiraciones profundas, estirando cuello, hombros, glúteos y zona lumbar.',
  },
];

const SEED_ISO = '2026-12-26T10:00:00.000Z';

export const PREBUILT_ROUTINES: readonly Routine[] = [
  {
    id: 'pilates-01-flow-clasico',
    name: 'Rutina 1: Pilates Flow Clásico',
    description:
      'Ideal para trabajar el cuerpo entero con transiciones suaves, simulando una clase en colchoneta.',
    formatSummary: '3 rondas · 10 a 12 repeticiones lentas por ejercicio · 45s descanso entre rondas',
    estimatedMinutes: 35,
    isPrebuilt: true,
    focusLabel: 'Full Body · Barra, Elásticos y Banda',
    workSec: 50,
    restSec: 15,
    roundRestSec: 45,
    rounds: 3,
    items: [
      { instanceId: 'r1-1', exerciseId: 'roll-up-asistido', repNote: '10 a 12 reps lentas · Barra sola' },
      { instanceId: 'r1-2', exerciseId: 'puente-gluteos-banda', repNote: '10 a 12 reps vértebra a vértebra · Banda en rodillas' },
      { instanceId: 'r1-3', exerciseId: 'sentadilla-barra-elasticos', repNote: '10 a 12 reps (3s/3s) · Barra + elásticos' },
      { instanceId: 'r1-4', exerciseId: 'remo-sentado-banda', repNote: '10 a 12 reps · Banda sola' },
      { instanceId: 'r1-5', exerciseId: 'spine-twist-barra', repNote: '6 por lado · Barra sola' },
      { instanceId: 'r1-6', exerciseId: 'cisne-barra', repNote: '10 reps fluidas · Barra sola' },
    ],
    createdAt: SEED_ISO,
    updatedAt: SEED_ISO,
  },
  {
    id: 'pilates-02-centro-poder',
    name: 'Rutina 2: Centro de Poder (Core y Suelo Pélvico)',
    description:
      'Enfocada en la estabilidad lumbopélvica, la faja abdominal profunda y el control postural.',
    formatSummary: '3 rondas · 40 seg de trabajo controlado / 20 seg de pausa',
    estimatedMinutes: 30,
    isPrebuilt: true,
    focusLabel: 'Powerhouse · Sin equipo, Barra y Banda',
    workSec: 40,
    restSec: 20,
    roundRestSec: 35,
    rounds: 3,
    items: [
      { instanceId: 'r2-1', exerciseId: 'hundred-modificado', repNote: '40s bombeo suave · Sin equipo' },
      { instanceId: 'r2-2', exerciseId: 'dead-bug', repNote: '40s alternando brazo/pierna · Sin equipo' },
      { instanceId: 'r2-3', exerciseId: 'press-pallof-banda', repNote: '20 seg por lado · Banda sola' },
      { instanceId: 'r2-4', exerciseId: 'plancha-abdominal', repNote: '40s isométrico (rodillas o completa)' },
      { instanceId: 'r2-5', exerciseId: 'inclinacion-lateral-barra', repNote: '40s fluidos · Barra sola' },
      { instanceId: 'r2-6', exerciseId: 'puente-isometrico-banda', repNote: '40s sostener respirando · Banda sola' },
    ],
    createdAt: SEED_ISO,
    updatedAt: SEED_ISO,
  },
  {
    id: 'pilates-03-gluteos-cadera',
    name: 'Rutina 3: Glúteos, Cadera y Piernas Estilizadas',
    description:
      'Trabajo profundo de glúteo medio y mayor sin impacto, excelente para fortalecer la cadera.',
    formatSummary: '3 rondas · 12 repeticiones por ejercicio (o por pierna)',
    estimatedMinutes: 35,
    isPrebuilt: true,
    focusLabel: 'Tren Inferior · Banda, Barra + Elásticos e Isometría',
    workSec: 50,
    restSec: 15,
    roundRestSec: 40,
    rounds: 3,
    items: [
      { instanceId: 'r3-1', exerciseId: 'clamshell-banda', repNote: '12 reps por lado · Banda sola' },
      { instanceId: 'r3-2', exerciseId: 'elevacion-lateral-pierna', repNote: '12 reps por pierna · Banda sola' },
      { instanceId: 'r3-3', exerciseId: 'floor-hip-thrust', repNote: '12 reps · Barra + elásticos' },
      { instanceId: 'r3-4', exerciseId: 'patada-gluteo-cuadrupedia', repNote: '12 reps por pierna · Barra + elásticos' },
      { instanceId: 'r3-5', exerciseId: 'sentadilla-sumo-elasticos', repNote: '12 reps · Barra + elásticos' },
      { instanceId: 'r3-6', exerciseId: 'wall-sit', workSec: 40, repNote: '30 a 40 seg isométrico · Pared' },
    ],
    createdAt: SEED_ISO,
    updatedAt: SEED_ISO,
  },
  {
    id: 'pilates-04-espalda-postura',
    name: 'Rutina 4: Espalda Sana, Hombros y Postura',
    description:
      'Pensada para aliviar tensiones cervicales y dorsales, abrir el pecho y tonificar brazos.',
    formatSummary: '3 rondas · 10 a 12 repeticiones muy conscientes',
    estimatedMinutes: 32,
    isPrebuilt: true,
    focusLabel: 'Postura y Espalda · Barra, Banda y Mat',
    workSec: 45,
    restSec: 15,
    roundRestSec: 40,
    rounds: 3,
    items: [
      { instanceId: 'r4-1', exerciseId: 'pasajes-hombro-barra', repNote: '10 a 12 reps suaves · Barra sola' },
      { instanceId: 'r4-2', exerciseId: 'band-pull-apart', repNote: '10 a 12 reps · Banda sola' },
      { instanceId: 'r4-3', exerciseId: 'remo-inclinado-elasticos', repNote: '10 a 12 reps · Barra + elásticos' },
      { instanceId: 'r4-4', exerciseId: 'face-pull-banda', repNote: '10 a 12 reps · Banda sola' },
      { instanceId: 'r4-5', exerciseId: 'vuelos-laterales-banda', repNote: '10 a 12 reps · Banda sola' },
      { instanceId: 'r4-6', exerciseId: 'superman-isometrico', workSec: 25, repNote: '20 a 25 seg elevando suave · Sin equipo' },
    ],
    createdAt: SEED_ISO,
    updatedAt: SEED_ISO,
  },
  {
    id: 'pilates-05-reformer-casa',
    name: 'Rutina 5: Pilates Reformer en Casa',
    description:
      'Simula los ejercicios clásicos de la camilla Reformer utilizando la tensión de los elásticos.',
    formatSummary: '3 rondas · 12 repeticiones lentas por lado o en conjunto',
    estimatedMinutes: 35,
    isPrebuilt: true,
    focusLabel: 'Estilo Reformer · Barra + Elásticos y Banda',
    workSec: 50,
    restSec: 15,
    roundRestSec: 40,
    rounds: 3,
    items: [
      { instanceId: 'r5-1', exerciseId: 'footwork-reformer', repNote: '12 reps empujando estriberas · Barra + elásticos' },
      { instanceId: 'r5-2', exerciseId: 'leg-circles-banda', repNote: '6 círculos por sentido/pierna · Banda en pie' },
      { instanceId: 'r5-3', exerciseId: 'chest-press-suelo', repNote: '12 reps en suelo · Barra + elásticos' },
      { instanceId: 'r5-4', exerciseId: 'curl-biceps-sentada', repNote: '12 reps sentada · Barra + elásticos' },
      { instanceId: 'r5-5', exerciseId: 'remo-sentado-banda', repNote: '12 reps · Banda sola' },
      { instanceId: 'r5-6', exerciseId: 'extension-triceps-cabeza', repNote: '12 reps sobre cabeza · Barra + elásticos' },
    ],
    createdAt: SEED_ISO,
    updatedAt: SEED_ISO,
  },
  {
    id: 'pilates-06-fuerza-isometria',
    name: 'Rutina 6: Fuerza Suave e Isometría',
    description:
      'Sostener la postura para tonificar sin generar fatiga brusca ni saltos.',
    formatSummary: '3 rondas · 30 a 40 seg manteniendo la posición (isometría) + 20 seg de descanso',
    estimatedMinutes: 30,
    isPrebuilt: true,
    focusLabel: 'Isometría Consciente · Barra, Banda y Mat',
    workSec: 40,
    restSec: 20,
    roundRestSec: 35,
    rounds: 3,
    items: [
      { instanceId: 'r6-1', exerciseId: 'zancada-sostenida-barra', repNote: '20 seg por pierna · Barra sola' },
      { instanceId: 'r6-2', exerciseId: 'plancha-lateral', repNote: '20 seg por lado · Isométrico' },
      { instanceId: 'r6-3', exerciseId: 'puente-isometrico-banda', repNote: '40s presión hacia afuera · Banda sola' },
      { instanceId: 'r6-4', exerciseId: 'cisne-barra', repNote: '35-40s extensión sostenida · Barra sola' },
      { instanceId: 'r6-5', exerciseId: 'guerrero-iii-barra', repNote: '20 seg por pie · Barra guía' },
      { instanceId: 'r6-6', exerciseId: 'plancha-inversa-mesa', repNote: '35-40s Mesa isométrica · Sin equipo' },
    ],
    createdAt: SEED_ISO,
    updatedAt: SEED_ISO,
  },
  {
    id: 'pilates-07-movilidad-elongacion',
    name: 'Rutina 7: Movilidad, Elongación y Tono',
    description:
      'Una sesión ideal para días de menor energía, recuperación o rigidez muscular.',
    formatSummary: '2 rondas largas y fluidas (sin apuro, priorizando el rango de movimiento)',
    estimatedMinutes: 35,
    isPrebuilt: true,
    focusLabel: 'Recuperación y Movilidad · Barra, Banda y Mat',
    workSec: 55,
    restSec: 15,
    roundRestSec: 40,
    rounds: 2,
    items: [
      { instanceId: 'r7-1', exerciseId: 'estiramiento-isquiotibiales', workSec: 60, repNote: '30 seg por pierna · Banda o barra' },
      { instanceId: 'r7-2', exerciseId: 'spine-twist-barra', repNote: '8 por lado · Barra sola' },
      { instanceId: 'r7-3', exerciseId: 'inclinacion-lateral-barra', repNote: '8 por lado · Barra sola' },
      { instanceId: 'r7-4', exerciseId: 'roll-up-asistido', repNote: '8 reps lentas · Barra sola' },
      { instanceId: 'r7-5', exerciseId: 'caminata-lateral-banda', repNote: '12 pasos por lado · Banda sola' },
      { instanceId: 'r7-6', exerciseId: 'band-pull-apart', repNote: '12 reps · Banda sola' },
      { instanceId: 'r7-7', exerciseId: 'childs-pose', workSec: 45, repNote: '45 seg brazos lejos · Sin equipo' },
    ],
    createdAt: SEED_ISO,
    updatedAt: SEED_ISO,
  },
  {
    id: 'pilates-08-brazos-core',
    name: 'Rutina 8: Brazos, Core y Estabilidad',
    description:
      'Combina el trabajo de tren superior con el desafío constante del equilibrio.',
    formatSummary: '3 rondas · 12 repeticiones por ejercicio',
    estimatedMinutes: 30,
    isPrebuilt: true,
    focusLabel: 'Tren Superior + Core · Barra + Elásticos, Banda y Mat',
    workSec: 45,
    restSec: 15,
    roundRestSec: 35,
    rounds: 3,
    items: [
      { instanceId: 'r8-1', exerciseId: 'press-militar-elasticos', repNote: '12 reps · Barra + elásticos' },
      { instanceId: 'r8-2', exerciseId: 'patada-triceps-banda', repNote: '12 reps · Banda sola' },
      { instanceId: 'r8-3', exerciseId: 'flexiones-rodillas', repNote: '12 reps apoyando rodillas · Sin equipo' },
      { instanceId: 'r8-4', exerciseId: 'lenador-giros-elasticos', repNote: '12 reps (6/lado) · Barra + elásticos' },
      { instanceId: 'r8-5', exerciseId: 'plancha-toque-hombros', repNote: '12 toques cadera quieta · Sin equipo' },
      { instanceId: 'r8-6', exerciseId: 'curl-biceps-pie', repNote: '12 reps · Barra + elásticos' },
    ],
    createdAt: SEED_ISO,
    updatedAt: SEED_ISO,
  },
  {
    id: 'pilates-09-total-colchoneta',
    name: 'Rutina 9: Pilates Total en Colchoneta',
    description:
      'Toda la rutina transcurre en el suelo (acostada, sentada o en cuatro apoyos), ideal para cuidar las rodillas.',
    formatSummary: '3 rondas · 10 a 12 repeticiones por ejercicio',
    estimatedMinutes: 32,
    isPrebuilt: true,
    focusLabel: '100% Suelo (Cuidado articular) · Banda, Barra y Mat',
    workSec: 45,
    restSec: 15,
    roundRestSec: 40,
    rounds: 3,
    items: [
      { instanceId: 'r9-1', exerciseId: 'puente-abduccion-banda', repNote: '10 a 12 reps · Banda sola' },
      { instanceId: 'r9-2', exerciseId: 'clamshell-banda', repNote: '10 a 12 reps por lado · Banda sola' },
      { instanceId: 'r9-3', exerciseId: 'curl-femoral-prono', repNote: '10 a 12 reps boca abajo · Banda sola' },
      { instanceId: 'r9-4', exerciseId: 'remo-sentado-banda', repNote: '10 a 12 reps · Banda sola' },
      { instanceId: 'r9-5', exerciseId: 'teaser-asistido-barra', repNote: '8 a 10 reps · Barra sola' },
      { instanceId: 'r9-6', exerciseId: 'cisne-barra', repNote: '10 reps · Barra sola' },
      { instanceId: 'r9-7', exerciseId: 'bird-dog', repNote: '10 a 12 reps alternadas · Sin equipo' },
    ],
    createdAt: SEED_ISO,
    updatedAt: SEED_ISO,
  },
  {
    id: 'pilates-10-desafio-control',
    name: 'Rutina 10: Desafío de Control y Resistencia Fluida',
    description:
      'Un recorrido completo por todo el cuerpo de principio a fin, al estilo de una clase integral de estudio.',
    formatSummary: '2 rondas completas de los 10 ejercicios · 45 seg de ejecución / 15 seg de transición',
    estimatedMinutes: 40,
    isPrebuilt: true,
    focusLabel: 'Clase Integral de Estudio · Todos los equipos',
    workSec: 45,
    restSec: 15,
    roundRestSec: 45,
    rounds: 2,
    items: [
      { instanceId: 'r10-1', exerciseId: 'sentadilla-barra-elasticos', repNote: '45s controlados · Barra + elásticos' },
      { instanceId: 'r10-2', exerciseId: 'peso-muerto-rumano', repNote: '45s bisagra de cadera · Barra + elásticos' },
      { instanceId: 'r10-3', exerciseId: 'inclinacion-lateral-barra', repNote: '45s fluidos · Barra sola' },
      { instanceId: 'r10-4', exerciseId: 'press-pecho-pie', repNote: '45s de pie o suelo · Barra + elásticos' },
      { instanceId: 'r10-5', exerciseId: 'remo-inclinado-elasticos', repNote: '45s espalda neutra · Barra + elásticos' },
      { instanceId: 'r10-6', exerciseId: 'patada-gluteo-cuadrupedia', repNote: '45s (mitad por pierna) · Barra + elásticos' },
      { instanceId: 'r10-7', exerciseId: 'caminata-lateral-banda', repNote: '45s pasos cortos · Banda sola' },
      { instanceId: 'r10-8', exerciseId: 'press-pallof-banda', repNote: '45s antirrotación · Banda sola' },
      { instanceId: 'r10-9', exerciseId: 'plancha-abdominal', repNote: '45s isométrico · Sin equipo' },
      { instanceId: 'r10-10', exerciseId: 'roll-up-asistido', repNote: '45s lento y articulado · Barra sola' },
    ],
    createdAt: SEED_ISO,
    updatedAt: SEED_ISO,
  },
];

export const PREBUILT_ROUTINE_MAP: ReadonlyMap<string, Routine> = new Map(
  PREBUILT_ROUTINES.map((routine) => [routine.id, routine])
);
