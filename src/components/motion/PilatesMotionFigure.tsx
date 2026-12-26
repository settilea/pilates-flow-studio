import { animate, motion, useMotionValue } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { getEquipmentMeta } from '../../data/categories';
import type { Exercise } from '../../types/workout';
import { ArticulatedFigure } from './ArticulatedFigure';
import { BreathingHalo } from './BreathingHalo';
import { EquipmentForegroundLayer, StudioMatLayer } from './EquipmentPropsLayer';
import { MotionGuideLayer } from './MotionGuideLayer';
import type { JointPose } from './motionTypes';
import { interpolatePose } from './motionTypes';
import { getMotionSpec } from './poseCatalog';

export interface PilatesMotionFigureProps {
  exercise: Exercise;
  paused?: boolean;
  variant?: 'work' | 'rest' | 'catalog';
  showBreathing?: boolean;
  className?: string;
  testId?: string;
}

function easeInOutSine(x: number): number {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

/**
 * Escenario visual modular de Pilates con Framer Motion y SVGs anatómicos articulados (<g>).
 * - Incluye silueta guía traslúcida de la postura pico + flecha curva de dirección.
 * - Interpola suavemente todas las articulaciones al cambiar de un ejercicio a otro (0.45s).
 * - Anima el ciclo respiratorio continuo de 3s ida / 3s vuelta con contacto real en colchoneta.
 */
export function PilatesMotionFigure({
  exercise,
  paused = false,
  variant = 'work',
  showBreathing = true,
  className = '',
  testId = 'exercise-animation',
}: PilatesMotionFigureProps) {
  const spec = getMotionSpec(exercise.animationId);
  const equipmentMeta = getEquipmentMeta(exercise.equipment);

  const poseMotion = useMotionValue<JointPose>(spec.start);
  const ghostMotion = useMotionValue<JointPose>(spec.peak);
  const cyclePhase = useMotionValue<number>(0);
  const breathCycleProgress = useMotionValue<number>(0);
  const currentPoseRef = useRef<JointPose>(spec.start);
  const prevAnimIdRef = useRef<string>(exercise.animationId);
  const loopPhaseOffsetRef = useRef<number>(0);

  useEffect(() => {
    ghostMotion.set(spec.peak);
  }, [spec.peak, ghostMotion]);

  useEffect(() => {
    const isPoseSwitch = prevAnimIdRef.current !== exercise.animationId;
    prevAnimIdRef.current = exercise.animationId;

    let cancelled = false;
    let stopActiveAnimation: (() => void) | null = null;

    const startBreathingLoop = () => {
      if (cancelled || paused) {
        return;
      }

      const startOffset = loopPhaseOffsetRef.current % 2;
      const controls = animate(startOffset, startOffset + 2, {
        duration: spec.cycleSec,
        ease: 'linear',
        repeat: Infinity,
        onUpdate: (rawVal) => {
          const wrapped = rawVal % 2;
          loopPhaseOffsetRef.current = wrapped;
          breathCycleProgress.set(wrapped);

          const triangle = wrapped <= 1 ? wrapped : 2 - wrapped;
          const smoothT = easeInOutSine(triangle);
          cyclePhase.set(smoothT);

          const nextPose = interpolatePose(spec.start, spec.peak, smoothT);
          currentPoseRef.current = nextPose;
          poseMotion.set(nextPose);
        },
      });

      stopActiveAnimation = () => controls.stop();
    };

    if (isPoseSwitch) {
      loopPhaseOffsetRef.current = 0;
      const fromPose = currentPoseRef.current;
      const targetStart = spec.start;

      const transitionControls = animate(0, 1, {
        duration: 0.45,
        ease: [0.22, 1, 0.36, 1],
        onUpdate: (t) => {
          const blended = interpolatePose(fromPose, targetStart, t);
          currentPoseRef.current = blended;
          poseMotion.set(blended);
          cyclePhase.set(0);
          breathCycleProgress.set(0);
        },
        onComplete: () => {
          startBreathingLoop();
        },
      });

      stopActiveAnimation = () => transitionControls.stop();
    } else if (!paused) {
      startBreathingLoop();
    } else {
      // Si se monta directamente en pausa, mostrar una postura intermedia expresiva
      const previewPose = interpolatePose(spec.start, spec.peak, 0.65);
      currentPoseRef.current = previewPose;
      poseMotion.set(previewPose);
    }

    return () => {
      cancelled = true;
      stopActiveAnimation?.();
    };
  }, [exercise.animationId, paused, spec, poseMotion, cyclePhase, breathCycleProgress]);

  const frameClasses = [
    'pilates-motion-stage',
    `is-eq-${exercise.equipment}`,
    variant === 'rest' ? 'is-rest-preview' : '',
    variant === 'catalog' ? 'is-catalog-preview' : '',
    paused ? 'is-paused' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const showWall = spec.prop.kind === 'none' && Boolean(spec.prop.showWall);

  return (
    <motion.div
      className={frameClasses}
      data-testid={testId}
      data-animation-id={exercise.animationId}
      data-exercise-id={exercise.id}
      data-equipment={exercise.equipment}
      data-paused={paused ? 'true' : 'false'}
      initial={{ opacity: 0.92 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
    >
      <div className="pilates-motion-badge-overlay" aria-hidden="true">
        <span
          className="pilates-motion-eq-pill"
          style={{ color: `var(${equipmentMeta.colorToken})` }}
        >
          {equipmentMeta.shortLabel}
        </span>
      </div>

      <svg
        className="pilates-motion-svg"
        viewBox="12 6 216 158"
        role="img"
        aria-label={`Animación articulada de ${exercise.name}`}
      >
        <BreathingHalo
          cyclePhase={cyclePhase}
          breathCycleProgress={breathCycleProgress}
          paused={paused}
          visible={showBreathing && variant !== 'rest'}
        />

        <StudioMatLayer showWall={showWall} />

        {/* Silueta guía traslúcida (postura objetivo / rango de movimiento) */}
        <ArticulatedFigure
          poseMotion={ghostMotion}
          initialPose={spec.peak}
          isGhost={true}
        />

        {/* Flecha curva de dirección de movimiento o halo de isometría */}
        <MotionGuideLayer spec={spec} />

        {/* Figura principal animada con articulaciones <g> */}
        <ArticulatedFigure
          poseMotion={poseMotion}
          initialPose={spec.start}
          isGhost={false}
        />

        {/* Accesorios modulares sincronizados (Barra, Elásticos, Bandas) */}
        <EquipmentForegroundLayer
          poseMotion={poseMotion}
          initialPose={spec.start}
          prop={spec.prop}
        />
      </svg>
    </motion.div>
  );
}
