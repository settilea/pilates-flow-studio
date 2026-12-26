import type { AnimationId } from '../../types/workout';
import type { ExerciseMotionSpec, JointPose, Point2D } from './motionTypes';
import {
  angleBetweenPoints,
  degToRad,
  MAT_TOP_Y,
  RIG_LENGTHS,
  solveTwoBoneIK,
} from './motionTypes';

const ANKLE_MAT_Y = MAT_TOP_Y - 3.5; // 144.5 -> planta del pie apoyada justo en y = 148
const SUPINE_HIP_Y = MAT_TOP_Y - 6.8; // 141.2 -> glúteos apoyados sobre la colchoneta
const PRONE_HIP_Y = MAT_TOP_Y - 6.5; // 141.5 -> pelvis apoyada boca abajo

function shoulderFromHip(hip: Point2D, torsoDeg: number): Point2D {
  const r = degToRad(torsoDeg);
  const d = RIG_LENGTHS.torso - RIG_LENGTHS.shoulderInset;
  return {
    x: hip.x + d * Math.cos(r),
    y: hip.y + d * Math.sin(r),
  };
}

function ikLeg(
  hip: Point2D,
  ankle: Point2D,
  bendSign: 1 | -1,
  footDeg = 0
): { thigh: number; shin: number; foot: number } {
  const { angle1, angle2 } = solveTwoBoneIK(
    hip,
    ankle,
    RIG_LENGTHS.thigh,
    RIG_LENGTHS.shin,
    bendSign
  );
  return { thigh: angle1, shin: angle2, foot: footDeg };
}

function ikArm(
  hip: Point2D,
  torsoDeg: number,
  hand: Point2D,
  bendSign: 1 | -1
): { upper: number; fore: number } {
  const sh = shoulderFromHip(hip, torsoDeg);
  const { angle1, angle2 } = solveTwoBoneIK(
    sh,
    hand,
    RIG_LENGTHS.upperArm,
    RIG_LENGTHS.forearm,
    bendSign
  );
  return { upper: angle1, fore: angle2 };
}

function withLegsAndArms(
  base: {
    hip: Point2D;
    torso: number;
    head?: number;
    spineArch?: number;
    coreEngagement?: number;
    view?: 'profile' | 'front';
  },
  legBack: { thigh: number; shin: number; foot: number },
  legFront: { thigh: number; shin: number; foot: number },
  armBack: { upper: number; fore: number },
  armFront: { upper: number; fore: number }
): JointPose {
  return {
    hipX: base.hip.x,
    hipY: base.hip.y,
    torso: base.torso,
    spineArch: base.spineArch ?? 0,
    head: base.head ?? base.torso,
    upperArmBack: armBack.upper,
    forearmBack: armBack.fore,
    upperArmFront: armFront.upper,
    forearmFront: armFront.fore,
    thighBack: legBack.thigh,
    shinBack: legBack.shin,
    footBack: legBack.foot,
    thighFront: legFront.thigh,
    shinFront: legFront.shin,
    footFront: legFront.foot,
    coreEngagement: base.coreEngagement ?? 0.6,
    view: base.view ?? 'profile',
  };
}

/** Pose de pie erguida mirando a la derecha con pies apoyados en colchoneta */
function buildStandingPose(opts: {
  hipX?: number;
  hipY?: number;
  torso?: number;
  head?: number;
  spineArch?: number;
  ankleBackX?: number;
  ankleFrontX?: number;
  armBack: { upper: number; fore: number };
  armFront: { upper: number; fore: number };
  core?: number;
}): JointPose {
  const hip = { x: opts.hipX ?? 112, y: opts.hipY ?? 93.5 };
  const torso = opts.torso ?? -90;
  const legB = ikLeg(hip, { x: opts.ankleBackX ?? hip.x - 4, y: ANKLE_MAT_Y }, -1, 0);
  const legF = ikLeg(hip, { x: opts.ankleFrontX ?? hip.x + 3, y: ANKLE_MAT_Y }, -1, 0);
  return withLegsAndArms(
    {
      hip,
      torso,
      head: opts.head ?? torso,
      spineArch: opts.spineArch ?? 0,
      coreEngagement: opts.core ?? 0.6,
    },
    legB,
    legF,
    opts.armBack,
    opts.armFront
  );
}

/** Pose en puente supino: hombros fijos sobre el mat a la izquierda, pies fijos sobre el mat a la derecha */
function buildBridgePose(opts: {
  hipY: number;
  kneeSpreadBackOffset?: number;
  kneeSpreadFrontOffset?: number;
  barOnHips?: boolean;
  core?: number;
}): JointPose {
  const shoulderAnchor = { x: 73, y: 141 };
  const hip = { x: 110, y: opts.hipY };
  const torso = angleBetweenPoints(hip, shoulderAnchor);
  const legB = ikLeg(
    hip,
    { x: 152 + (opts.kneeSpreadBackOffset ?? 0), y: ANKLE_MAT_Y },
    -1,
    0
  );
  const legF = ikLeg(
    hip,
    { x: 156 + (opts.kneeSpreadFrontOffset ?? 0), y: ANKLE_MAT_Y },
    -1,
    0
  );

  // Si sostiene barra sobre cadera, manos en la cadera; si no, brazos largos apoyados en el mat
  const armB = opts.barOnHips
    ? ikArm(hip, torso, { x: hip.x - 3, y: hip.y - 4 }, 1)
    : ikArm(hip, torso, { x: 112, y: 144 }, -1);
  const armF = opts.barOnHips
    ? ikArm(hip, torso, { x: hip.x + 4, y: hip.y - 2 }, 1)
    : ikArm(hip, torso, { x: 116, y: 145 }, -1);

  return withLegsAndArms(
    {
      hip,
      torso,
      head: 176,
      spineArch: 0,
      coreEngagement: opts.core ?? 0.7,
    },
    legB,
    legF,
    armB,
    armF
  );
}

/** Pose en cuadrupedia (4 apoyos): rodillas en x=94, manos en x=144 sobre la colchoneta */
function buildQuadrupedBase(opts: {
  hipY?: number;
  torso?: number;
  spineArch?: number;
  head?: number;
  frontArmExtend?: boolean;
  backLegExtend?: boolean;
  frontLegKick?: 'tucked' | 'extended' | 'planted';
  core?: number;
}): JointPose {
  const hip = { x: 96, y: opts.hipY ?? 116 };
  const torso = opts.torso ?? 0;
  const plantedLeg = { thigh: 92, shin: 178, foot: 172 };

  const legB = opts.backLegExtend
    ? { thigh: -176, shin: -178, foot: 105 }
    : plantedLeg;

  let legF = plantedLeg;
  if (opts.frontLegKick === 'tucked') {
    legF = { thigh: 52, shin: 176, foot: -165 };
  } else if (opts.frontLegKick === 'extended') {
    legF = { thigh: -168, shin: -172, foot: 105 };
  }

  const plantedArmB = ikArm(hip, torso, { x: 138, y: 145 }, -1);
  const plantedArmF = opts.frontArmExtend
    ? { upper: -4, fore: -2 }
    : ikArm(hip, torso, { x: 142, y: 145 }, -1);

  return withLegsAndArms(
    {
      hip,
      torso,
      spineArch: opts.spineArch ?? 0,
      head: opts.head ?? torso,
      coreEngagement: opts.core ?? 0.65,
    },
    legB,
    legF,
    plantedArmB,
    plantedArmF
  );
}

export const POSE_CATALOG: Record<AnimationId, ExerciseMotionSpec> = {
  // ================= SIN EQUIPO / MAT =================
  'cat-cow': {
    id: 'cat-cow',
    equipment: 'sin-equipo',
    cycleSec: 6.4,
    prop: { kind: 'none' },
    guideLandmark: 'core',
    start: buildQuadrupedBase({
      hipY: 117,
      torso: -2,
      spineArch: 7,
      head: -22,
      core: 0.45,
    }),
    peak: buildQuadrupedBase({
      hipY: 112,
      torso: 3,
      spineArch: -11,
      head: 38,
      core: 0.96,
    }),
  },

  'hundred-modificado': {
    id: 'hundred-modificado',
    equipment: 'sin-equipo',
    cycleSec: 2.6,
    prop: { kind: 'none' },
    guideLandmark: 'handFront',
    start: withLegsAndArms(
      { hip: { x: 114, y: SUPINE_HIP_Y }, torso: -158, spineArch: 6, head: -128, coreEngagement: 0.86 },
      { thigh: -88, shin: 2, foot: 10 },
      { thigh: -84, shin: 4, foot: 12 },
      { upper: -14, fore: -10 },
      { upper: -10, fore: -6 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 114, y: SUPINE_HIP_Y }, torso: -154, spineArch: 8, head: -122, coreEngagement: 1.0 },
      { thigh: -86, shin: 2, foot: 10 },
      { thigh: -82, shin: 4, foot: 12 },
      { upper: 12, fore: 14 },
      { upper: 16, fore: 18 }
    ),
  },

  'dead-bug': {
    id: 'dead-bug',
    equipment: 'sin-equipo',
    cycleSec: 6.0,
    prop: { kind: 'none' },
    guideLandmark: 'ankleFront',
    start: withLegsAndArms(
      { hip: { x: 116, y: SUPINE_HIP_Y }, torso: 180, head: 176, coreEngagement: 0.55 },
      { thigh: -90, shin: 0, foot: -75 },
      { thigh: -86, shin: 2, foot: -75 },
      { upper: -92, fore: -90 },
      { upper: -88, fore: -88 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 116, y: SUPINE_HIP_Y }, torso: 180, head: 176, coreEngagement: 0.98 },
      { thigh: -90, shin: 0, foot: -75 },
      { thigh: -16, shin: -14, foot: -75 },
      { upper: -166, fore: -170 },
      { upper: -88, fore: -88 }
    ),
  },

  'plancha-abdominal': {
    id: 'plancha-abdominal',
    equipment: 'sin-equipo',
    cycleSec: 5.8,
    prop: { kind: 'none' },
    guideLandmark: 'core',
    start: (() => {
      const hip = { x: 112, y: 122 };
      const torso = -7;
      const legB = ikLeg(hip, { x: 58, y: 137 }, -1, 95);
      const legF = ikLeg(hip, { x: 55, y: 137 }, -1, 95);
      return withLegsAndArms(
        { hip, torso, head: -5, coreEngagement: 0.78 },
        legB,
        legF,
        { upper: 88, fore: 2 },
        { upper: 90, fore: 0 }
      );
    })(),
    peak: (() => {
      const hip = { x: 112, y: 119 };
      const torso = -4;
      const legB = ikLeg(hip, { x: 58, y: 137 }, -1, 95);
      const legF = ikLeg(hip, { x: 55, y: 137 }, -1, 95);
      return withLegsAndArms(
        { hip, torso, head: -3, coreEngagement: 1.0 },
        legB,
        legF,
        { upper: 88, fore: 2 },
        { upper: 90, fore: 0 }
      );
    })(),
  },

  'wall-sit': {
    id: 'wall-sit',
    equipment: 'sin-equipo',
    cycleSec: 6.0,
    prop: { kind: 'none', showWall: true },
    guideLandmark: 'core',
    start: (() => {
      const hip = { x: 70, y: 116 };
      const legB = ikLeg(hip, { x: 100, y: ANKLE_MAT_Y }, -1, 0);
      const legF = ikLeg(hip, { x: 103, y: ANKLE_MAT_Y }, -1, 0);
      return withLegsAndArms(
        { hip, torso: -90, head: -90, coreEngagement: 0.72 },
        legB,
        legF,
        { upper: 52, fore: 10 },
        { upper: 46, fore: 6 }
      );
    })(),
    peak: (() => {
      const hip = { x: 70, y: 119 };
      const legB = ikLeg(hip, { x: 100, y: ANKLE_MAT_Y }, -1, 0);
      const legF = ikLeg(hip, { x: 103, y: ANKLE_MAT_Y }, -1, 0);
      return withLegsAndArms(
        { hip, torso: -90, head: -90, coreEngagement: 0.96 },
        legB,
        legF,
        { upper: 36, fore: 2 },
        { upper: 30, fore: 0 }
      );
    })(),
  },

  'superman-isometrico': {
    id: 'superman-isometrico',
    equipment: 'sin-equipo',
    cycleSec: 6.0,
    prop: { kind: 'none' },
    guideLandmark: 'handFront',
    start: withLegsAndArms(
      { hip: { x: 114, y: PRONE_HIP_Y }, torso: -2, head: 0, coreEngagement: 0.5 },
      { thigh: 179, shin: 180, foot: 175 },
      { thigh: 178, shin: 179, foot: 175 },
      { upper: -2, fore: 0 },
      { upper: 0, fore: 2 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 114, y: PRONE_HIP_Y }, torso: -17, spineArch: 5, head: -15, coreEngagement: 0.96 },
      { thigh: -166, shin: -164, foot: -160 },
      { thigh: -163, shin: -161, foot: -158 },
      { upper: -22, fore: -20 },
      { upper: -18, fore: -16 }
    ),
  },

  'plancha-lateral': {
    id: 'plancha-lateral',
    equipment: 'sin-equipo',
    cycleSec: 5.8,
    prop: { kind: 'none' },
    guideLandmark: 'hip',
    start: (() => {
      const hip = { x: 114, y: 124 };
      const legB = ikLeg(hip, { x: 60, y: 137 }, -1, 100);
      const legF = ikLeg(hip, { x: 58, y: 137 }, -1, 100);
      return withLegsAndArms(
        { hip, torso: -18, head: -18, coreEngagement: 0.72 },
        legB,
        legF,
        { upper: -92, fore: -92 },
        { upper: 88, fore: 10 }
      );
    })(),
    peak: (() => {
      const hip = { x: 114, y: 116 };
      const legB = ikLeg(hip, { x: 60, y: 137 }, -1, 100);
      const legF = ikLeg(hip, { x: 58, y: 137 }, -1, 100);
      return withLegsAndArms(
        { hip, torso: -22, head: -20, coreEngagement: 0.98 },
        legB,
        legF,
        { upper: -95, fore: -95 },
        { upper: 86, fore: 10 }
      );
    })(),
  },

  'plancha-inversa-mesa': {
    id: 'plancha-inversa-mesa',
    equipment: 'sin-equipo',
    cycleSec: 6.0,
    prop: { kind: 'none' },
    guideLandmark: 'hip',
    start: (() => {
      const hip = { x: 114, y: 132 };
      const torso = -142;
      const legB = ikLeg(hip, { x: 156, y: ANKLE_MAT_Y }, -1, 0);
      const legF = ikLeg(hip, { x: 160, y: ANKLE_MAT_Y }, -1, 0);
      const armB = ikArm(hip, torso, { x: 76, y: 145 }, 1);
      const armF = ikArm(hip, torso, { x: 80, y: 145 }, 1);
      return withLegsAndArms(
        { hip, torso, head: -120, coreEngagement: 0.55 },
        legB,
        legF,
        armB,
        armF
      );
    })(),
    peak: (() => {
      const hip = { x: 116, y: 107 };
      const torso = 180;
      const legB = ikLeg(hip, { x: 156, y: ANKLE_MAT_Y }, -1, 0);
      const legF = ikLeg(hip, { x: 160, y: ANKLE_MAT_Y }, -1, 0);
      const armB = ikArm(hip, torso, { x: 76, y: 145 }, 1);
      const armF = ikArm(hip, torso, { x: 80, y: 145 }, 1);
      return withLegsAndArms(
        { hip, torso, head: -168, coreEngagement: 0.96 },
        legB,
        legF,
        armB,
        armF
      );
    })(),
  },

  'childs-pose': {
    id: 'childs-pose',
    equipment: 'sin-equipo',
    cycleSec: 7.0,
    prop: { kind: 'none' },
    guideLandmark: 'handFront',
    start: withLegsAndArms(
      { hip: { x: 88, y: 131 }, torso: 8, spineArch: -6, head: 14, coreEngagement: 0.4 },
      { thigh: 22, shin: 177, foot: 178 },
      { thigh: 20, shin: 177, foot: 178 },
      { upper: 5, fore: 2 },
      { upper: 6, fore: 1 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 83, y: 134 }, torso: 11, spineArch: -8, head: 16, coreEngagement: 0.6 },
      { thigh: 18, shin: 178, foot: 178 },
      { thigh: 16, shin: 178, foot: 178 },
      { upper: 2, fore: 0 },
      { upper: 3, fore: 0 }
    ),
  },

  'flexiones-rodillas': {
    id: 'flexiones-rodillas',
    equipment: 'sin-equipo',
    cycleSec: 6.0,
    prop: { kind: 'none' },
    guideLandmark: 'shoulder',
    start: (() => {
      const hip = { x: 106, y: 121 };
      const torso = -16;
      const armB = ikArm(hip, torso, { x: 146, y: 145 }, -1);
      const armF = ikArm(hip, torso, { x: 150, y: 145 }, -1);
      return withLegsAndArms(
        { hip, torso, head: -15, coreEngagement: 0.65 },
        { thigh: 146, shin: -156, foot: -145 },
        { thigh: 144, shin: -158, foot: -145 },
        armB,
        armF
      );
    })(),
    peak: (() => {
      const hip = { x: 110, y: 132 };
      const torso = -5;
      const armB = ikArm(hip, torso, { x: 146, y: 145 }, -1);
      const armF = ikArm(hip, torso, { x: 150, y: 145 }, -1);
      return withLegsAndArms(
        { hip, torso, head: -4, coreEngagement: 0.96 },
        { thigh: 158, shin: -150, foot: -145 },
        { thigh: 156, shin: -152, foot: -145 },
        armB,
        armF
      );
    })(),
  },

  'plancha-toque-hombros': {
    id: 'plancha-toque-hombros',
    equipment: 'sin-equipo',
    cycleSec: 5.4,
    prop: { kind: 'none' },
    guideLandmark: 'handFront',
    start: (() => {
      const hip = { x: 108, y: 116 };
      const torso = -13;
      const legB = ikLeg(hip, { x: 56, y: 137 }, -1, 96);
      const legF = ikLeg(hip, { x: 54, y: 137 }, -1, 96);
      const armB = ikArm(hip, torso, { x: 146, y: 145 }, -1);
      const armF = ikArm(hip, torso, { x: 150, y: 145 }, -1);
      return withLegsAndArms(
        { hip, torso, head: -11, coreEngagement: 0.72 },
        legB,
        legF,
        armB,
        armF
      );
    })(),
    peak: (() => {
      const hip = { x: 108, y: 115 };
      const torso = -13;
      const sh = shoulderFromHip(hip, torso);
      const legB = ikLeg(hip, { x: 56, y: 137 }, -1, 96);
      const legF = ikLeg(hip, { x: 54, y: 137 }, -1, 96);
      const armB = ikArm(hip, torso, { x: 146, y: 145 }, -1);
      const armF = ikArm(hip, torso, { x: sh.x - 2, y: sh.y + 3 }, 1);
      return withLegsAndArms(
        { hip, torso, head: -11, coreEngagement: 0.98 },
        legB,
        legF,
        armB,
        armF
      );
    })(),
  },

  'bird-dog': {
    id: 'bird-dog',
    equipment: 'sin-equipo',
    cycleSec: 6.2,
    prop: { kind: 'none' },
    guideLandmark: 'handFront',
    start: buildQuadrupedBase({ core: 0.55 }),
    peak: buildQuadrupedBase({
      frontArmExtend: true,
      backLegExtend: true,
      core: 0.98,
    }),
  },

  // ================= BARRA DE PILATES (SOLA) =================
  'roll-up-asistido': {
    id: 'roll-up-asistido',
    equipment: 'barra',
    cycleSec: 6.4,
    prop: { kind: 'bar', gripTarget: 'hands' },
    guideLandmark: 'handFront',
    start: withLegsAndArms(
      { hip: { x: 110, y: SUPINE_HIP_Y }, torso: 180, head: 175, coreEngagement: 0.45 },
      { thigh: 1, shin: 2, foot: -82 },
      { thigh: 2, shin: 2, foot: -82 },
      { upper: -102, fore: -98 },
      { upper: -94, fore: -92 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 110, y: SUPINE_HIP_Y }, torso: -54, spineArch: 10, head: -20, coreEngagement: 0.98 },
      { thigh: 1, shin: 2, foot: -84 },
      { thigh: 2, shin: 2, foot: -84 },
      { upper: -10, fore: -5 },
      { upper: -4, fore: 0 }
    ),
  },

  'spine-twist-barra': {
    id: 'spine-twist-barra',
    equipment: 'barra',
    cycleSec: 6.0,
    prop: { kind: 'bar', gripTarget: 'hands' },
    guideLandmark: 'handFront',
    start: withLegsAndArms(
      { hip: { x: 96, y: SUPINE_HIP_Y }, torso: -90, head: -90, coreEngagement: 0.55 },
      { thigh: 1, shin: 2, foot: -82 },
      { thigh: 2, shin: 3, foot: -82 },
      { upper: -14, fore: -8 },
      { upper: 12, fore: 6 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 96, y: SUPINE_HIP_Y }, torso: -88, head: -84, coreEngagement: 0.94 },
      { thigh: 1, shin: 2, foot: -82 },
      { thigh: 2, shin: 3, foot: -82 },
      { upper: -44, fore: -32 },
      { upper: 36, fore: 24 }
    ),
  },

  'cisne-barra': {
    id: 'cisne-barra',
    equipment: 'barra',
    cycleSec: 6.2,
    prop: { kind: 'bar', gripTarget: 'hands' },
    guideLandmark: 'shoulder',
    start: withLegsAndArms(
      { hip: { x: 110, y: PRONE_HIP_Y }, torso: -2, head: 0, coreEngagement: 0.5 },
      { thigh: 179, shin: 180, foot: 176 },
      { thigh: 178, shin: 179, foot: 176 },
      { upper: 4, fore: 3 },
      { upper: 6, fore: 4 }
    ),
    peak: (() => {
      const hip = { x: 110, y: PRONE_HIP_Y };
      const torso = -27;
      const armB = ikArm(hip, torso, { x: 174, y: 144 }, -1);
      const armF = ikArm(hip, torso, { x: 178, y: 145 }, -1);
      return withLegsAndArms(
        { hip, torso, spineArch: 7, head: -22, coreEngagement: 0.94 },
        { thigh: 179, shin: 180, foot: 176 },
        { thigh: 178, shin: 179, foot: 176 },
        armB,
        armF
      );
    })(),
  },

  'inclinacion-lateral-barra': {
    id: 'inclinacion-lateral-barra',
    equipment: 'barra',
    cycleSec: 6.2,
    prop: { kind: 'bar', gripTarget: 'hands' },
    guideLandmark: 'handFront',
    start: (() => {
      const hip = { x: 120, y: 94 };
      return withLegsAndArms(
        { hip, torso: -90, head: -90, coreEngagement: 0.5, view: 'front' },
        ikLeg(hip, { x: 106, y: ANKLE_MAT_Y }, 1, 178),
        ikLeg(hip, { x: 134, y: ANKLE_MAT_Y }, -1, 2),
        { upper: -116, fore: -102 },
        { upper: -64, fore: -78 }
      );
    })(),
    peak: (() => {
      const hip = { x: 115, y: 95 };
      return withLegsAndArms(
        { hip, torso: -62, spineArch: 8, head: -60, coreEngagement: 0.95, view: 'front' },
        ikLeg(hip, { x: 106, y: ANKLE_MAT_Y }, 1, 178),
        ikLeg(hip, { x: 134, y: ANKLE_MAT_Y }, -1, 2),
        { upper: -88, fore: -74 },
        { upper: -36, fore: -50 }
      );
    })(),
  },

  'pasajes-hombro-barra': {
    id: 'pasajes-hombro-barra',
    equipment: 'barra',
    cycleSec: 6.2,
    prop: { kind: 'bar', gripTarget: 'hands' },
    guideLandmark: 'handFront',
    start: buildStandingPose({
      armBack: { upper: 56, fore: 48 },
      armFront: { upper: 64, fore: 56 },
      core: 0.5,
    }),
    peak: buildStandingPose({
      armBack: { upper: -124, fore: -128 },
      armFront: { upper: -110, fore: -114 },
      core: 0.9,
    }),
  },

  'zancada-sostenida-barra': {
    id: 'zancada-sostenida-barra',
    equipment: 'barra',
    cycleSec: 6.0,
    prop: { kind: 'bar', gripTarget: 'hands' },
    guideLandmark: 'hip',
    start: (() => {
      const hip = { x: 116, y: 102 };
      return withLegsAndArms(
        { hip, torso: -88, head: -88, coreEngagement: 0.68 },
        ikLeg(hip, { x: 78, y: ANKLE_MAT_Y }, 1, 12),
        ikLeg(hip, { x: 148, y: ANKLE_MAT_Y }, -1, 0),
        { upper: -88, fore: -86 },
        { upper: -78, fore: -76 }
      );
    })(),
    peak: (() => {
      const hip = { x: 116, y: 114 };
      return withLegsAndArms(
        { hip, torso: -88, head: -88, coreEngagement: 0.96 },
        ikLeg(hip, { x: 78, y: ANKLE_MAT_Y }, 1, 18),
        ikLeg(hip, { x: 148, y: ANKLE_MAT_Y }, -1, 0),
        { upper: -92, fore: -90 },
        { upper: -82, fore: -80 }
      );
    })(),
  },

  'guerrero-iii-barra': {
    id: 'guerrero-iii-barra',
    equipment: 'barra',
    cycleSec: 6.4,
    prop: { kind: 'bar', gripTarget: 'hands' },
    guideLandmark: 'handFront',
    start: (() => {
      const hip = { x: 118, y: 95 };
      return withLegsAndArms(
        { hip, torso: -45, head: -43, coreEngagement: 0.72 },
        { thigh: 144, shin: 148, foot: 155 },
        ikLeg(hip, { x: 120, y: ANKLE_MAT_Y }, -1, 0),
        { upper: -30, fore: -26 },
        { upper: -22, fore: -18 }
      );
    })(),
    peak: (() => {
      const hip = { x: 118, y: 96 };
      return withLegsAndArms(
        { hip, torso: -6, head: -5, coreEngagement: 0.98 },
        { thigh: 176, shin: 178, foot: 180 },
        ikLeg(hip, { x: 120, y: ANKLE_MAT_Y }, -1, 0),
        { upper: -6, fore: -4 },
        { upper: 0, fore: 2 }
      );
    })(),
  },

  'teaser-asistido-barra': {
    id: 'teaser-asistido-barra',
    equipment: 'barra',
    cycleSec: 6.4,
    prop: { kind: 'bar', gripTarget: 'hands' },
    guideLandmark: 'ankleFront',
    start: withLegsAndArms(
      { hip: { x: 114, y: SUPINE_HIP_Y }, torso: 180, head: 174, coreEngagement: 0.5 },
      { thigh: -18, shin: 12, foot: 8 },
      { thigh: -16, shin: 14, foot: 8 },
      { upper: -96, fore: -92 },
      { upper: -88, fore: -86 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 114, y: SUPINE_HIP_Y - 1 }, torso: -124, spineArch: 3, head: -116, coreEngagement: 1.0 },
      { thigh: -46, shin: -44, foot: -38 },
      { thigh: -42, shin: -40, foot: -34 },
      { upper: -34, fore: -30 },
      { upper: -28, fore: -24 }
    ),
  },

  // ================= BARRA + ELÁSTICOS =================
  'sentadilla-barra-elasticos': {
    id: 'sentadilla-barra-elasticos',
    equipment: 'barra-elasticos',
    cycleSec: 6.0,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'feet-both' },
    guideLandmark: 'hip',
    start: (() => {
      const hip = { x: 114, y: 94 };
      const torso = -86;
      const sh = shoulderFromHip(hip, torso);
      return withLegsAndArms(
        { hip, torso, head: -88, coreEngagement: 0.52 },
        ikLeg(hip, { x: 114, y: ANKLE_MAT_Y }, -1, 0),
        ikLeg(hip, { x: 118, y: ANKLE_MAT_Y }, -1, 0),
        ikArm(hip, torso, { x: sh.x + 5, y: sh.y + 3 }, -1),
        ikArm(hip, torso, { x: sh.x + 8, y: sh.y + 4 }, -1)
      );
    })(),
    peak: (() => {
      const hip = { x: 96, y: 116 };
      const torso = -64;
      const sh = shoulderFromHip(hip, torso);
      return withLegsAndArms(
        { hip, torso, head: -74, coreEngagement: 0.96 },
        ikLeg(hip, { x: 114, y: ANKLE_MAT_Y }, -1, 0),
        ikLeg(hip, { x: 118, y: ANKLE_MAT_Y }, -1, 0),
        ikArm(hip, torso, { x: sh.x + 5, y: sh.y + 3 }, -1),
        ikArm(hip, torso, { x: sh.x + 8, y: sh.y + 4 }, -1)
      );
    })(),
  },

  'floor-hip-thrust': {
    id: 'floor-hip-thrust',
    equipment: 'barra-elasticos',
    cycleSec: 6.0,
    prop: { kind: 'bar-elastics', gripTarget: 'hips', anchor: 'feet-both' },
    guideLandmark: 'hip',
    start: buildBridgePose({ hipY: SUPINE_HIP_Y, barOnHips: true, core: 0.5 }),
    peak: buildBridgePose({ hipY: 116, barOnHips: true, core: 0.98 }),
  },

  'patada-gluteo-cuadrupedia': {
    id: 'patada-gluteo-cuadrupedia',
    equipment: 'barra-elasticos',
    cycleSec: 6.0,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'foot-front-only' },
    guideLandmark: 'ankleFront',
    start: buildQuadrupedBase({ frontLegKick: 'tucked', core: 0.58 }),
    peak: buildQuadrupedBase({ frontLegKick: 'extended', core: 0.96 }),
  },

  'sentadilla-sumo-elasticos': {
    id: 'sentadilla-sumo-elasticos',
    equipment: 'barra-elasticos',
    cycleSec: 6.0,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'feet-both' },
    guideLandmark: 'hip',
    start: (() => {
      const hip = { x: 120, y: 95 };
      return withLegsAndArms(
        { hip, torso: -90, head: -90, coreEngagement: 0.52, view: 'front' },
        ikLeg(hip, { x: 90, y: ANKLE_MAT_Y }, 1, 175),
        ikLeg(hip, { x: 150, y: ANKLE_MAT_Y }, -1, 5),
        { upper: 132, fore: -32 },
        { upper: 48, fore: -148 }
      );
    })(),
    peak: (() => {
      const hip = { x: 120, y: 116 };
      return withLegsAndArms(
        { hip, torso: -90, head: -90, coreEngagement: 0.96, view: 'front' },
        ikLeg(hip, { x: 90, y: ANKLE_MAT_Y }, 1, 175),
        ikLeg(hip, { x: 150, y: ANKLE_MAT_Y }, -1, 5),
        { upper: 136, fore: -36 },
        { upper: 44, fore: -144 }
      );
    })(),
  },

  'remo-inclinado-elasticos': {
    id: 'remo-inclinado-elasticos',
    equipment: 'barra-elasticos',
    cycleSec: 6.0,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'feet-both' },
    guideLandmark: 'handFront',
    start: (() => {
      const hip = { x: 100, y: 99 };
      const torso = -34;
      return withLegsAndArms(
        { hip, torso, head: -32, coreEngagement: 0.58 },
        ikLeg(hip, { x: 116, y: ANKLE_MAT_Y }, -1, 0),
        ikLeg(hip, { x: 120, y: ANKLE_MAT_Y }, -1, 0),
        { upper: 78, fore: 84 },
        { upper: 84, fore: 88 }
      );
    })(),
    peak: (() => {
      const hip = { x: 100, y: 99 };
      const torso = -34;
      return withLegsAndArms(
        { hip, torso, head: -32, coreEngagement: 0.96 },
        ikLeg(hip, { x: 116, y: ANKLE_MAT_Y }, -1, 0),
        ikLeg(hip, { x: 120, y: ANKLE_MAT_Y }, -1, 0),
        { upper: 146, fore: 48 },
        { upper: 152, fore: 54 }
      );
    })(),
  },

  'footwork-reformer': {
    id: 'footwork-reformer',
    equipment: 'barra-elasticos',
    cycleSec: 6.0,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'feet-both' },
    guideLandmark: 'ankleFront',
    start: withLegsAndArms(
      { hip: { x: 110, y: SUPINE_HIP_Y }, torso: 180, head: 175, coreEngagement: 0.58 },
      { thigh: -108, shin: 4, foot: -80 },
      { thigh: -104, shin: 6, foot: -80 },
      { upper: -64, fore: -16 },
      { upper: -58, fore: -12 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 110, y: SUPINE_HIP_Y }, torso: 180, head: 175, coreEngagement: 0.98 },
      { thigh: -38, shin: -35, foot: -105 },
      { thigh: -34, shin: -31, foot: -105 },
      { upper: -64, fore: -16 },
      { upper: -58, fore: -12 }
    ),
  },

  'chest-press-suelo': {
    id: 'chest-press-suelo',
    equipment: 'barra-elasticos',
    cycleSec: 6.0,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'floor-under-back' },
    guideLandmark: 'handFront',
    start: (() => {
      const hip = { x: 112, y: SUPINE_HIP_Y };
      return withLegsAndArms(
        { hip, torso: 180, head: 176, coreEngagement: 0.52 },
        ikLeg(hip, { x: 154, y: ANKLE_MAT_Y }, -1, 0),
        ikLeg(hip, { x: 158, y: ANKLE_MAT_Y }, -1, 0),
        { upper: -14, fore: -88 },
        { upper: -8, fore: -86 }
      );
    })(),
    peak: (() => {
      const hip = { x: 112, y: SUPINE_HIP_Y };
      return withLegsAndArms(
        { hip, torso: 180, head: 176, coreEngagement: 0.94 },
        ikLeg(hip, { x: 154, y: ANKLE_MAT_Y }, -1, 0),
        ikLeg(hip, { x: 158, y: ANKLE_MAT_Y }, -1, 0),
        { upper: -92, fore: -90 },
        { upper: -86, fore: -86 }
      );
    })(),
  },

  'curl-biceps-sentada': {
    id: 'curl-biceps-sentada',
    equipment: 'barra-elasticos',
    cycleSec: 5.8,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'feet-both' },
    guideLandmark: 'handFront',
    start: withLegsAndArms(
      { hip: { x: 92, y: SUPINE_HIP_Y }, torso: -90, head: -90, coreEngagement: 0.55 },
      { thigh: 1, shin: 2, foot: -84 },
      { thigh: 2, shin: 3, foot: -84 },
      { upper: 42, fore: 14 },
      { upper: 48, fore: 18 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 92, y: SUPINE_HIP_Y }, torso: -90, head: -90, coreEngagement: 0.94 },
      { thigh: 1, shin: 2, foot: -84 },
      { thigh: 2, shin: 3, foot: -84 },
      { upper: 40, fore: -114 },
      { upper: 46, fore: -108 }
    ),
  },

  'extension-triceps-cabeza': {
    id: 'extension-triceps-cabeza',
    equipment: 'barra-elasticos',
    cycleSec: 5.8,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'feet-both' },
    guideLandmark: 'handFront',
    start: buildStandingPose({
      armBack: { upper: -96, fore: 146 },
      armFront: { upper: -86, fore: 154 },
      core: 0.6,
    }),
    peak: buildStandingPose({
      armBack: { upper: -96, fore: -94 },
      armFront: { upper: -84, fore: -82 },
      core: 0.95,
    }),
  },

  'press-militar-elasticos': {
    id: 'press-militar-elasticos',
    equipment: 'barra-elasticos',
    cycleSec: 6.0,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'feet-both' },
    guideLandmark: 'handFront',
    start: buildStandingPose({
      armBack: { upper: 62, fore: -70 },
      armFront: { upper: 72, fore: -62 },
      core: 0.56,
    }),
    peak: buildStandingPose({
      armBack: { upper: -96, fore: -92 },
      armFront: { upper: -82, fore: -78 },
      core: 0.96,
    }),
  },

  'lenador-giros-elasticos': {
    id: 'lenador-giros-elasticos',
    equipment: 'barra-elasticos',
    cycleSec: 6.0,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'feet-both' },
    guideLandmark: 'handFront',
    start: (() => {
      const hip = { x: 96, y: SUPINE_HIP_Y };
      return withLegsAndArms(
        { hip, torso: -108, head: -104, coreEngagement: 0.65 },
        ikLeg(hip, { x: 142, y: ANKLE_MAT_Y }, -1, 0),
        ikLeg(hip, { x: 146, y: ANKLE_MAT_Y }, -1, 0),
        { upper: 12, fore: 4 },
        { upper: 22, fore: 12 }
      );
    })(),
    peak: (() => {
      const hip = { x: 96, y: SUPINE_HIP_Y };
      return withLegsAndArms(
        { hip, torso: -116, head: -112, coreEngagement: 0.98 },
        ikLeg(hip, { x: 142, y: ANKLE_MAT_Y }, -1, 0),
        ikLeg(hip, { x: 146, y: ANKLE_MAT_Y }, -1, 0),
        { upper: -38, fore: -30 },
        { upper: -24, fore: -18 }
      );
    })(),
  },

  'curl-biceps-pie': {
    id: 'curl-biceps-pie',
    equipment: 'barra-elasticos',
    cycleSec: 5.8,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'feet-both' },
    guideLandmark: 'handFront',
    start: buildStandingPose({
      armBack: { upper: 84, fore: 66 },
      armFront: { upper: 88, fore: 72 },
      core: 0.52,
    }),
    peak: buildStandingPose({
      armBack: { upper: 80, fore: -60 },
      armFront: { upper: 86, fore: -52 },
      core: 0.92,
    }),
  },

  'peso-muerto-rumano': {
    id: 'peso-muerto-rumano',
    equipment: 'barra-elasticos',
    cycleSec: 6.2,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'feet-both' },
    guideLandmark: 'shoulder',
    start: buildStandingPose({
      hipX: 114,
      ankleBackX: 114,
      ankleFrontX: 118,
      armBack: { upper: 84, fore: 86 },
      armFront: { upper: 90, fore: 90 },
      core: 0.5,
    }),
    peak: (() => {
      const hip = { x: 96, y: 98 };
      return withLegsAndArms(
        { hip, torso: -18, head: -16, coreEngagement: 0.96 },
        ikLeg(hip, { x: 114, y: ANKLE_MAT_Y }, -1, 0),
        ikLeg(hip, { x: 118, y: ANKLE_MAT_Y }, -1, 0),
        { upper: 84, fore: 88 },
        { upper: 90, fore: 92 }
      );
    })(),
  },

  'press-pecho-pie': {
    id: 'press-pecho-pie',
    equipment: 'barra-elasticos',
    cycleSec: 5.8,
    prop: { kind: 'bar-elastics', gripTarget: 'hands', anchor: 'floor-behind' },
    guideLandmark: 'handFront',
    start: buildStandingPose({
      hipX: 110,
      ankleBackX: 96,
      ankleFrontX: 124,
      armBack: { upper: 136, fore: 8 },
      armFront: { upper: 144, fore: 14 },
      core: 0.6,
    }),
    peak: buildStandingPose({
      hipX: 110,
      ankleBackX: 96,
      ankleFrontX: 124,
      armBack: { upper: -4, fore: -2 },
      armFront: { upper: 4, fore: 2 },
      core: 0.96,
    }),
  },

  // ================= BANDAS ELÁSTICAS =================
  'puente-gluteos-banda': {
    id: 'puente-gluteos-banda',
    equipment: 'bandas',
    cycleSec: 6.2,
    prop: { kind: 'band', placement: 'mini-knees' },
    guideLandmark: 'hip',
    start: buildBridgePose({ hipY: SUPINE_HIP_Y, core: 0.45 }),
    peak: buildBridgePose({ hipY: 115, core: 0.96 }),
  },

  'remo-sentado-banda': {
    id: 'remo-sentado-banda',
    equipment: 'bandas',
    cycleSec: 6.0,
    prop: { kind: 'band', placement: 'long-feet-to-hands' },
    guideLandmark: 'handFront',
    start: withLegsAndArms(
      { hip: { x: 90, y: SUPINE_HIP_Y }, torso: -90, head: -90, coreEngagement: 0.5 },
      { thigh: 1, shin: 2, foot: -84 },
      { thigh: 2, shin: 3, foot: -84 },
      { upper: 16, fore: 10 },
      { upper: 20, fore: 14 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 90, y: SUPINE_HIP_Y }, torso: -92, head: -90, coreEngagement: 0.95 },
      { thigh: 1, shin: 2, foot: -84 },
      { thigh: 2, shin: 3, foot: -84 },
      { upper: 136, fore: 14 },
      { upper: 144, fore: 18 }
    ),
  },

  'press-pallof-banda': {
    id: 'press-pallof-banda',
    equipment: 'bandas',
    cycleSec: 6.0,
    prop: { kind: 'band', placement: 'long-side-anchor-to-hands' },
    guideLandmark: 'handFront',
    start: buildStandingPose({
      hipX: 112,
      armBack: { upper: 122, fore: 8 },
      armFront: { upper: 128, fore: 12 },
      core: 0.65,
    }),
    peak: buildStandingPose({
      hipX: 112,
      armBack: { upper: 0, fore: 0 },
      armFront: { upper: 5, fore: 3 },
      core: 1.0,
    }),
  },

  'puente-isometrico-banda': {
    id: 'puente-isometrico-banda',
    equipment: 'bandas',
    cycleSec: 5.6,
    prop: { kind: 'band', placement: 'mini-knees' },
    guideLandmark: 'core',
    start: buildBridgePose({ hipY: 117, core: 0.82 }),
    peak: buildBridgePose({
      hipY: 114,
      kneeSpreadBackOffset: -2,
      kneeSpreadFrontOffset: 3,
      core: 1.0,
    }),
  },

  'clamshell-banda': {
    id: 'clamshell-banda',
    equipment: 'bandas',
    cycleSec: 5.8,
    prop: { kind: 'band', placement: 'mini-knees' },
    guideLandmark: 'kneeFront',
    start: (() => {
      const hip = { x: 112, y: SUPINE_HIP_Y };
      const torso = -175;
      return withLegsAndArms(
        { hip, torso, head: -168, coreEngagement: 0.55 },
        ikLeg(hip, { x: 156, y: 142 }, -1, 0),
        ikLeg(hip, { x: 157, y: 141 }, -1, 0),
        { upper: -174, fore: -135 },
        ikArm(hip, torso, { x: 96, y: 144 }, -1)
      );
    })(),
    peak: (() => {
      const hip = { x: 112, y: SUPINE_HIP_Y };
      const torso = -175;
      return withLegsAndArms(
        { hip, torso, head: -168, coreEngagement: 0.96 },
        ikLeg(hip, { x: 156, y: 142 }, -1, 0),
        { thigh: -66, shin: 48, foot: 5 },
        { upper: -174, fore: -135 },
        ikArm(hip, torso, { x: 96, y: 144 }, -1)
      );
    })(),
  },

  'elevacion-lateral-pierna': {
    id: 'elevacion-lateral-pierna',
    equipment: 'bandas',
    cycleSec: 6.0,
    prop: { kind: 'band', placement: 'mini-ankles' },
    guideLandmark: 'ankleFront',
    start: (() => {
      const hip = { x: 110, y: SUPINE_HIP_Y };
      const torso = -175;
      return withLegsAndArms(
        { hip, torso, head: -168, coreEngagement: 0.55 },
        ikLeg(hip, { x: 154, y: 143 }, -1, 0),
        { thigh: -2, shin: 0, foot: -80 },
        { upper: -174, fore: -135 },
        ikArm(hip, torso, { x: 94, y: 144 }, -1)
      );
    })(),
    peak: (() => {
      const hip = { x: 110, y: SUPINE_HIP_Y };
      const torso = -175;
      return withLegsAndArms(
        { hip, torso, head: -168, coreEngagement: 0.96 },
        ikLeg(hip, { x: 154, y: 143 }, -1, 0),
        { thigh: -38, shin: -36, foot: -115 },
        { upper: -174, fore: -135 },
        ikArm(hip, torso, { x: 94, y: 144 }, -1)
      );
    })(),
  },

  'band-pull-apart': {
    id: 'band-pull-apart',
    equipment: 'bandas',
    cycleSec: 5.8,
    prop: { kind: 'band', placement: 'long-hands-apart' },
    guideLandmark: 'handFront',
    start: (() => {
      const hip = { x: 120, y: 94 };
      return withLegsAndArms(
        { hip, torso: -90, head: -90, coreEngagement: 0.52, view: 'front' },
        ikLeg(hip, { x: 108, y: ANKLE_MAT_Y }, 1, 178),
        ikLeg(hip, { x: 132, y: ANKLE_MAT_Y }, -1, 2),
        { upper: 138, fore: 144 },
        { upper: 42, fore: 36 }
      );
    })(),
    peak: (() => {
      const hip = { x: 120, y: 94 };
      return withLegsAndArms(
        { hip, torso: -90, head: -90, coreEngagement: 0.94, view: 'front' },
        ikLeg(hip, { x: 108, y: ANKLE_MAT_Y }, 1, 178),
        ikLeg(hip, { x: 132, y: ANKLE_MAT_Y }, -1, 2),
        { upper: 178, fore: 176 },
        { upper: 2, fore: 4 }
      );
    })(),
  },

  'face-pull-banda': {
    id: 'face-pull-banda',
    equipment: 'bandas',
    cycleSec: 6.0,
    prop: { kind: 'band', placement: 'long-high-front-to-hands' },
    guideLandmark: 'handFront',
    start: buildStandingPose({
      hipX: 102,
      armBack: { upper: -8, fore: -4 },
      armFront: { upper: -2, fore: 0 },
      core: 0.54,
    }),
    peak: buildStandingPose({
      hipX: 102,
      torso: -92,
      armBack: { upper: 158, fore: -68 },
      armFront: { upper: 168, fore: -54 },
      core: 0.94,
    }),
  },

  'vuelos-laterales-banda': {
    id: 'vuelos-laterales-banda',
    equipment: 'bandas',
    cycleSec: 6.0,
    prop: { kind: 'band', placement: 'long-floor-under-feet-to-hands' },
    guideLandmark: 'handFront',
    start: (() => {
      const hip = { x: 120, y: 94 };
      return withLegsAndArms(
        { hip, torso: -90, head: -90, coreEngagement: 0.5, view: 'front' },
        ikLeg(hip, { x: 108, y: ANKLE_MAT_Y }, 1, 178),
        ikLeg(hip, { x: 132, y: ANKLE_MAT_Y }, -1, 2),
        { upper: 106, fore: 112 },
        { upper: 74, fore: 68 }
      );
    })(),
    peak: (() => {
      const hip = { x: 120, y: 94 };
      return withLegsAndArms(
        { hip, torso: -90, head: -90, coreEngagement: 0.94, view: 'front' },
        ikLeg(hip, { x: 108, y: ANKLE_MAT_Y }, 1, 178),
        ikLeg(hip, { x: 132, y: ANKLE_MAT_Y }, -1, 2),
        { upper: 176, fore: 168 },
        { upper: 4, fore: 12 }
      );
    })(),
  },

  'leg-circles-banda': {
    id: 'leg-circles-banda',
    equipment: 'bandas',
    cycleSec: 6.2,
    prop: { kind: 'band', placement: 'long-single-foot-to-hands' },
    guideLandmark: 'ankleFront',
    start: withLegsAndArms(
      { hip: { x: 114, y: SUPINE_HIP_Y }, torso: 180, head: 176, coreEngagement: 0.6 },
      { thigh: 1, shin: 2, foot: -80 },
      { thigh: -92, shin: -90, foot: -176 },
      { upper: -14, fore: -70 },
      { upper: -10, fore: -64 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 114, y: SUPINE_HIP_Y }, torso: 180, head: 176, coreEngagement: 0.95 },
      { thigh: 1, shin: 2, foot: -80 },
      { thigh: -52, shin: -50, foot: -136 },
      { upper: -16, fore: -54 },
      { upper: -12, fore: -48 }
    ),
  },

  'estiramiento-isquiotibiales': {
    id: 'estiramiento-isquiotibiales',
    equipment: 'bandas',
    cycleSec: 6.8,
    prop: { kind: 'band', placement: 'long-single-foot-to-hands' },
    guideLandmark: 'ankleFront',
    start: withLegsAndArms(
      { hip: { x: 116, y: SUPINE_HIP_Y }, torso: 180, head: 176, coreEngagement: 0.45 },
      { thigh: 1, shin: 2, foot: -80 },
      { thigh: -78, shin: -74, foot: -162 },
      { upper: -20, fore: -76 },
      { upper: -16, fore: -72 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 116, y: SUPINE_HIP_Y }, torso: 180, head: 176, coreEngagement: 0.8 },
      { thigh: 1, shin: 2, foot: -80 },
      { thigh: -104, shin: -102, foot: -188 },
      { upper: -34, fore: -88 },
      { upper: -30, fore: -84 }
    ),
  },

  'caminata-lateral-banda': {
    id: 'caminata-lateral-banda',
    equipment: 'bandas',
    cycleSec: 5.4,
    prop: { kind: 'band', placement: 'mini-knees' },
    guideLandmark: 'ankleFront',
    start: (() => {
      const hip = { x: 112, y: 103 };
      return withLegsAndArms(
        { hip, torso: -88, head: -88, coreEngagement: 0.58, view: 'front' },
        ikLeg(hip, { x: 100, y: ANKLE_MAT_Y }, 1, 178),
        ikLeg(hip, { x: 124, y: ANKLE_MAT_Y }, -1, 2),
        { upper: 120, fore: 42 },
        { upper: 60, fore: -142 }
      );
    })(),
    peak: (() => {
      const hip = { x: 126, y: 106 };
      return withLegsAndArms(
        { hip, torso: -88, head: -88, coreEngagement: 0.94, view: 'front' },
        ikLeg(hip, { x: 102, y: ANKLE_MAT_Y }, 1, 178),
        ikLeg(hip, { x: 152, y: ANKLE_MAT_Y }, -1, 2),
        { upper: 124, fore: 46 },
        { upper: 56, fore: -146 }
      );
    })(),
  },

  'patada-triceps-banda': {
    id: 'patada-triceps-banda',
    equipment: 'bandas',
    cycleSec: 5.8,
    prop: { kind: 'band', placement: 'long-floor-under-feet-to-hands' },
    guideLandmark: 'handFront',
    start: (() => {
      const hip = { x: 106, y: 100 };
      return withLegsAndArms(
        { hip, torso: -36, head: -34, coreEngagement: 0.58 },
        ikLeg(hip, { x: 120, y: ANKLE_MAT_Y }, -1, 0),
        ikLeg(hip, { x: 124, y: ANKLE_MAT_Y }, -1, 0),
        { upper: 152, fore: 74 },
        { upper: 156, fore: 78 }
      );
    })(),
    peak: (() => {
      const hip = { x: 106, y: 100 };
      return withLegsAndArms(
        { hip, torso: -36, head: -34, coreEngagement: 0.95 },
        ikLeg(hip, { x: 120, y: ANKLE_MAT_Y }, -1, 0),
        ikLeg(hip, { x: 124, y: ANKLE_MAT_Y }, -1, 0),
        { upper: 152, fore: 154 },
        { upper: 156, fore: 158 }
      );
    })(),
  },

  'puente-abduccion-banda': {
    id: 'puente-abduccion-banda',
    equipment: 'bandas',
    cycleSec: 6.2,
    prop: { kind: 'band', placement: 'mini-knees' },
    guideLandmark: 'hip',
    start: buildBridgePose({ hipY: SUPINE_HIP_Y, core: 0.48 }),
    peak: buildBridgePose({
      hipY: 114,
      kneeSpreadBackOffset: -3,
      kneeSpreadFrontOffset: 4,
      core: 0.98,
    }),
  },

  'curl-femoral-prono': {
    id: 'curl-femoral-prono',
    equipment: 'bandas',
    cycleSec: 6.0,
    prop: { kind: 'band', placement: 'mini-ankles' },
    guideLandmark: 'ankleFront',
    start: withLegsAndArms(
      { hip: { x: 118, y: PRONE_HIP_Y }, torso: -2, head: 4, coreEngagement: 0.55 },
      { thigh: 179, shin: 180, foot: 176 },
      { thigh: 178, shin: 176, foot: 174 },
      { upper: 6, fore: -6 },
      { upper: 8, fore: -4 }
    ),
    peak: withLegsAndArms(
      { hip: { x: 118, y: PRONE_HIP_Y }, torso: -2, head: 4, coreEngagement: 0.96 },
      { thigh: 179, shin: 180, foot: 176 },
      { thigh: 177, shin: -92, foot: -176 },
      { upper: 6, fore: -6 },
      { upper: 8, fore: -4 }
    ),
  },
};

export function getMotionSpec(animationId: AnimationId): ExerciseMotionSpec {
  return POSE_CATALOG[animationId] ?? POSE_CATALOG['roll-up-asistido'];
}
