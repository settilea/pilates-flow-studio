import type { AnimationId, EquipmentType } from '../../types/workout';

/**
 * Dimensiones anatómicas del rig modular en unidades del viewBox (240 x 176).
 * Superficie superior de la colchoneta (mat): y = 148.
 * Cada segmento nace en (0, 0) de su grupo articular <g> local y avanza hacia (+L, 0).
 * Convención en vista de perfil ('profile'):
 *   +Y local = frente anatómico (pecho, abdomen, rostro, rodilla anterior)
 *   -Y local = dorso anatómico (espalda, glúteos, rodete de cabello)
 */
export const RIG_LENGTHS = {
  torso: 40,
  shoulderInset: 4,
  neck: 6,
  headRadius: 8.5,
  upperArm: 22,
  forearm: 20,
  thigh: 28,
  shin: 27,
  foot: 11,
} as const;

export const MAT_TOP_Y = 148;

export type FigureViewMode = 'profile' | 'front';

export interface JointPose {
  hipX: number;
  hipY: number;
  torso: number;
  spineArch?: number;
  head: number;
  upperArmBack: number;
  forearmBack: number;
  upperArmFront: number;
  forearmFront: number;
  thighBack: number;
  shinBack: number;
  footBack: number;
  thighFront: number;
  shinFront: number;
  footFront: number;
  coreEngagement?: number;
  view?: FigureViewMode;
}

export type ElasticAnchorKind =
  | 'feet-both'
  | 'foot-front-only'
  | 'floor-under-back'
  | 'floor-front'
  | 'floor-behind';

export type BandPlacementKind =
  | 'mini-knees'
  | 'mini-ankles'
  | 'long-feet-to-hands'
  | 'long-single-foot-to-hands'
  | 'long-hands-apart'
  | 'long-high-front-to-hands'
  | 'long-side-anchor-to-hands'
  | 'long-floor-under-feet-to-hands';

export type PropConfig =
  | { kind: 'none'; showWall?: boolean }
  | { kind: 'bar'; gripTarget?: 'hands' | 'hips' }
  | {
      kind: 'bar-elastics';
      gripTarget?: 'hands' | 'hips';
      anchor: ElasticAnchorKind;
    }
  | {
      kind: 'band';
      placement: BandPlacementKind;
    };

export type GuideTargetLandmark =
  | 'hip'
  | 'shoulder'
  | 'handFront'
  | 'kneeFront'
  | 'ankleFront'
  | 'core';

export interface ExerciseMotionSpec {
  id: AnimationId;
  equipment: EquipmentType;
  cycleSec: number;
  start: JointPose;
  peak: JointPose;
  prop: PropConfig;
  guideLandmark?: GuideTargetLandmark;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface RigLandmarks {
  hip: Point2D;
  core: Point2D;
  shoulder: Point2D;
  neckBase: Point2D;
  headCenter: Point2D;
  elbowBack: Point2D;
  handBack: Point2D;
  elbowFront: Point2D;
  handFront: Point2D;
  kneeBack: Point2D;
  ankleBack: Point2D;
  toeBack: Point2D;
  kneeFront: Point2D;
  ankleFront: Point2D;
  toeFront: Point2D;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function angleBetweenPoints(from: Point2D, to: Point2D): number {
  return radToDeg(Math.atan2(to.y - from.y, to.x - from.x));
}

/**
 * Cinemática inversa analítica de 2 segmentos (muslo+pantorrilla o brazo+antebrazo).
 * Garantiza que pies o manos apoyados sobre la colchoneta queden 100% firmes sin flotar.
 * @param bendSign -1 dobla la articulación hacia el lado antihorario del vector origen->destino; +1 horario.
 */
export function solveTwoBoneIK(
  origin: Point2D,
  target: Point2D,
  len1: number,
  len2: number,
  bendSign: 1 | -1
): { angle1: number; angle2: number } {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const rawDist = Math.hypot(dx, dy);
  const minDist = Math.abs(len1 - len2) + 0.4;
  const maxDist = len1 + len2 - 0.4;
  const d = Math.min(maxDist, Math.max(minDist, rawDist));

  const baseRad = Math.atan2(dy, dx);
  const cosAlpha = Math.min(
    1,
    Math.max(-1, (len1 * len1 + d * d - len2 * len2) / (2 * len1 * d))
  );
  const alpha = Math.acos(cosAlpha);

  const angle1Rad = baseRad + bendSign * alpha;
  const jx = origin.x + len1 * Math.cos(angle1Rad);
  const jy = origin.y + len1 * Math.sin(angle1Rad);
  const angle2Rad = Math.atan2(target.y - jy, target.x - jx);

  return {
    angle1: radToDeg(angle1Rad),
    angle2: radToDeg(angle2Rad),
  };
}

export function shortestAngleDelta(fromDeg: number, toDeg: number): number {
  return ((toDeg - fromDeg + 540) % 360) - 180;
}

export function lerpAngle(fromDeg: number, toDeg: number, t: number): number {
  return fromDeg + shortestAngleDelta(fromDeg, toDeg) * t;
}

export function lerpNumber(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function interpolatePose(a: JointPose, b: JointPose, t: number): JointPose {
  return {
    hipX: lerpNumber(a.hipX, b.hipX, t),
    hipY: lerpNumber(a.hipY, b.hipY, t),
    torso: lerpAngle(a.torso, b.torso, t),
    spineArch: lerpNumber(a.spineArch ?? 0, b.spineArch ?? 0, t),
    head: lerpAngle(a.head, b.head, t),
    upperArmBack: lerpAngle(a.upperArmBack, b.upperArmBack, t),
    forearmBack: lerpAngle(a.forearmBack, b.forearmBack, t),
    upperArmFront: lerpAngle(a.upperArmFront, b.upperArmFront, t),
    forearmFront: lerpAngle(a.forearmFront, b.forearmFront, t),
    thighBack: lerpAngle(a.thighBack, b.thighBack, t),
    shinBack: lerpAngle(a.shinBack, b.shinBack, t),
    footBack: lerpAngle(a.footBack, b.footBack, t),
    thighFront: lerpAngle(a.thighFront, b.thighFront, t),
    shinFront: lerpAngle(a.shinFront, b.shinFront, t),
    footFront: lerpAngle(a.footFront, b.footFront, t),
    coreEngagement: lerpNumber(a.coreEngagement ?? 0.45, b.coreEngagement ?? 0.92, t),
    view: t < 0.5 ? (a.view ?? 'profile') : (b.view ?? a.view ?? 'profile'),
  };
}

function stepPoint(origin: Point2D, length: number, angleDeg: number): Point2D {
  const rad = degToRad(angleDeg);
  return {
    x: origin.x + length * Math.cos(rad),
    y: origin.y + length * Math.sin(rad),
  };
}

export function computeLandmarks(pose: JointPose): RigLandmarks {
  const hip: Point2D = { x: pose.hipX, y: pose.hipY };
  const core = stepPoint(hip, RIG_LENGTHS.torso * 0.42, pose.torso);
  const shoulder = stepPoint(hip, RIG_LENGTHS.torso - RIG_LENGTHS.shoulderInset, pose.torso);
  const neckBase = stepPoint(hip, RIG_LENGTHS.torso, pose.torso);
  const headCenter = stepPoint(
    neckBase,
    RIG_LENGTHS.neck + RIG_LENGTHS.headRadius * 0.72,
    pose.head
  );

  const elbowBack = stepPoint(shoulder, RIG_LENGTHS.upperArm, pose.upperArmBack);
  const handBack = stepPoint(elbowBack, RIG_LENGTHS.forearm, pose.forearmBack);

  const elbowFront = stepPoint(shoulder, RIG_LENGTHS.upperArm, pose.upperArmFront);
  const handFront = stepPoint(elbowFront, RIG_LENGTHS.forearm, pose.forearmFront);

  const kneeBack = stepPoint(hip, RIG_LENGTHS.thigh, pose.thighBack);
  const ankleBack = stepPoint(kneeBack, RIG_LENGTHS.shin, pose.shinBack);
  const toeBack = stepPoint(ankleBack, RIG_LENGTHS.foot, pose.footBack);

  const kneeFront = stepPoint(hip, RIG_LENGTHS.thigh, pose.thighFront);
  const ankleFront = stepPoint(kneeFront, RIG_LENGTHS.shin, pose.shinFront);
  const toeFront = stepPoint(ankleFront, RIG_LENGTHS.foot, pose.footFront);

  return {
    hip,
    core,
    shoulder,
    neckBase,
    headCenter,
    elbowBack,
    handBack,
    elbowFront,
    handFront,
    kneeBack,
    ankleBack,
    toeBack,
    kneeFront,
    ankleFront,
    toeFront,
  };
}
