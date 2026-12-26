import { useCallback, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import type { AppTab } from './components/BottomNav';
import { CatalogView } from './components/CatalogView';
import { HistoryView } from './components/HistoryView';
import { RoutineBuilderView } from './components/RoutineBuilderView';
import { RoutinesView } from './components/RoutinesView';
import { WorkoutRunnerView } from './components/WorkoutRunnerView';
import { useRoutines } from './hooks/useRoutines';
import { audioCueService } from './services/audioCue';
import {
  addWorkoutHistoryEntry,
  clearWorkoutHistory,
  deleteWorkoutHistoryEntry,
  loadWorkoutHistory,
} from './services/historyStorage';
import { loadPreferences, savePreferences } from './services/storage';
import type { WorkoutHistoryEntry } from './types/history';
import type { AppPreferences, AudioCueMode, Routine } from './types/workout';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('routines');
  const [activeWorkoutRoutine, setActiveWorkoutRoutine] = useState<Routine | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutHistoryEntry[]>(() =>
    loadWorkoutHistory()
  );

  const {
    prebuiltRoutines,
    customRoutines,
    draft,
    setDraft,
    addExerciseToDraft,
    resetDraft,
    startEditRoutine,
    saveDraftAsRoutine,
    restorePrebuiltRoutine,
    deleteCustomRoutine,
    duplicateRoutine,
  } = useRoutines();

  const updatePreferences = useCallback((next: AppPreferences) => {
    setPreferences(next);
    savePreferences(next);
  }, []);

  const handleSelectAudioMode = useCallback(
    (mode: AudioCueMode) => {
      if (mode === 'web-audio-mixed') {
        audioCueService.unlock('web-audio-mixed');
      }
      updatePreferences({
        ...preferences,
        audioCueMode: mode,
      });
    },
    [preferences, updatePreferences]
  );

  const handleStartRoutine = useCallback(
    (routine: Routine) => {
      audioCueService.unlock(preferences.audioCueMode);
      setActiveWorkoutRoutine(routine);
    },
    [preferences.audioCueMode]
  );

  const handleExitWorkout = useCallback(() => {
    setActiveWorkoutRoutine(null);
  }, []);

  const handleWorkoutCompleted = useCallback((entry: WorkoutHistoryEntry) => {
    setWorkoutHistory(addWorkoutHistoryEntry(entry));
  }, []);

  const handleDeleteHistoryEntry = useCallback((id: string) => {
    setWorkoutHistory(deleteWorkoutHistoryEntry(id));
  }, []);

  const handleClearHistory = useCallback(() => {
    setWorkoutHistory(clearWorkoutHistory());
  }, []);

  const handleEditRoutine = useCallback(
    (routine: Routine) => {
      startEditRoutine(routine);
      setActiveTab('builder');
    },
    [startEditRoutine]
  );

  const handleCreateNew = useCallback(() => {
    resetDraft();
    setActiveTab('builder');
  }, [resetDraft]);

  const handleSavedNavigate = useCallback((routine: Routine, startImmediately: boolean) => {
    if (startImmediately) {
      setActiveWorkoutRoutine(routine);
      return;
    }
    setActiveTab('routines');
  }, []);

  if (activeWorkoutRoutine) {
    return (
      <WorkoutRunnerView
        routine={activeWorkoutRoutine}
        preferences={preferences}
        onChangeAudioMode={handleSelectAudioMode}
        onExit={handleExitWorkout}
        onWorkoutCompleted={handleWorkoutCompleted}
      />
    );
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-lockup">
          <div className="brand-badge" aria-hidden="true">
            FLOW
          </div>
          <div className="brand-copy">
            <div className="brand-title-row">
              <h1 className="brand-title">Pilates Flow Studio</h1>
              <span className="studio-badge">Barra · Bandas · Mat</span>
            </div>
            <p className="brand-subtitle">Control, respiración costal y música libre</p>
          </div>
        </div>
        <span className="pill" aria-label={`Modo de audio actual: ${preferences.audioCueMode}`}>
          {preferences.audioCueMode === 'web-audio-mixed'
            ? '🔔 Campana'
            : preferences.audioCueMode === 'vibration-only'
              ? '📳 Vibración'
              : '🔇 Silencio'}
        </span>
      </header>

      <main>
        {activeTab === 'routines' ? (
          <RoutinesView
            prebuiltRoutines={prebuiltRoutines}
            customRoutines={customRoutines}
            preferences={preferences}
            onUpdatePreferences={updatePreferences}
            onSelectAudioMode={handleSelectAudioMode}
            onStartRoutine={handleStartRoutine}
            onEditRoutine={handleEditRoutine}
            onDuplicateRoutine={duplicateRoutine}
            onRestorePrebuiltRoutine={restorePrebuiltRoutine}
            onDeleteRoutine={deleteCustomRoutine}
            onCreateNew={handleCreateNew}
          />
        ) : null}

        {activeTab === 'catalog' ? (
          <CatalogView
            onAddToBuilder={addExerciseToDraft}
            onGoToBuilder={() => setActiveTab('builder')}
            draftCount={draft.items.length}
          />
        ) : null}

        {activeTab === 'builder' ? (
          <RoutineBuilderView
            draft={draft}
            setDraft={setDraft}
            onAddExercise={addExerciseToDraft}
            onResetDraft={resetDraft}
            onSaveDraft={saveDraftAsRoutine}
            onSavedNavigate={handleSavedNavigate}
            onUnlockAudio={() => audioCueService.unlock(preferences.audioCueMode)}
          />
        ) : null}

        {activeTab === 'history' ? (
          <HistoryView
            entries={workoutHistory}
            onDeleteEntry={handleDeleteHistoryEntry}
            onClearAll={handleClearHistory}
            onGoToRoutines={() => setActiveTab('routines')}
          />
        ) : null}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        draftCount={draft.items.length}
      />
    </div>
  );
}

export default App;
