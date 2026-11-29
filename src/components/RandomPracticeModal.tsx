import { useEffect, useState } from "react";
import { SUBJECT_SHORT_CODE } from "../data/initialData";
import type { VaultQuestion } from "../types/vault";
import { ResilientImage } from "./ResilientImage";

interface RandomPracticeModalProps {
  isOpen: boolean;
  question: VaultQuestion | null;
  onClose: () => void;
  onNextRandom: () => void;
  onToggleStatus: (id: string) => void;
}

export function RandomPracticeModal({
  isOpen,
  question,
  onClose,
  onNextRandom,
  onToggleStatus,
}: RandomPracticeModalProps) {
  const [revealIdea, setRevealIdea] = useState(true);
  const [geminiHint, setGeminiHint] = useState<string | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState<string | null>(null);

  useEffect(() => {
    setGeminiHint(null);
    setHintError(null);
    setRevealIdea(true);
  }, [question?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !question) return null;

  const handleAskHint = async () => {
    setHintLoading(true);
    setHintError(null);
    try {
      const res = await fetch("/api/gemini/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: question.title,
          subject: question.subject,
          chapter: question.chapter,
          keyIdea: question.keyIdea,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to fetch Gemini hint.");
      }
      setGeminiHint(data.hint);
    } catch (err: unknown) {
      setHintError(
        err instanceof Error ? err.message : "Unable to fetch Gemini hint."
      );
    } finally {
      setHintLoading(false);
    }
  };

  const isMastered = question.status === "Mastered";

  return (
    <div
      className="fixed inset-0 z-40 bg-dark-surface/85 flex items-center justify-center p-gutter-lg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="practice-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-w-xl w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md gemini-card-glow max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary">
              RANDOM VAULT DRILL
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {SUBJECT_SHORT_CODE[question.subject]} • {question.source}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close practice modal"
            className="w-8 h-8 rounded border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <ResilientImage
          src={question.imageUrl}
          alt={question.imageAlt}
          fallbackLabel={question.chapter}
          className="w-full h-48 object-cover rounded border border-light-outline-variant dark:border-dark-outline-variant"
        />

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary">
            {question.chapter} • {question.tag}
          </span>
          <h3
            id="practice-modal-title"
            className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
          >
            {question.title}
          </h3>
        </div>

        {revealIdea ? (
          <div className="p-3 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center justify-between gap-gutter-sm mb-1">
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                Key Idea / Solution
              </span>
              <button
                type="button"
                onClick={() => setRevealIdea(false)}
                className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline cursor-pointer"
              >
                Hide
              </button>
            </div>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {question.keyIdea}
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setRevealIdea(true)}
            className="w-full py-2.5 rounded border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
          >
            Reveal Key Idea / Solution
          </button>
        )}

        {geminiHint && (
          <div className="p-3 rounded bg-light-secondary-container/40 dark:bg-dark-secondary-container/40 border border-light-secondary/40 dark:border-dark-secondary/40 text-body-sm text-light-on-surface dark:text-dark-on-surface">
            <span className="block font-mono text-mono-sm text-gemini-blue mb-1">
              GEMINI STEP-1 NUDGE
            </span>
            {geminiHint}
          </div>
        )}

        {hintError && (
          <div
            role="alert"
            className="p-3 rounded bg-light-error-container/60 dark:bg-dark-error-container/60 text-body-sm text-light-on-error-container dark:text-dark-on-error-container"
          >
            {hintError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm">
          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={() => onToggleStatus(question.id)}
              className={
                isMastered
                  ? "inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-label text-label-sm cursor-pointer"
                  : "inline-flex items-center gap-1.5 px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-sm cursor-pointer"
              }
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                {isMastered ? "verified" : "check_circle"}
              </span>
              <span>{isMastered ? "Mastered" : "Mark Mastered"}</span>
            </button>

            <button
              type="button"
              disabled={hintLoading}
              onClick={handleAskHint}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border border-light-secondary/40 dark:border-dark-secondary/40 font-label text-label-sm cursor-pointer disabled:opacity-60"
            >
              <span
                className="material-symbols-outlined text-body-md text-gemini-blue"
                aria-hidden="true"
              >
                auto_awesome
              </span>
              <span>{hintLoading ? "Thinking..." : "Gemini Hint"}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onNextRandom}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer hover:opacity-90"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              shuffle
            </span>
            <span>Next Random Question</span>
          </button>
        </div>
      </div>
    </div>
  );
}
