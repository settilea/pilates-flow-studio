import type { ExerciseMotionSpec, GuideTargetLandmark, Point2D, RigLandmarks } from './motionTypes';
import { computeLandmarks } from './motionTypes';

export interface MotionGuideLayerProps {
  spec: ExerciseMotionSpec;
}

function pickBestGuideLandmark(
  startLm: RigLandmarks,
  peakLm: RigLandmarks,
  explicit?: GuideTargetLandmark
): { from: Point2D; to: Point2D } {
  if (explicit) {
    return { from: startLm[explicit], to: peakLm[explicit] };
  }

  const candidates: readonly GuideTargetLandmark[] = [
    'handFront',
    'ankleFront',
    'kneeFront',
    'shoulder',
    'hip',
  ];

  let best: { from: Point2D; to: Point2D } = { from: startLm.hip, to: peakLm.hip };
  let bestDist = 0;

  for (const key of candidates) {
    const a = startLm[key];
    const b = peakLm[key];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d > bestDist) {
      bestDist = d;
      best = { from: a, to: b };
    }
  }

  return best;
}

/**
 * Dibuja una flecha curva punteada de trayectoria entre la posición inicial y el pico del movimiento
 * (o un halo concéntrico de estabilidad isométrica si la postura es estática).
 */
export function MotionGuideLayer({ spec }: MotionGuideLayerProps) {
  const startLm = computeLandmarks(spec.start);
  const peakLm = computeLandmarks(spec.peak);
  const { from, to } = pickBestGuideLandmark(startLm, peakLm, spec.guideLandmark);

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 10) {
    // Ejercicio isométrico: indicador circular de foco / sostén sobre el Powerhouse
    const c = peakLm.core;
    return (
      <g className="motion-guide-group" data-prop="motion-guide-isometric">
        <circle cx={c.x} cy={c.y} r={16} className="motion-guide-iso-ring" />
        <circle cx={c.x} cy={c.y} r={22} className="motion-guide-iso-ring-outer" />
      </g>
    );
  }

  // Desplazamos levemente el arco hacia afuera del cuerpo para que no quede tapado por las extremidades
  const nx = -dy / dist;
  const ny = dx / dist;
  const bendSign = ny > 0 ? -1 : 1;
  const offset = 12 * bendSign;

  const p1 = { x: from.x + nx * offset * 0.55, y: from.y + ny * offset * 0.55 };
  const p2 = { x: to.x + nx * offset * 0.55, y: to.y + ny * offset * 0.55 };
  const ctrl = {
    x: (p1.x + p2.x) / 2 + nx * offset * 0.75,
    y: (p1.y + p2.y) / 2 + ny * offset * 0.75,
  };

  // Punta de flecha en p2 siguiendo la tangente final (ctrl -> p2)
  const tx = p2.x - ctrl.x;
  const ty = p2.y - ctrl.y;
  const tLen = Math.max(1, Math.hypot(tx, ty));
  const ux = tx / tLen;
  const uy = ty / tLen;
  const headSize = 5.5;
  const wingLeft = {
    x: p2.x - ux * headSize - uy * headSize * 0.65,
    y: p2.y - uy * headSize + ux * headSize * 0.65,
  };
  const wingRight = {
    x: p2.x - ux * headSize + uy * headSize * 0.65,
    y: p2.y - uy * headSize - ux * headSize * 0.65,
  };

  const arcD = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${ctrl.x.toFixed(1)} ${ctrl.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  const arrowHeadD = `M ${wingLeft.x.toFixed(1)} ${wingLeft.y.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} L ${wingRight.x.toFixed(1)} ${wingRight.y.toFixed(1)}`;

  return (
    <g className="motion-guide-group" data-prop="motion-guide-arrow">
      <circle cx={p1.x} cy={p1.y} r={2.2} className="motion-guide-origin-dot" />
      <path d={arcD} className="motion-guide-arc" />
      <path d={arrowHeadD} className="motion-guide-arrowhead" />
    </g>
  );
}
