import { useEffect, useMemo, useRef, useState } from "react";
import type { SavedNoteItem, VaultQuestion } from "../types/vault";

export type WorkspaceTab = "home" | "notes" | "vault";

interface HeaderNavProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  notesCount: number;
  vaultCount: number;
  savedNotes: SavedNoteItem[];
  vaultQuestions: VaultQuestion[];
  onSelectNoteFromSearch: (noteId: string) => void;
  onSelectQuestionFromSearch: (question: VaultQuestion) => void;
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
  savedNotes,
  vaultQuestions,
  onSelectNoteFromSearch,
  onSelectQuestionFromSearch,
  formattedTime,
  timerRunning,
  onToggleTimer,
}: HeaderNavProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const desktopSearchRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchRef = useRef<HTMLDivElement | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchingNotes = useMemo(() => {
    if (!normalizedQuery) return savedNotes.slice(0, 4);
    return savedNotes
      .filter((item) =>
        `${item.fileName} ${item.subject} ${item.chapter} ${item.source} ${item.note}`
          .toLowerCase()
          .includes(normalizedQuery)
      )
      .slice(0, 5);
  }, [savedNotes, normalizedQuery]);

  const matchingQuestions = useMemo(() => {
    if (!normalizedQuery) return vaultQuestions.slice(0, 4);
    return vaultQuestions
      .filter((q) =>
        `${q.title} ${q.subject} ${q.chapter} ${q.source} ${q.tag} ${q.keyIdea}`
          .toLowerCase()
          .includes(normalizedQuery)
      )
      .slice(0, 5);
  }, [vaultQuestions, normalizedQuery]);

  const totalMatches = matchingNotes.length + matchingQuestions.length;
  const showDropdown = searchFocused;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = desktopSearchRef.current?.contains(target);
      const inMobile = mobileSearchRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setSearchFocused(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handlePickNote = (noteId: string) => {
    onSelectNoteFromSearch(noteId);
    setSearchFocused(false);
    setSearchQuery("");
  };

  const handlePickQuestion = (question: VaultQuestion) => {
    onSelectQuestionFromSearch(question);
    setSearchFocused(false);
    setSearchQuery("");
  };

  const renderSearchDropdown = () => {
    if (!showDropdown) return null;
    return (
      <div
        role="listbox"
        aria-label="Matching workspace files"
        className="absolute left-0 right-0 top-full mt-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant gemini-card-glow shadow-xl overflow-hidden z-50 max-h-80 overflow-y-auto"
      >
        {totalMatches === 0 ? (
          <div className="p-3 text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No files or questions matching &ldquo;{searchQuery.trim()}&rdquo;
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {matchingNotes.length > 0 && (
              <div className="p-1.5 flex flex-col gap-0.5">
                <span className="px-2 py-1 font-mono text-mono-sm text-light-primary dark:text-dark-primary">
                  Notes ({matchingNotes.length})
                </span>
                {matchingNotes.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    role="option"
                    onClick={() => handlePickNote(note.id)}
                    className="w-full px-2.5 py-2 rounded text-left hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <span
                      className="material-symbols-outlined text-body-md text-light-secondary dark:text-dark-secondary shrink-0"
                      aria-hidden="true"
                    >
                      {note.fileType === "image" ? "image" : "picture_as_pdf"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block font-label text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
                        {note.fileName}
                      </span>
                      <span className="block font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {note.subject} • {note.chapter}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {matchingQuestions.length > 0 && (
              <div className="p-1.5 flex flex-col gap-0.5">
                <span className="px-2 py-1 font-mono text-mono-sm text-light-tertiary dark:text-dark-tertiary">
                  Interesting Questions ({matchingQuestions.length})
                </span>
                {matchingQuestions.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    role="option"
                    onClick={() => handlePickQuestion(q)}
                    className="w-full px-2.5 py-2 rounded text-left hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <span
                      className="material-symbols-outlined text-body-md text-light-tertiary dark:text-dark-tertiary shrink-0"
                      aria-hidden="true"
                    >
                      inventory_2
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block font-label text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
                        {q.title}
                      </span>
                      <span className="block font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {q.subject} • {q.chapter} • {q.source}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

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
          <span className="hidden xl:inline-flex px-2 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            2028
          </span>
        </button>

        {/* Dedicated Section Tabs + Integrated File Search Bar */}
        <div className="hidden md:flex items-center gap-gutter-sm min-w-0">
          <nav aria-label="Workspace sections">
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

          {/* Desktop Tabs Search Bar */}
          <div ref={desktopSearchRef} className="hidden lg:block relative w-48 xl:w-64 shrink-0">
            <span
              className="material-symbols-outlined text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search files..."
              aria-label="Search files across Notes and Interesting Questions"
              className="w-full rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 pl-9 pr-7 focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear file search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                  close
                </span>
              </button>
            )}
            {renderSearchDropdown()}
          </div>
        </div>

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
            <span className="hidden xl:inline">Quick Upload</span>
            <span className="xl:hidden">Upload</span>
          </button>
        </div>
      </div>

      {/* Tablet / Mobile Section Tabs + File Search Row */}
      <div className="lg:hidden border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg py-2 flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="md:hidden flex items-center gap-gutter-xs overflow-x-auto">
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

        <div ref={mobileSearchRef} className="relative flex-1 min-w-[200px]">
          <span
            className="material-symbols-outlined text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchFocused(true);
            }}
            placeholder="Search notes & question files..."
            aria-label="Search files across Notes and Interesting Questions"
            className="w-full rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 pl-9 pr-7 focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear file search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                close
              </span>
            </button>
          )}
          {renderSearchDropdown()}
        </div>
      </div>
    </header>
  );
}
