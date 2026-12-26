import { useMotionValueEvent } from 'framer-motion';
import type { MotionValue } from 'framer-motion';
import { useRef } from 'react';
import type {
  BandPlacementKind,
  ElasticAnchorKind,
  JointPose,
  Point2D,
  PropConfig,
} from './motionTypes';
import { computeLandmarks, degToRad, MAT_TOP_Y } from './motionTypes';

export interface StudioMatLayerProps {
  showWall?: boolean;
}

export function StudioMatLayer({ showWall = false }: StudioMatLayerProps) {
  return (
    <g className="motion-mat-group" data-prop="studio-mat">
      <ellipse cx={120} cy={MAT_TOP_Y + 7} rx={102} ry={5} className="motion-mat-shadow" />
      <rect
        x={18}
        y={MAT_TOP_Y}
        width={204}
        height={6.5}
        rx={3.2}
        className="motion-mat-surface"
      />
      <line
        x1={28}
        y1={MAT_TOP_Y + 3.2}
        x2={212}
        y2={MAT_TOP_Y + 3.2}
        className="motion-mat-stitch"
      />
      {showWall ? (
        <g data-prop="studio-wall">
          <rect x={54} y={24} width={7} height={MAT_TOP_Y - 24} rx={2} className="motion-wall-block" />
          <line x1={61} y1={24} x2={61} y2={MAT_TOP_Y} className="motion-wall-line" />
        </g>
      ) : null}
    </g>
  );
}

function computeBarEndpoints(
  pose: JointPose,
  gripTarget: 'hands' | 'hips'
): { p1: Point2D; p2: Point2D } {
  const lm = computeLandmarks(pose);

  if (gripTarget === 'hips') {
    return {
      p1: { x: lm.hip.x - 15, y: lm.hip.y - 8 },
      p2: { x: lm.hip.x + 15, y: lm.hip.y + 4 },
    };
  }

  const dx = lm.handFront.x - lm.handBack.x;
  const dy = lm.handFront.y - lm.handBack.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 12) {
    // Vista de perfil con ambas manos alineadas: escorzo 3/4 compacto centrado en las manos
    const cx = (lm.handBack.x + lm.handFront.x) / 2;
    const cy = (lm.handBack.y + lm.handFront.y) / 2;
    return {
      p1: { x: cx - 10, y: cy - 5 },
      p2: { x: cx + 10, y: cy + 5 },
    };
  }

  const ux = dx / dist;
  const uy = dy / dist;
  const overhang = 11;
  return {
    p1: { x: lm.handBack.x - ux * overhang, y: lm.handBack.y - uy * overhang },
    p2: { x: lm.handFront.x + ux * overhang, y: lm.handFront.y + uy * overhang },
  };
}

function resolveElasticAnchors(
  pose: JointPose,
  anchor: ElasticAnchorKind
): { a1: Point2D; a2: Point2D } {
  const lm = computeLandmarks(pose);
  switch (anchor) {
    case 'feet-both':
      return {
        a1: { x: (lm.ankleBack.x + lm.toeBack.x) / 2, y: (lm.ankleBack.y + lm.toeBack.y) / 2 },
        a2: { x: (lm.ankleFront.x + lm.toeFront.x) / 2, y: (lm.ankleFront.y + lm.toeFront.y) / 2 },
      };
    case 'foot-front-only': {
      const footMid = {
        x: (lm.ankleFront.x + lm.toeFront.x) / 2,
        y: (lm.ankleFront.y + lm.toeFront.y) / 2,
      };
      return { a1: footMid, a2: footMid };
    }
    case 'floor-under-back':
      return {
        a1: { x: lm.shoulder.x - 5, y: MAT_TOP_Y - 1 },
        a2: { x: lm.shoulder.x + 9, y: MAT_TOP_Y - 1 },
      };
    case 'floor-front':
      return {
        a1: { x: 194, y: MAT_TOP_Y - 1 },
        a2: { x: 202, y: MAT_TOP_Y - 1 },
      };
    case 'floor-behind':
      return {
        a1: { x: 44, y: MAT_TOP_Y - 1 },
        a2: { x: 52, y: MAT_TOP_Y - 1 },
      };
  }
}

interface PilatesBarPropProps {
  poseMotion: MotionValue<JointPose>;
  initialPose: JointPose;
  gripTarget?: 'hands' | 'hips';
  withElastics?: ElasticAnchorKind;
}

function computeBarDrawData(
  p: JointPose,
  gripTarget: 'hands' | 'hips',
  withElastics?: ElasticAnchorKind
) {
  const { p1, p2 } = computeBarEndpoints(p, gripTarget);
  const g1 = { x: p1.x + (p2.x - p1.x) * 0.18, y: p1.y + (p2.y - p1.y) * 0.18 };
  const g2 = { x: p1.x + (p2.x - p1.x) * 0.82, y: p1.y + (p2.y - p1.y) * 0.82 };

  if (!withElastics) {
    return { p1, p2, g1, g2, cable1D: '', cable2D: '', a1: p1, a2: p2 };
  }

  const { a1, a2 } = resolveElasticAnchors(p, withElastics);
  const m1 = { x: (p1.x + a1.x) / 2, y: (p1.y + a1.y) / 2 + 3 };
  const m2 = { x: (p2.x + a2.x) / 2, y: (p2.y + a2.y) / 2 + 3 };

  return {
    p1,
    p2,
    g1,
    g2,
    a1,
    a2,
    cable1D: `M ${a1.x.toFixed(1)} ${a1.y.toFixed(1)} Q ${m1.x.toFixed(1)} ${m1.y.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`,
    cable2D: `M ${a2.x.toFixed(1)} ${a2.y.toFixed(1)} Q ${m2.x.toFixed(1)} ${m2.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
  };
}

export function PilatesBarProp({
  poseMotion,
  initialPose,
  gripTarget = 'hands',
  withElastics,
}: PilatesBarPropProps) {
  const coreLineRef = useRef<SVGLineElement>(null);
  const foamLineRef = useRef<SVGLineElement>(null);
  const cap1Ref = useRef<SVGCircleElement>(null);
  const cap2Ref = useRef<SVGCircleElement>(null);
  const cable1Ref = useRef<SVGPathElement>(null);
  const cable2Ref = useRef<SVGPathElement>(null);
  const strap1Ref = useRef<SVGCircleElement>(null);
  const strap2Ref = useRef<SVGCircleElement>(null);

  useMotionValueEvent(poseMotion, 'change', (p) => {
    const d = computeBarDrawData(p, gripTarget, withElastics);
    coreLineRef.current?.setAttribute('x1', d.p1.x.toFixed(1));
    coreLineRef.current?.setAttribute('y1', d.p1.y.toFixed(1));
    coreLineRef.current?.setAttribute('x2', d.p2.x.toFixed(1));
    coreLineRef.current?.setAttribute('y2', d.p2.y.toFixed(1));

    foamLineRef.current?.setAttribute('x1', d.g1.x.toFixed(1));
    foamLineRef.current?.setAttribute('y1', d.g1.y.toFixed(1));
    foamLineRef.current?.setAttribute('x2', d.g2.x.toFixed(1));
    foamLineRef.current?.setAttribute('y2', d.g2.y.toFixed(1));

    cap1Ref.current?.setAttribute('cx', d.p1.x.toFixed(1));
    cap1Ref.current?.setAttribute('cy', d.p1.y.toFixed(1));
    cap2Ref.current?.setAttribute('cx', d.p2.x.toFixed(1));
    cap2Ref.current?.setAttribute('cy', d.p2.y.toFixed(1));

    if (withElastics) {
      cable1Ref.current?.setAttribute('d', d.cable1D);
      cable2Ref.current?.setAttribute('d', d.cable2D);
      strap1Ref.current?.setAttribute('cx', d.a1.x.toFixed(1));
      strap1Ref.current?.setAttribute('cy', d.a1.y.toFixed(1));
      strap2Ref.current?.setAttribute('cx', d.a2.x.toFixed(1));
      strap2Ref.current?.setAttribute('cy', d.a2.y.toFixed(1));
    }
  });

  const init = computeBarDrawData(initialPose, gripTarget, withElastics);

  return (
    <g
      className="motion-prop-group"
      data-prop={withElastics ? 'pilates-bar-elastics' : 'pilates-bar'}
    >
      {withElastics ? (
        <g data-prop="elastic-cables">
          <path ref={cable1Ref} d={init.cable1D} className="motion-elastic-cable is-back" />
          <path ref={cable2Ref} d={init.cable2D} className="motion-elastic-cable is-front" />
          <circle
            ref={strap1Ref}
            cx={init.a1.x}
            cy={init.a1.y}
            r={4.2}
            className="motion-elastic-strap"
          />
          <circle
            ref={strap2Ref}
            cx={init.a2.x}
            cy={init.a2.y}
            r={4.4}
            className="motion-elastic-strap"
          />
        </g>
      ) : null}

      <line
        ref={coreLineRef}
        x1={init.p1.x}
        y1={init.p1.y}
        x2={init.p2.x}
        y2={init.p2.y}
        className="motion-pilates-bar-core"
      />
      <line
        ref={foamLineRef}
        x1={init.g1.x}
        y1={init.g1.y}
        x2={init.g2.x}
        y2={init.g2.y}
        className="motion-pilates-bar-foam"
      />
      <circle ref={cap1Ref} cx={init.p1.x} cy={init.p1.y} r={3.1} className="motion-pilates-bar-cap" />
      <circle ref={cap2Ref} cx={init.p2.x} cy={init.p2.y} r={3.1} className="motion-pilates-bar-cap" />
    </g>
  );
}

/**
 * Construye una mini-banda ancha realista envuelta perpendicularmente alrededor de ambos muslos o tobillos.
 */
function buildMiniBandPath(
  p1: Point2D,
  limbAngle1Deg: number,
  p2: Point2D,
  limbAngle2Deg: number,
  halfWidth: number
): string {
  const n1 = degToRad(limbAngle1Deg + 90);
  const n2 = degToRad(limbAngle2Deg + 90);
  const a1 = { x: p1.x + Math.cos(n1) * halfWidth, y: p1.y + Math.sin(n1) * halfWidth };
  const b1 = { x: p1.x - Math.cos(n1) * halfWidth, y: p1.y - Math.sin(n1) * halfWidth };
  const a2 = { x: p2.x + Math.cos(n2) * halfWidth, y: p2.y + Math.sin(n2) * halfWidth };
  const b2 = { x: p2.x - Math.cos(n2) * halfWidth, y: p2.y - Math.sin(n2) * halfWidth };

  // Dos fajas sobre cada pierna + tramo tensado que une ambas piernas
  return [
    `M ${a1.x.toFixed(1)} ${a1.y.toFixed(1)} L ${b1.x.toFixed(1)} ${b1.y.toFixed(1)}`,
    `M ${a2.x.toFixed(1)} ${a2.y.toFixed(1)} L ${b2.x.toFixed(1)} ${b2.y.toFixed(1)}`,
    `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
  ].join(' ');
}

function computeBandPath(p: JointPose, placement: BandPlacementKind): string {
  const lm = computeLandmarks(p);
  switch (placement) {
    case 'mini-knees': {
      const k1 = {
        x: lm.hip.x + (lm.kneeBack.x - lm.hip.x) * 0.8,
        y: lm.hip.y + (lm.kneeBack.y - lm.hip.y) * 0.8,
      };
      const k2 = {
        x: lm.hip.x + (lm.kneeFront.x - lm.hip.x) * 0.8,
        y: lm.hip.y + (lm.kneeFront.y - lm.hip.y) * 0.8,
      };
      return buildMiniBandPath(k1, p.thighBack, k2, p.thighFront, 6.2);
    }
    case 'mini-ankles': {
      const a1 = {
        x: lm.kneeBack.x + (lm.ankleBack.x - lm.kneeBack.x) * 0.84,
        y: lm.kneeBack.y + (lm.ankleBack.y - lm.kneeBack.y) * 0.84,
      };
      const a2 = {
        x: lm.kneeFront.x + (lm.ankleFront.x - lm.kneeFront.x) * 0.84,
        y: lm.kneeFront.y + (lm.ankleFront.y - lm.kneeFront.y) * 0.84,
      };
      return buildMiniBandPath(a1, p.shinBack, a2, p.shinFront, 4.4);
    }
    case 'long-feet-to-hands': {
      const f1 = { x: (lm.ankleBack.x + lm.toeBack.x) / 2, y: (lm.ankleBack.y + lm.toeBack.y) / 2 };
      const f2 = { x: (lm.ankleFront.x + lm.toeFront.x) / 2, y: (lm.ankleFront.y + lm.toeFront.y) / 2 };
      return `M ${lm.handBack.x.toFixed(1)} ${lm.handBack.y.toFixed(1)} L ${f1.x.toFixed(1)} ${f1.y.toFixed(1)} M ${lm.handFront.x.toFixed(1)} ${lm.handFront.y.toFixed(1)} L ${f2.x.toFixed(1)} ${f2.y.toFixed(1)}`;
    }
    case 'long-single-foot-to-hands': {
      const f2 = { x: (lm.ankleFront.x + lm.toeFront.x) / 2, y: (lm.ankleFront.y + lm.toeFront.y) / 2 };
      return `M ${lm.handBack.x.toFixed(1)} ${lm.handBack.y.toFixed(1)} L ${f2.x.toFixed(1)} ${f2.y.toFixed(1)} L ${lm.handFront.x.toFixed(1)} ${lm.handFront.y.toFixed(1)}`;
    }
    case 'long-hands-apart':
      return `M ${lm.handBack.x.toFixed(1)} ${lm.handBack.y.toFixed(1)} L ${lm.handFront.x.toFixed(1)} ${lm.handFront.y.toFixed(1)}`;
    case 'long-high-front-to-hands':
      return `M ${lm.handBack.x.toFixed(1)} ${lm.handBack.y.toFixed(1)} L 202 54 L ${lm.handFront.x.toFixed(1)} ${lm.handFront.y.toFixed(1)}`;
    case 'long-side-anchor-to-hands':
      return `M ${lm.handBack.x.toFixed(1)} ${lm.handBack.y.toFixed(1)} L 36 82 L ${lm.handFront.x.toFixed(1)} ${lm.handFront.y.toFixed(1)}`;
    case 'long-floor-under-feet-to-hands':
      return `M ${lm.handBack.x.toFixed(1)} ${lm.handBack.y.toFixed(1)} L ${lm.ankleBack.x.toFixed(1)} ${(MAT_TOP_Y - 1).toFixed(1)} L ${lm.ankleFront.x.toFixed(1)} ${(MAT_TOP_Y - 1).toFixed(1)} L ${lm.handFront.x.toFixed(1)} ${lm.handFront.y.toFixed(1)}`;
  }
}

interface ResistanceBandPropProps {
  poseMotion: MotionValue<JointPose>;
  initialPose: JointPose;
  placement: BandPlacementKind;
}

export function ResistanceBandProp({
  poseMotion,
  initialPose,
  placement,
}: ResistanceBandPropProps) {
  const pathRef = useRef<SVGPathElement>(null);

  useMotionValueEvent(poseMotion, 'change', (p) => {
    pathRef.current?.setAttribute('d', computeBandPath(p, placement));
  });

  const isMiniBand = placement === 'mini-knees' || placement === 'mini-ankles';
  const showAnchorPin =
    placement === 'long-high-front-to-hands' || placement === 'long-side-anchor-to-hands';
  const anchorX = placement === 'long-high-front-to-hands' ? 202 : 36;
  const anchorY = placement === 'long-high-front-to-hands' ? 54 : 82;

  return (
    <g
      className="motion-prop-group"
      data-prop="resistance-band"
      data-band-placement={placement}
    >
      {showAnchorPin ? (
        <circle cx={anchorX} cy={anchorY} r={4.6} className="motion-band-anchor" />
      ) : null}
      <path
        ref={pathRef}
        d={computeBandPath(initialPose, placement)}
        className={`motion-resistance-band${isMiniBand ? ' is-miniband' : ''}`}
      />
    </g>
  );
}

export interface EquipmentForegroundProps {
  poseMotion: MotionValue<JointPose>;
  initialPose: JointPose;
  prop: PropConfig;
}

export function EquipmentForegroundLayer({
  poseMotion,
  initialPose,
  prop,
}: EquipmentForegroundProps) {
  switch (prop.kind) {
    case 'none':
      return null;
    case 'bar':
      return (
        <PilatesBarProp
          poseMotion={poseMotion}
          initialPose={initialPose}
          gripTarget={prop.gripTarget}
        />
      );
    case 'bar-elastics':
      return (
        <PilatesBarProp
          poseMotion={poseMotion}
          initialPose={initialPose}
          gripTarget={prop.gripTarget}
          withElastics={prop.anchor}
        />
      );
    case 'band':
      return (
        <ResistanceBandProp
          poseMotion={poseMotion}
          initialPose={initialPose}
          placement={prop.placement}
        />
      );
  }
}
