import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EXERCISE_MAP } from '../../../data/exercises';
import { PilatesMotionFigure } from '../PilatesMotionFigure';

describe('PilatesMotionFigure — sistema modular SVG + Framer Motion', () => {
  it('aplica atributos SVG transform reales en cada grupo <g data-joint=...> evitando colapso en (0,0)', () => {
    const rollUp = EXERCISE_MAP.get('roll-up-asistido')!;
    const { container } = render(<PilatesMotionFigure exercise={rollUp} testId="anim-rollup" />);

    expect(screen.getByTestId('anim-rollup')).toHaveAttribute('data-equipment', 'barra');

    const pelvis = container.querySelector('g[data-joint="pelvis"]');
    expect(pelvis).not.toBeNull();
    expect(pelvis?.getAttribute('transform')).toContain('translate(110.00, 141.20)');

    const expectedJoints = [
      'pelvis',
      'torso-spine',
      'neck-head',
      'shoulder-back',
      'elbow-back',
      'shoulder-front',
      'elbow-front',
      'hip-back',
      'knee-back',
      'ankle-back',
      'hip-front',
      'knee-front',
      'ankle-front',
    ];

    for (const joint of expectedJoints) {
      const node = container.querySelector(`g[data-joint="${joint}"]`);
      expect(node).not.toBeNull();
      expect(node?.getAttribute('transform')).toBeTruthy();
    }

    expect(container.querySelector('g[data-prop="pilates-bar"]')).not.toBeNull();
    expect(container.querySelector('g[data-prop="motion-guide-arrow"]')).not.toBeNull();
    expect(container.querySelector('g.motion-rig-pelvis.is-ghost')).not.toBeNull();
  });

  it('renderiza cables elásticos para barra + elásticos y mini-banda para Puente de glúteos', () => {
    const squatElastics = EXERCISE_MAP.get('sentadilla-barra-elasticos')!;
    const bridgeBand = EXERCISE_MAP.get('puente-gluteos-banda')!;

    const { container, rerender } = render(
      <PilatesMotionFigure exercise={squatElastics} testId="anim-dynamic" />
    );
    expect(container.querySelector('g[data-prop="pilates-bar-elastics"]')).not.toBeNull();
    expect(container.querySelector('g[data-prop="elastic-cables"]')).not.toBeNull();

    rerender(<PilatesMotionFigure exercise={bridgeBand} paused={true} testId="anim-dynamic" />);
    expect(screen.getByTestId('anim-dynamic')).toHaveAttribute('data-paused', 'true');
    expect(container.querySelector('g[data-prop="resistance-band"]')).not.toBeNull();
  });
});
