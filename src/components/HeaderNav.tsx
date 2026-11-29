export type WorkspaceTab = "home" | "notes" | "vault";

interface HeaderNavProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  notesCount: number;
  vaultCount: number;
  formattedTime: string;
  timerRunning: boolean;
  onToggleTimer: () => void;
}

const NAV_TABS: { id: WorkspaceTab; label: string; icon: string }[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "notes", label: "Notes", icon: "description" },
  { id: "vault", label: "Interesting Questions", icon: "inventory_2" },
];

export function HeaderNav({
  activeTab,
  onSelectTab,
  notesCount,
  vaultCount,
  formattedTime,
  timerRunning,
  onToggleTimer,
}: HeaderNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
        {/* Brand Mark */}
        <button
          type="button"
          onClick={() => onSelectTab("home")}
          className="flex items-center gap-gutter-sm shrink-0 cursor-pointer text-left"
        >
          <div className="w-8 h-8 rounded bg-light-primary-container dark:bg-dark-primary-container border border-light-primary/40 dark:border-dark-primary/40 flex items-center justify-center text-light-on-primary-container dark:text-dark-on-primary-container">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              functions
            </span>
          </div>
          <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
            JEE Vault
          </span>
          <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            2028
          </span>
        </button>

        {/* Dedicated Section Tabs */}
        <nav aria-label="Workspace sections" className="hidden md:block">
          <div
            role="tablist"
            aria-label="Workspace sections"
            className="inline-flex items-center p-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant gap-gutter-xs"
          >
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              const badgeCount =
                tab.id === "notes"
                  ? notesCount
                  : tab.id === "vault"
                  ? vaultCount
                  : null;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onSelectTab(tab.id)}
                  className={
                    active
                      ? "inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-sm transition-colors duration-120 ease-out whitespace-nowrap shrink-0 cursor-pointer"
                      : "inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-sm transition-colors duration-120 ease-out whitespace-nowrap shrink-0 cursor-pointer"
                  }
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                  {badgeCount !== null && (
                    <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Right Controls: Focus Timer Pill + Quick Upload */}
        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={onToggleTimer}
            aria-label="Toggle focus timer"
            className="inline-flex items-center gap-gutter-sm px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-tertiary dark:hover:border-dark-tertiary transition-colors duration-120 ease-out cursor-pointer whitespace-nowrap shrink-0"
          >
            <span
              className={`w-2 h-2 rounded-full bg-gemini-blue ${
                timerRunning ? "animate-pulse" : ""
              }`}
            />
            <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formattedTime}
            </span>
            <span
              className="material-symbols-outlined text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
              aria-hidden="true"
            >
              {timerRunning ? "pause" : "play_arrow"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("notes")}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm transition-colors duration-120 ease-out hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              upload_file
            </span>
            <span className="hidden sm:inline">Quick Upload</span>
            <span className="sm:hidden">Upload</span>
          </button>
        </div>
      </div>

      {/* Mobile Section Tabs */}
      <div className="md:hidden border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg py-2 flex items-center gap-gutter-xs overflow-x-auto">
        {NAV_TABS.map((tab) => {
          const active = activeTab === tab.id;
          const badgeCount =
            tab.id === "notes"
              ? notesCount
              : tab.id === "vault"
              ? vaultCount
              : null;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={
                active
                  ? "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                  : "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
              }
            >
              <span>{tab.label}</span>
              {badgeCount !== null && (
                <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
}
