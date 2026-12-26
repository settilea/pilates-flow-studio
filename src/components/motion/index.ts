export { ArticulatedFigure } from './ArticulatedFigure';
export { BreathingHalo } from './BreathingHalo';
export {
  EquipmentForegroundLayer,
  PilatesBarProp,
  ResistanceBandProp,
  StudioMatLayer,
} from './EquipmentPropsLayer';
export { MotionGuideLayer } from './MotionGuideLayer';
export { PilatesMotionFigure } from './PilatesMotionFigure';
export type { PilatesMotionFigureProps } from './PilatesMotionFigure';
export {
  angleBetweenPoints,
  computeLandmarks,
  interpolatePose,
  lerpAngle,
  MAT_TOP_Y,
  RIG_LENGTHS,
  shortestAngleDelta,
  solveTwoBoneIK,
} from './motionTypes';
export type {
  BandPlacementKind,
  ElasticAnchorKind,
  ExerciseMotionSpec,
  JointPose,
  PropConfig,
  RigLandmarks,
} from './motionTypes';
export { getMotionSpec, POSE_CATALOG } from './poseCatalog';
