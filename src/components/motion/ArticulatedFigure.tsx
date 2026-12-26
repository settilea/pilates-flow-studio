import { useMotionValueEvent } from 'framer-motion';
import type { MotionValue } from 'framer-motion';
import { useRef } from 'react';
import type { JointPose } from './motionTypes';
import { RIG_LENGTHS, shortestAngleDelta } from './motionTypes';

export interface ArticulatedFigureProps {
  poseMotion: MotionValue<JointPose>;
  initialPose: JointPose;
  isGhost?: boolean;
}

function relAngle(parentDeg: number, childDeg: number): number {
  return shortestAngleDelta(parentDeg, childDeg);
}

/**
 * Construye una cápsula anatómica cónica suave a lo largo del eje local +X:
 * de radio rStart en (0, 0) a radio rEnd en (length, 0), con leve curvatura muscular opcional.
 */
function taperedSegmentPath(
  length: number,
  rStart: number,
  rEnd: number,
  topCurve = 0,
  bottomCurve = 0
): string {
  const mid = (length * 0.48).toFixed(1);
  const L = length.toFixed(1);
  const rs = rStart.toFixed(1);
  const re = rEnd.toFixed(1);
  const cTop = (-rStart * 0.85 - topCurve).toFixed(1);
  const cBot = (rStart * 0.85 + bottomCurve).toFixed(1);

  return [
    `M 0 ${-rs}`,
    `Q ${mid} ${cTop} ${L} ${-re}`,
    `A ${re} ${re} 0 0 1 ${L} ${re}`,
    `Q ${mid} ${cBot} 0 ${rs}`,
    `A ${rs} ${rs} 0 0 1 0 ${-rs}`,
    'Z',
  ].join(' ');
}

function torsoSculptPath(arch: number, view: 'profile' | 'front'): string {
  const L = RIG_LENGTHS.torso;
  const mid = L * 0.52;
  if (view === 'front') {
    return [
      `M 0 -7.2`,
      `Q ${mid.toFixed(1)} ${(-9.5 + arch * 0.4).toFixed(1)} ${L} -9.2`,
      `A 5 9.2 0 0 1 ${L} 9.2`,
      `Q ${mid.toFixed(1)} ${(9.5 + arch * 0.4).toFixed(1)} 0 7.2`,
      `A 5 7.2 0 0 1 0 -7.2`,
      'Z',
    ].join(' ');
  }
  // En perfil: -Y es espalda/glúteo alto, +Y es abdomen/pecho
  const backCtrl = (-6.8 + arch * 0.65).toFixed(1);
  const chestCtrl = (8.8 + arch * 0.55).toFixed(1);
  return [
    `M -2 -6.8`,
    `Q ${mid.toFixed(1)} ${backCtrl} ${L} -6.2`,
    `A 4.5 6.8 0 0 1 ${L} 7.4`,
    `Q ${(L * 0.68).toFixed(1)} ${chestCtrl} 0 6.2`,
    `A 5.5 6.5 0 0 1 -2 -6.8`,
    'Z',
  ].join(' ');
}

function footSculptPath(): string {
  const L = RIG_LENGTHS.foot;
  return `M -2.2 -2.2 L ${L.toFixed(1)} -1.5 A 2 2 0 0 1 ${L.toFixed(1)} 2.5 L -2.2 2.8 A 2.4 2.4 0 0 1 -2.2 -2.2 Z`;
}

const THIGH_PATH = taperedSegmentPath(RIG_LENGTHS.thigh, 6.8, 4.4, 0.8, 1.2);
const SHIN_PATH = taperedSegmentPath(RIG_LENGTHS.shin, 4.4, 2.7, 1.4, 0.3);
const FOOT_PATH = footSculptPath();
const UPPER_ARM_PATH = taperedSegmentPath(RIG_LENGTHS.upperArm, 4.1, 3.2, 0.4, 0.4);
const FOREARM_PATH = taperedSegmentPath(RIG_LENGTHS.forearm, 3.2, 2.3, 0.3, 0.2);

function formatTransforms(p: JointPose) {
  const shoulderX = RIG_LENGTHS.torso - RIG_LENGTHS.shoulderInset;
  return {
    pelvis: `translate(${p.hipX.toFixed(2)}, ${p.hipY.toFixed(2)})`,
    torso: `rotate(${p.torso.toFixed(2)})`,
    torsoD: torsoSculptPath(p.spineArch ?? 0, p.view ?? 'profile'),
    head: `translate(${RIG_LENGTHS.torso}, 0) rotate(${relAngle(p.torso, p.head).toFixed(2)})`,
    shoulderBack: `translate(${shoulderX}, 0) rotate(${relAngle(p.torso, p.upperArmBack).toFixed(2)})`,
    elbowBack: `translate(${RIG_LENGTHS.upperArm}, 0) rotate(${relAngle(p.upperArmBack, p.forearmBack).toFixed(2)})`,
    shoulderFront: `translate(${shoulderX}, 0) rotate(${relAngle(p.torso, p.upperArmFront).toFixed(2)})`,
    elbowFront: `translate(${RIG_LENGTHS.upperArm}, 0) rotate(${relAngle(p.upperArmFront, p.forearmFront).toFixed(2)})`,
    hipBack: `rotate(${p.thighBack.toFixed(2)})`,
    kneeBack: `translate(${RIG_LENGTHS.thigh}, 0) rotate(${relAngle(p.thighBack, p.shinBack).toFixed(2)})`,
    ankleBack: `translate(${RIG_LENGTHS.shin}, 0) rotate(${relAngle(p.shinBack, p.footBack).toFixed(2)})`,
    hipFront: `rotate(${p.thighFront.toFixed(2)})`,
    kneeFront: `translate(${RIG_LENGTHS.thigh}, 0) rotate(${relAngle(p.thighFront, p.shinFront).toFixed(2)})`,
    ankleFront: `translate(${RIG_LENGTHS.shin}, 0) rotate(${relAngle(p.shinFront, p.footFront).toFixed(2)})`,
    coreOpacity: (0.2 + (p.coreEngagement ?? 0.5) * 0.55).toFixed(3),
  };
}

/**
 * Figura anatómica modular con articulaciones agrupadas (<g data-joint="...">)
 * animadas a 60fps mediante Framer Motion aplicando transformaciones SVG nativas reales.
 */
export function ArticulatedFigure({
  poseMotion,
  initialPose,
  isGhost = false,
}: ArticulatedFigureProps) {
  const pelvisRef = useRef<SVGGElement>(null);
  const torsoRef = useRef<SVGGElement>(null);
  const torsoPathRef = useRef<SVGPathElement>(null);
  const coreGlowRef = useRef<SVGEllipseElement>(null);
  const headRef = useRef<SVGGElement>(null);
  const shoulderBackRef = useRef<SVGGElement>(null);
  const elbowBackRef = useRef<SVGGElement>(null);
  const shoulderFrontRef = useRef<SVGGElement>(null);
  const elbowFrontRef = useRef<SVGGElement>(null);
  const hipBackRef = useRef<SVGGElement>(null);
  const kneeBackRef = useRef<SVGGElement>(null);
  const ankleBackRef = useRef<SVGGElement>(null);
  const hipFrontRef = useRef<SVGGElement>(null);
  const kneeFrontRef = useRef<SVGGElement>(null);
  const ankleFrontRef = useRef<SVGGElement>(null);

  useMotionValueEvent(poseMotion, 'change', (p) => {
    if (isGhost) return;
    const t = formatTransforms(p);
    pelvisRef.current?.setAttribute('transform', t.pelvis);
    torsoRef.current?.setAttribute('transform', t.torso);
    torsoPathRef.current?.setAttribute('d', t.torsoD);
    coreGlowRef.current?.setAttribute('opacity', t.coreOpacity);
    headRef.current?.setAttribute('transform', t.head);
    shoulderBackRef.current?.setAttribute('transform', t.shoulderBack);
    elbowBackRef.current?.setAttribute('transform', t.elbowBack);
    shoulderFrontRef.current?.setAttribute('transform', t.shoulderFront);
    elbowFrontRef.current?.setAttribute('transform', t.elbowFront);
    hipBackRef.current?.setAttribute('transform', t.hipBack);
    kneeBackRef.current?.setAttribute('transform', t.kneeBack);
    ankleBackRef.current?.setAttribute('transform', t.ankleBack);
    hipFrontRef.current?.setAttribute('transform', t.hipFront);
    kneeFrontRef.current?.setAttribute('transform', t.kneeFront);
    ankleFrontRef.current?.setAttribute('transform', t.ankleFront);
  });

  const init = formatTransforms(initialPose);
  const headCx = RIG_LENGTHS.neck + RIG_LENGTHS.headRadius * 0.78;
  const isFrontView = (initialPose.view ?? 'profile') === 'front';

  return (
    <g
      ref={pelvisRef}
      className={`motion-rig-pelvis${isGhost ? ' is-ghost' : ''}`}
      data-joint={isGhost ? undefined : 'pelvis'}
      transform={init.pelvis}
    >
      {/* 1. Cadena pierna trasera (muslo -> rodilla -> pantorrilla -> pie) */}
      <g
        ref={hipBackRef}
        className="motion-joint-group"
        data-joint={isGhost ? undefined : 'hip-back'}
        transform={init.hipBack}
      >
        <path d={THIGH_PATH} className="fig-legging-back" />
        <g
          ref={kneeBackRef}
          className="motion-joint-group"
          data-joint={isGhost ? undefined : 'knee-back'}
          transform={init.kneeBack}
        >
          <path d={SHIN_PATH} className="fig-legging-back" />
          <g
            ref={ankleBackRef}
            className="motion-joint-group"
            data-joint={isGhost ? undefined : 'ankle-back'}
            transform={init.ankleBack}
          >
            <path d={FOOT_PATH} className="fig-sock-back" />
          </g>
        </g>
      </g>

      {/* 2. Columna, top deportivo, Powerhouse, cabeza y brazos */}
      <g
        ref={torsoRef}
        className="motion-joint-group"
        data-joint={isGhost ? undefined : 'torso-spine'}
        transform={init.torso}
      >
        {/* Brazo trasero */}
        <g
          ref={shoulderBackRef}
          className="motion-joint-group"
          data-joint={isGhost ? undefined : 'shoulder-back'}
          transform={init.shoulderBack}
        >
          <path d={UPPER_ARM_PATH} className="fig-skin-back" />
          <g
            ref={elbowBackRef}
            className="motion-joint-group"
            data-joint={isGhost ? undefined : 'elbow-back'}
            transform={init.elbowBack}
          >
            <path d={FOREARM_PATH} className="fig-skin-back" />
            <circle cx={RIG_LENGTHS.forearm + 1.2} cy={0} r={3.1} className="fig-skin-back" />
          </g>
        </g>

        {/* Torso anatómico con top de Pilates */}
        <path ref={torsoPathRef} d={init.torsoD} className="fig-top-torso" />

        {/* Faja / Cintura alta de la calza y brillo del Powerhouse */}
        <ellipse cx={4} cy={0} rx={6.2} ry={6.8} className="fig-legging-waist" />
        {!isGhost ? (
          <ellipse
            ref={coreGlowRef}
            cx={RIG_LENGTHS.torso * 0.36}
            cy={1.2}
            rx={11}
            ry={6.5}
            opacity={init.coreOpacity}
            className="fig-powerhouse-glow"
          />
        ) : null}

        {/* Cuello, cabeza con perfil y rodete (indica claramente arriba/abajo/frente) */}
        <g
          ref={headRef}
          className="motion-joint-group"
          data-joint={isGhost ? undefined : 'neck-head'}
          transform={init.head}
        >
          <path
            d={`M -1 -2.8 L ${(RIG_LENGTHS.neck + 2).toFixed(1)} -2.5 L ${(RIG_LENGTHS.neck + 2).toFixed(1)} 2.5 L -1 2.8 Z`}
            className="fig-skin-front"
          />
          {/* Rodete de Pilates en la coronilla posterior (-Y en perfil, +X en frontal) */}
          <circle
            cx={isFrontView ? headCx + RIG_LENGTHS.headRadius + 2.4 : headCx + 3.2}
            cy={isFrontView ? 0 : -RIG_LENGTHS.headRadius - 2.0}
            r={3.8}
            className="fig-hair"
          />
          {/* Rostro / Cráneo */}
          <circle cx={headCx} cy={0} r={RIG_LENGTHS.headRadius} className="fig-skin-head" />
          {/* Cabello cubriendo coronilla (+X) y nuca (-Y), dejando el rostro (+Y) despejado */}
          {isFrontView ? (
            <path
              d={`M ${(headCx + 1.5).toFixed(1)} ${(-RIG_LENGTHS.headRadius).toFixed(1)} A ${RIG_LENGTHS.headRadius} ${RIG_LENGTHS.headRadius} 0 0 1 ${(headCx + 1.5).toFixed(1)} ${RIG_LENGTHS.headRadius.toFixed(1)} Q ${(headCx + 4.5).toFixed(1)} 0 ${(headCx + 1.5).toFixed(1)} ${(-RIG_LENGTHS.headRadius).toFixed(1)} Z`}
              className="fig-hair"
            />
          ) : (
            <>
              <path
                d={`M ${(headCx - RIG_LENGTHS.headRadius * 0.72).toFixed(1)} ${(-RIG_LENGTHS.headRadius * 0.68).toFixed(1)} A ${RIG_LENGTHS.headRadius} ${RIG_LENGTHS.headRadius} 0 0 1 ${(headCx + RIG_LENGTHS.headRadius * 0.84).toFixed(1)} ${(RIG_LENGTHS.headRadius * 0.52).toFixed(1)} Q ${(headCx + 2.2).toFixed(1)} -1.8 ${(headCx - RIG_LENGTHS.headRadius * 0.65).toFixed(1)} -1.5 Z`}
                className="fig-hair"
              />
              {/* Perfil sutil de nariz hacia +Y */}
              <path
                d={`M ${(headCx + 2.4).toFixed(1)} ${(RIG_LENGTHS.headRadius - 0.8).toFixed(1)} L ${(headCx + 0.2).toFixed(1)} ${(RIG_LENGTHS.headRadius + 1.5).toFixed(1)} L ${(headCx - 1.8).toFixed(1)} ${(RIG_LENGTHS.headRadius - 0.6).toFixed(1)}`}
                className="fig-skin-nose"
              />
            </>
          )}
        </g>

        {/* Brazo frontal */}
        <g
          ref={shoulderFrontRef}
          className="motion-joint-group"
          data-joint={isGhost ? undefined : 'shoulder-front'}
          transform={init.shoulderFront}
        >
          <circle cx={0} cy={0} r={4.3} className="fig-top-shoulder" />
          <path d={UPPER_ARM_PATH} className="fig-skin-front" />
          <g
            ref={elbowFrontRef}
            className="motion-joint-group"
            data-joint={isGhost ? undefined : 'elbow-front'}
            transform={init.elbowFront}
          >
            <path d={FOREARM_PATH} className="fig-skin-front" />
            <circle cx={RIG_LENGTHS.forearm + 1.4} cy={0} r={3.4} className="fig-skin-front" />
          </g>
        </g>
      </g>

      {/* 3. Cadera / Pelvis esculpida */}
      <circle cx={0} cy={0} r={7.2} className="fig-legging-pelvis" />

      {/* 4. Cadena pierna frontal (muslo -> rodilla -> pantorrilla -> pie) */}
      <g
        ref={hipFrontRef}
        className="motion-joint-group"
        data-joint={isGhost ? undefined : 'hip-front'}
        transform={init.hipFront}
      >
        <path d={THIGH_PATH} className="fig-legging-front" />
        <g
          ref={kneeFrontRef}
          className="motion-joint-group"
          data-joint={isGhost ? undefined : 'knee-front'}
          transform={init.kneeFront}
        >
          <circle cx={0} cy={0} r={4.2} className="fig-legging-joint" />
          <path d={SHIN_PATH} className="fig-legging-front" />
          <g
            ref={ankleFrontRef}
            className="motion-joint-group"
            data-joint={isGhost ? undefined : 'ankle-front'}
            transform={init.ankleFront}
          >
            <path d={FOOT_PATH} className="fig-sock-front" />
          </g>
        </g>
      </g>
    </g>
  );
}
