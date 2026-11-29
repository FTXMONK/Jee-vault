interface HeroSectionProps {
  formattedTime: string;
  doneCount: number;
  totalDailyGoal: number;
  streakDays: number;
  onJumpToUpload: () => void;
  onJumpToVault: () => void;
}

export function HeroSection({
  formattedTime,
  doneCount,
  totalDailyGoal,
  streakDays,
  onJumpToUpload,
  onJumpToVault,
}: HeroSectionProps) {
  return (
    <section
      id="hero"
      className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center pt-gutter-md pb-gutter-lg"
    >
      {/* Left Copy & CTAs */}
      <div className="lg:col-span-7 flex flex-col items-start gap-gutter-lg">
        {/* Pill Badge */}
        <div className="inline-flex items-center gap-gutter-sm px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <span
            role="status"
            aria-label="Active session"
            className="inline-block w-2 h-2 rounded-full bg-gemini-blue blue-dot-glow"
          />
          <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">
            JEE Main &amp; Advanced • 2028
          </span>
        </div>

        {/* Display Headline */}
        <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
          Your JEE Notes.{" "}
          <span className="underline decoration-gemini-blue decoration-4 underline-offset-8">
            Your Vault.
          </span>{" "}
          Zero Clutter.
        </h1>

        {/* Subheadline */}
        <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
          Drop multi-page PDFs or photos of handwritten coaching notes, save tricky
          problems straight into your personal Question Vault, and drill weak traps
          with rapid revision tools.
        </p>

        {/* CTA Row */}
        <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
          <button
            type="button"
            onClick={onJumpToUpload}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg transition-colors duration-120 ease-out hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              cloud_upload
            </span>
            <span>Upload Notes &amp; Vault</span>
          </button>

          <button
            type="button"
            onClick={onJumpToVault}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-lg transition-colors duration-120 ease-out hover:border-light-secondary dark:hover:border-dark-secondary hover:text-light-secondary dark:hover:text-dark-secondary cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              inventory_2
            </span>
            <span>Open Question Vault</span>
          </button>
        </div>
      </div>

      {/* Right-side Visual Cluster: Floating Dark Status Cards */}
      <div className="lg:col-span-5 flex flex-col gap-gutter-md">
        {/* Top Row: Mistakes fixed badge + Done today counter pill */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container border border-light-tertiary/30 dark:border-dark-tertiary/30">
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              check_circle
            </span>
            <span className="font-mono text-mono-sm">Mistakes fixed.</span>
          </div>

          <div className="inline-flex items-center gap-gutter-sm px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Done today
            </span>
            <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
              {doneCount}/{totalDailyGoal}
            </span>
          </div>
        </div>

        {/* Middle Row: Focus Block + Vault Streak */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <article className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant gemini-card-glow flex flex-col justify-between gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Focus Block
              </span>
              <span className="w-2 h-2 rounded-full bg-gemini-blue" />
            </header>
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <span className="font-mono text-mono-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {formattedTime}
              </span>
              <span className="font-mono text-mono-sm text-light-tertiary dark:text-dark-tertiary">
                DEEP WORK
              </span>
            </div>
          </article>

          <article className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant gemini-card-glow flex flex-col justify-between gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Vault Streak
              </span>
              <span
                className="material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary"
                aria-hidden="true"
              >
                local_fire_department
              </span>
            </header>
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <span className="font-mono text-mono-lg text-light-primary dark:text-dark-primary tabular-nums">
                +{streakDays}
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                DAYS
              </span>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
