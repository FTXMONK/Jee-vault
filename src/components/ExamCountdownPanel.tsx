import { useState } from "react";
import type { FormEvent } from "react";
import {
  addDaysToTodayIso,
  computeDaysUntil,
  formatShortExamDate,
} from "../data/initialData";
import type { ExamTarget } from "../types/vault";

interface ExamCountdownPanelProps {
  exams: ExamTarget[];
  activeExamId: string;
  onSelectExam: (id: string) => void;
  onUpdateExam: (id: string, targetIsoDate: string, dateLabel: string) => void;
  onAddExam: (name: string, targetIsoDate: string, dateLabel: string) => void;
  onDeleteExam: (id: string) => void;
}

export function ExamCountdownPanel({
  exams,
  activeExamId,
  onSelectExam,
  onUpdateExam,
  onAddExam,
  onDeleteExam,
}: ExamCountdownPanelProps) {
  const [manageMode, setManageMode] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [editDays, setEditDays] = useState("");
  const [editIsoDate, setEditIsoDate] = useState("");
  const [editDateLabel, setEditDateLabel] = useState("");

  const [newName, setNewName] = useState("");
  const [newDays, setNewDays] = useState("");
  const [newIsoDate, setNewIsoDate] = useState("");

  const openRowUpdate = (exam: ExamTarget) => {
    setUpdatingId(exam.id);
    setEditDays(String(exam.days));
    setEditIsoDate(exam.targetIsoDate);
    setEditDateLabel(exam.date);
  };

  const handleEditDaysChange = (val: string) => {
    setEditDays(val);
    const parsed = parseInt(val, 10);
    if (Number.isFinite(parsed) && parsed >= 0) {
      const nextIso = addDaysToTodayIso(parsed);
      setEditIsoDate(nextIso);
      setEditDateLabel(formatShortExamDate(nextIso));
    }
  };

  const handleEditIsoChange = (iso: string) => {
    setEditIsoDate(iso);
    if (iso) {
      setEditDays(String(computeDaysUntil(iso)));
      setEditDateLabel(formatShortExamDate(iso));
    }
  };

  const handleRowUpdateSubmit = (e: FormEvent, exam: ExamTarget) => {
    e.preventDefault();
    const nextIso = editIsoDate || exam.targetIsoDate;
    const nextLabel = editDateLabel.trim() || formatShortExamDate(nextIso);
    onUpdateExam(exam.id, nextIso, nextLabel);
    setUpdatingId(null);
  };

  const handleNewDaysChange = (val: string) => {
    setNewDays(val);
    const parsed = parseInt(val, 10);
    if (Number.isFinite(parsed) && parsed >= 0) {
      setNewIsoDate(addDaysToTodayIso(parsed));
    }
  };

  const handleNewIsoChange = (iso: string) => {
    setNewIsoDate(iso);
    if (iso) {
      setNewDays(String(computeDaysUntil(iso)));
    }
  };

  const handleAddExamSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) return;
    const parsedDays = parseInt(newDays, 10);
    const targetIso =
      newIsoDate ||
      (Number.isFinite(parsedDays) ? addDaysToTodayIso(Math.max(0, parsedDays)) : "");
    if (!targetIso) return;
    onAddExam(trimmedName, targetIso, formatShortExamDate(targetIso));
    setNewName("");
    setNewDays("");
    setNewIsoDate("");
  };

  return (
    <section
      aria-labelledby="targeted-exams-heading"
      className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant"
    >
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <h2
            id="targeted-exams-heading"
            className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
          >
            My Targeted Exams
          </h2>
          <span className="font-mono text-mono-sm text-light-tertiary dark:text-dark-tertiary">
            {exams.length} TRACKED • AUTO-UPDATES DAILY
          </span>
        </div>

        <button
          type="button"
          onClick={() => setManageMode((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-secondary dark:hover:border-dark-secondary font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer"
        >
          <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
            {manageMode ? "check" : "edit"}
          </span>
          <span>{manageMode ? "Done" : "Edit"}</span>
        </button>
      </div>

      {manageMode && (
        <form
          onSubmit={handleAddExamSubmit}
          className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-secondary/40 dark:border-dark-secondary/40 flex flex-wrap items-center gap-gutter-sm"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Exam name (e.g., MHT-CET 2028)"
            aria-label="New exam name"
            className="flex-1 min-w-[180px] rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 px-3 focus:border-dark-secondary focus:outline-none"
          />
          <input
            type="date"
            value={newIsoDate}
            onChange={(e) => handleNewIsoChange(e.target.value)}
            aria-label="Target exam date"
            className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-mono text-mono-sm py-1.5 px-3 focus:border-dark-secondary focus:outline-none"
          />
          <input
            type="number"
            min={0}
            max={1500}
            value={newDays}
            onChange={(e) => handleNewDaysChange(e.target.value)}
            placeholder="Days"
            aria-label="Days left"
            className="w-24 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-mono text-mono-sm py-1.5 px-3 focus:border-dark-secondary focus:outline-none"
          />
          <button
            type="submit"
            className="px-gutter-md py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer hover:opacity-90"
          >
            Add Exam
          </button>
        </form>
      )}

      <div className="flex flex-col gap-gutter-sm">
        {exams.map((exam) => {
          const isActive = exam.id === activeExamId;
          const isUpdating = updatingId === exam.id;

          return (
            <div
              key={exam.id}
              className={`p-3 rounded-lg border transition-colors duration-120 ease-out flex flex-col gap-gutter-sm ${
                isActive
                  ? "bg-light-tertiary-container/35 dark:bg-dark-tertiary-container/35 border-light-tertiary dark:border-dark-tertiary gemini-card-glow"
                  : "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant hover:border-light-tertiary/50 dark:hover:border-dark-tertiary/50"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                <button
                  type="button"
                  onClick={() => onSelectExam(exam.id)}
                  className="flex items-center gap-gutter-md text-left flex-1 min-w-[220px] cursor-pointer"
                >
                  <div className="px-3 py-2 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-center min-w-[78px] shrink-0">
                    <span className="block font-mono text-headline-md text-light-tertiary dark:text-dark-tertiary tabular-nums leading-tight">
                      {exam.days}
                    </span>
                    <span className="block font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Days Left
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {exam.name}
                      </span>
                      {isActive && (
                        <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary">
                          • ACTIVE COUNTDOWN
                        </span>
                      )}
                    </div>
                    <span className="block font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      {exam.date}
                    </span>
                  </div>
                </button>

                <div className="flex items-center gap-gutter-xs shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      isUpdating ? setUpdatingId(null) : openRowUpdate(exam)
                    }
                    className="px-3 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-secondary dark:hover:border-dark-secondary font-label text-label-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                  >
                    {isUpdating ? "Cancel" : "Update"}
                  </button>
                  {manageMode && exams.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteExam(exam.id)}
                      aria-label={`Remove ${exam.name}`}
                      className="p-1.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error cursor-pointer"
                    >
                      <span
                        className="material-symbols-outlined text-body-md"
                        aria-hidden="true"
                      >
                        delete_outline
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {isUpdating && (
                <form
                  onSubmit={(e) => handleRowUpdateSubmit(e, exam)}
                  className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center gap-gutter-xs"
                >
                  <input
                    type="date"
                    value={editIsoDate}
                    onChange={(e) => handleEditIsoChange(e.target.value)}
                    aria-label="Target exam date"
                    className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-mono text-mono-sm py-1.5 px-2.5"
                  />
                  <input
                    type="number"
                    min={0}
                    max={1500}
                    value={editDays}
                    onChange={(e) => handleEditDaysChange(e.target.value)}
                    aria-label="Days left"
                    className="w-24 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-mono text-mono-sm py-1.5 px-2.5"
                  />
                  <input
                    type="text"
                    value={editDateLabel}
                    onChange={(e) => setEditDateLabel(e.target.value)}
                    aria-label="Display date label"
                    className="flex-1 min-w-[100px] rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-mono text-mono-sm py-1.5 px-2.5"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                  >
                    Save
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
