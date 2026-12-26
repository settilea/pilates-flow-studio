import { motion, useMotionValueEvent, useTransform } from 'framer-motion';
import type { MotionValue } from 'framer-motion';
import { useState } from 'react';

export interface BreathingHaloProps {
  /** Valor cíclico 0 -> 1 -> 0 sincronizado con la transición de la figura */
  cyclePhase: MotionValue<number>;
  /** Delta acumulado 0 -> 2 (0..1 = esfuerzo/exhalar, 1..2 = retorno/inhalar) */
  breathCycleProgress: MotionValue<number>;
  paused?: boolean;
  visible?: boolean;
}

export function BreathingHalo({
  cyclePhase,
  breathCycleProgress,
  paused = false,
  visible = true,
}: BreathingHaloProps) {
  const [phaseLabel, setPhaseLabel] = useState<'exhale' | 'inhale'>('inhale');

  useMotionValueEvent(breathCycleProgress, 'change', (val) => {
    const next = val >= 0.15 && val <= 1.15 ? 'exhale' : 'inhale';
    setPhaseLabel((prev) => (prev === next ? prev : next));
  });

  const ringRadius = useTransform(cyclePhase, [0, 1], [11, 16]);
  const ringOpacity = useTransform(cyclePhase, [0, 1], [0.35, 0.85]);

  if (!visible) {
    return null;
  }

  return (
    <g className="motion-breathing-guide" data-prop="breathing-halo">
      <circle cx={28} cy={24} r={16} className="motion-breath-track" />
      <motion.circle
        cx={28}
        cy={24}
        r={ringRadius}
        opacity={ringOpacity}
        className="motion-breath-ring"
      />
      <text x={50} y={22} className="motion-breath-kicker">
        {paused ? 'PAUSA' : phaseLabel === 'exhale' ? 'EXHALÁ · ACTIVÁ CORE' : 'INHALÁ · CONTROLÁ'}
      </text>
      <text x={50} y={32} className="motion-breath-sub">
        Ritmo fluido 3s / 3s
      </text>
    </g>
  );
}
