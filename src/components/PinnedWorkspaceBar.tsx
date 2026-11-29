import type { ExamTarget } from "../types/vault";

interface PinnedWorkspaceBarProps {
  uploadLabel: string;
  uploadCount: number;
  uploadBreakdown: string;
  exams: ExamTarget[];
  activeExamId: string;
  onSelectExam: (id: string) => void;
  formattedFocusTime: string;
  timerRunning: boolean;
  onToggleTimer: () => void;
}

export function PinnedWorkspaceBar({
  uploadLabel,
  uploadCount,
  uploadBreakdown,
  exams,
  activeExamId,
  onSelectExam,
  formattedFocusTime,
  timerRunning,
  onToggleTimer,
}: PinnedWorkspaceBarProps) {
  const activeExam = exams.find((e) => e.id === activeExamId) ?? exams[0];

  return (
    <div className="sticky top-[65px] z-20 rounded-md bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 backdrop-blur-sm border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 flex flex-wrap items-center justify-between gap-gutter-md gemini-card-glow">
      {/* Left: Uploaded Counter */}
      <div className="flex items-center gap-gutter-sm">
        <div className="w-8 h-8 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            cloud_done
          </span>
        </div>
        <div className="flex items-baseline gap-gutter-sm flex-wrap">
          <span className="font-mono text-mono-lg text-light-primary dark:text-dark-primary tabular-nums">
            {uploadCount}
          </span>
          <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
            {uploadLabel}
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {uploadBreakdown}
          </span>
        </div>
      </div>

      {/* Right: Active Exam Countdown + Live Focus Countdown */}
      <div className="flex flex-wrap items-center gap-gutter-sm">
        {activeExam && (
          <div className="inline-flex items-center gap-gutter-sm px-3 py-1.5 rounded bg-light-tertiary-container/40 dark:bg-dark-tertiary-container/40 border border-light-tertiary/60 dark:border-dark-tertiary/60">
            <span className="font-mono text-title-md text-light-tertiary dark:text-dark-tertiary tabular-nums">
              {activeExam.days}d
            </span>
            <select
              aria-label="Active exam countdown"
              value={activeExam.id}
              onChange={(e) => onSelectExam(e.target.value)}
              className="bg-transparent text-light-on-surface dark:text-dark-on-surface font-label text-label-sm focus:outline-none cursor-pointer"
            >
              {exams.map((exam) => (
                <option
                  key={exam.id}
                  value={exam.id}
                  className="bg-dark-surface-container text-dark-on-surface"
                >
                  {exam.name} ({exam.date})
                </option>
              ))}
            </select>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleTimer}
          aria-label="Toggle active focus countdown"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary cursor-pointer"
        >
          <span
            className={`w-2 h-2 rounded-full bg-gemini-blue ${
              timerRunning ? "animate-pulse" : ""
            }`}
          />
          <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formattedFocusTime}
          </span>
          <span
            className="material-symbols-outlined text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
            aria-hidden="true"
          >
            {timerRunning ? "pause" : "play_arrow"}
          </span>
        </button>
      </div>
    </div>
  );
}
