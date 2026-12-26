import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../App';

describe('Flujo integral de Pilates Flow Studio', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('permite modificar y guardar una rutina predeterminada y restaurar la original', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Verifica que está la Rutina 1 predeterminada
    expect(screen.getByText('Rutina 1: Pilates Flow Clásico')).toBeInTheDocument();

    // Clic en Editar sobre la Rutina 1 predeterminada
    await user.click(screen.getByTestId('edit-routine-pilates-01-flow-clasico'));

    // Estamos en el editor con el banner de rutina predeterminada
    expect(screen.getByTestId('prebuilt-edit-banner')).toBeInTheDocument();

    const nameInput = screen.getByLabelText('Nombre de la rutina');
    await user.clear(nameInput);
    await user.type(nameInput, 'Rutina 1: Mi Flow Matutino Editado');

    // Agregamos un ejercicio extra desde el selector (Cat-Cow)
    await user.click(screen.getByTestId('builder-add-cat-cow'));

    // Guardamos cambios directamente sobre la rutina predeterminada
    await user.click(screen.getByTestId('builder-save-btn'));

    // Volvemos a la vista de rutinas y vemos el cambio guardado + etiqueta Editada
    expect(screen.getByText('Rutina 1: Mi Flow Matutino Editado')).toBeInTheDocument();
    expect(
      screen.getByTestId('routine-modified-pilates-01-flow-clasico')
    ).toHaveTextContent('Editada');

    // Restaurar original devuelve la rutina del .md intacta
    await user.click(screen.getByTestId('restore-routine-pilates-01-flow-clasico'));
    expect(screen.getByText('Rutina 1: Pilates Flow Clásico')).toBeInTheDocument();
  });

  it('filtra ejercicios por equipamiento y ejecuta el entrenador en vivo hasta guardar historial', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Ir al catálogo de ejercicios y filtrar por Barra + Elásticos
    await user.click(screen.getByTestId('nav-tab-catalog'));
    await user.click(screen.getByTestId('filter-eq-barra-elasticos'));
    expect(
      screen.getByText('Prensa de piernas acostada (Footwork Reformer)')
    ).toBeInTheDocument();

    // Crear una rutina rápida de 1 ejercicio y 1 ronda para entrenarla
    await user.click(screen.getByTestId('add-exercise-footwork-reformer'));
    await user.click(screen.getByTestId('nav-tab-builder'));

    const nameInput = screen.getByLabelText('Nombre de la rutina');
    await user.type(nameInput, 'Express Reformer');

    const roundsInput = screen.getByLabelText('Rondas');
    await user.clear(roundsInput);
    await user.type(roundsInput, '1');

    await user.click(screen.getByTestId('builder-save-and-start-btn'));

    // Arranca en fase prep y muestra animación articulada
    expect(screen.getByTestId('workout-runner')).toHaveAttribute('data-phase', 'prep');
    expect(screen.getByTestId('upcoming-exercise-animation')).toBeInTheDocument();

    // Saltamos prep -> work -> completed
    await user.click(screen.getByTestId('runner-next-btn'));
    expect(screen.getByTestId('workout-runner')).toHaveAttribute('data-phase', 'work');
    expect(screen.getByTestId('active-exercise-animation')).toBeInTheDocument();

    await user.click(screen.getByTestId('runner-next-btn'));
    expect(screen.getByTestId('runner-completed')).toBeInTheDocument();

    // Volver y revisar historial
    await user.click(screen.getByTestId('runner-back-to-routines-btn'));
    await user.click(screen.getByTestId('nav-tab-history'));
    expect(screen.getByTestId('history-total-sessions')).toHaveTextContent('1');
    expect(screen.getByText('Express Reformer')).toBeInTheDocument();
  });
});
