export type AppTab = 'routines' | 'catalog' | 'builder' | 'history';

export interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  draftCount: number;
}

const TABS: readonly { id: AppTab; label: string; icon: string }[] = [
  { id: 'routines', label: 'Rutinas', icon: '🧘' },
  { id: 'catalog', label: 'Ejercicios', icon: '✨' },
  { id: 'builder', label: 'Armar', icon: '🛠️' },
  { id: 'history', label: 'Historial', icon: '📊' },
];

export function BottomNav({ activeTab, onSelectTab, draftCount }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Navegación principal">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            className={`bottom-nav-btn${isActive ? ' is-active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
            data-testid={`nav-tab-${tab.id}`}
            onClick={() => onSelectTab(tab.id)}
          >
            <span aria-hidden="true">{tab.icon}</span>
            <span>{tab.label}</span>
            {tab.id === 'builder' && draftCount > 0 ? (
              <span
                className="nav-badge"
                aria-label={`${draftCount} ejercicios en el editor`}
                data-testid="builder-draft-badge"
              >
                {draftCount}
              </span>
            ) : null}
          </button>
        );
      })}
    </nav>
  );
}
