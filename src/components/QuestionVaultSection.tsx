import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  CHAPTER_OPTIONS,
  SOURCE_OPTIONS,
  SUBJECT_SHORT_CODE,
} from "../data/initialData";
import type {
  ExamTarget,
  RevisionStatus,
  SubjectFilter,
  SubjectName,
  TrapTag,
  VaultQuestion,
} from "../types/vault";
import { PinnedWorkspaceBar } from "./PinnedWorkspaceBar";
import { ResilientImage } from "./ResilientImage";

interface QuestionVaultSectionProps {
  questions: VaultQuestion[];
  totalCount: number;
  viewMode: "cards" | "list";
  onChangeViewMode: (mode: "cards" | "list") => void;
  filterSubject: SubjectFilter;
  onChangeFilterSubject: (subject: SubjectFilter) => void;
  filterTag: "All" | TrapTag;
  onChangeFilterTag: (tag: "All" | TrapTag) => void;
  filterStatus: "All" | RevisionStatus;
  onChangeFilterStatus: (status: "All" | RevisionStatus) => void;
  searchQuery: string;
  onChangeSearchQuery: (query: string) => void;
  onResetFilters: () => void;
  onToggleQuestionStatus: (id: string) => void;
  onDeleteQuestion: (id: string) => void;
  onUpdateQuestion: (updated: VaultQuestion) => void;
  onAddQuestion: (question: VaultQuestion) => void;
  onOpenRandomPractice: () => void;
  exams: ExamTarget[];
  activeExamId: string;
  onSelectExam: (id: string) => void;
  formattedTime: string;
  timerRunning: boolean;
  onToggleTimer: () => void;
}

function getTagBadgeClasses(tag: TrapTag): string {
  if (tag === "First-Principles Trap") {
    return "inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-mono text-mono-sm";
  }
  if (tag === "Multi-Concept") {
    return "inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-mono text-mono-sm";
  }
  return "inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-mono text-mono-sm";
}

function getSubjectAccentClasses(subject: VaultQuestion["subject"]): string {
  if (subject === "Chemistry") {
    return "font-mono text-mono-sm text-light-tertiary dark:text-dark-tertiary";
  }
  if (subject === "Mathematics") {
    return "font-mono text-mono-sm text-light-primary dark:text-dark-primary";
  }
  return "font-mono text-mono-sm text-light-secondary dark:text-dark-secondary";
}

export function QuestionVaultSection({
  questions,
  totalCount,
  viewMode,
  onChangeViewMode,
  filterSubject,
  onChangeFilterSubject,
  filterTag,
  onChangeFilterTag,
  filterStatus,
  onChangeFilterStatus,
  searchQuery,
  onChangeSearchQuery,
  onResetFilters,
  onToggleQuestionStatus,
  onDeleteQuestion,
  onUpdateQuestion,
  onAddQuestion,
  onOpenRandomPractice,
  exams,
  activeExamId,
  onSelectExam,
  formattedTime,
  timerRunning,
  onToggleTimer,
}: QuestionVaultSectionProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSubject, setNewSubject] = useState<SubjectName>("Physics");
  const [newChapter, setNewChapter] = useState(CHAPTER_OPTIONS.Physics[0]);
  const [newTag, setNewTag] = useState<TrapTag>("First-Principles Trap");
  const [newSource, setNewSource] = useState(SOURCE_OPTIONS[0]);
  const [newIdea, setNewIdea] = useState("");
  const [newSnippetUrl, setNewSnippetUrl] = useState(
    "/src/assets/images/vault_q_rotational_1795969110077.jpg"
  );
  const [newSnippetName, setNewSnippetName] = useState("Choose Picture");

  // Edit state for existing question cards
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSubject, setEditSubject] = useState<SubjectName>("Physics");
  const [editChapter, setEditChapter] = useState(CHAPTER_OPTIONS.Physics[0]);
  const [editTag, setEditTag] = useState<TrapTag>("First-Principles Trap");
  const [editSource, setEditSource] = useState(SOURCE_OPTIONS[0]);
  const [editIdea, setEditIdea] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");

  const handleSubjectSelect = (subj: SubjectName) => {
    setNewSubject(subj);
    setNewChapter(CHAPTER_OPTIONS[subj][0]);
  };

  const handleSnippetFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setNewSnippetUrl(reader.result);
        setNewSnippetName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateQuestion = (e: FormEvent) => {
    e.preventDefault();
    const title =
      newTitle.trim() || `${newChapter} — Custom Question`;
    const idea =
      newIdea.trim() ||
      "Review first-principles assumptions and limiting constraints.";

    onAddQuestion({
      id: `q-${Date.now()}`,
      title,
      subject: newSubject,
      chapter: newChapter,
      tag: newTag,
      status: "Revisit Soon",
      source: newSource,
      keyIdea: idea,
      imageUrl: newSnippetUrl,
      imageAlt: title,
    });

    setNewTitle("");
    setNewIdea("");
    setShowAddForm(false);
  };

  const startEditingQuestion = (q: VaultQuestion) => {
    setEditingId(q.id);
    setEditTitle(q.title);
    setEditSubject(q.subject);
    setEditChapter(q.chapter);
    setEditTag(q.tag);
    setEditSource(q.source);
    setEditIdea(q.keyIdea);
    setEditImageUrl(q.imageUrl);
  };

  const handleEditImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setEditImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEditedQuestion = (e: FormEvent, existing: VaultQuestion) => {
    e.preventDefault();
    onUpdateQuestion({
      ...existing,
      title: editTitle.trim() || existing.title,
      subject: editSubject,
      chapter: editChapter,
      tag: editTag,
      source: editSource.trim() || existing.source,
      keyIdea: editIdea.trim() || existing.keyIdea,
      imageUrl: editImageUrl || existing.imageUrl,
      imageAlt: editTitle.trim() || existing.imageAlt,
    });
    setEditingId(null);
  };

  const masteredTotal = questions.filter((q) => q.status === "Mastered").length;
  const breakdownLabel =
    questions.length === totalCount
      ? `(${masteredTotal} Mastered • ${Math.max(0, totalCount - masteredTotal)} Revisit)`
      : `(${questions.length} Matching Filter)`;

  return (
    <section id="question-vault" className="flex flex-col gap-gutter-lg">
      <PinnedWorkspaceBar
        uploadLabel="Questions Uploaded"
        uploadCount={totalCount}
        uploadBreakdown={breakdownLabel}
        exams={exams}
        activeExamId={activeExamId}
        onSelectExam={onSelectExam}
        formattedFocusTime={formattedTime}
        timerRunning={timerRunning}
        onToggleTimer={onToggleTimer}
      />

      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Interesting Questions Vault
          </h2>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Your personal archive of tricky problems, conceptual traps, and
            one-line solution breakthroughs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          {/* View Mode Toggle (Cards / List) */}
          <div
            role="tablist"
            aria-label="Vault view mode"
            className="inline-flex items-center p-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant gap-gutter-xs"
          >
            <button
              role="tab"
              type="button"
              aria-selected={viewMode === "cards"}
              onClick={() => onChangeViewMode("cards")}
              className={
                viewMode === "cards"
                  ? "inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded-sm bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-sm cursor-pointer"
                  : "inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm cursor-pointer"
              }
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                grid_view
              </span>
              <span>Cards</span>
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={viewMode === "list"}
              onClick={() => onChangeViewMode("list")}
              className={
                viewMode === "list"
                  ? "inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded-sm bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-sm cursor-pointer"
                  : "inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm cursor-pointer"
              }
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                view_list
              </span>
              <span>List</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:border-light-secondary dark:hover:border-dark-secondary font-label text-label-sm transition-colors duration-120 ease-out cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              {showAddForm ? "close" : "add_photo_alternate"}
            </span>
            <span>{showAddForm ? "Close Form" : "Add Question"}</span>
          </button>

          {/* Practice Random Vault Question */}
          <button
            type="button"
            onClick={onOpenRandomPractice}
            disabled={totalCount === 0}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm transition-colors duration-120 ease-out hover:opacity-90 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              shuffle
            </span>
            <span>Practice Random Vault Question</span>
          </button>
        </div>
      </div>

      {/* Direct Snippet Upload Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateQuestion}
          className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-secondary/40 dark:border-dark-secondary/40 grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-start"
        >
          <div className="lg:col-span-4 flex flex-col gap-gutter-sm">
            <div className="rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-dark-surface-container-lowest">
              <ResilientImage
                src={newSnippetUrl}
                alt="Question snippet preview"
                fallbackLabel="Snippet Preview"
                className="w-full h-40 object-cover"
              />
            </div>
            <label className="cursor-pointer inline-flex items-center justify-center gap-gutter-xs px-3 py-2 rounded border border-dashed border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                upload
              </span>
              <span className="truncate">{newSnippetName}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleSnippetFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <div className="sm:col-span-2 flex flex-col gap-gutter-xs">
              <label
                htmlFor="vault-new-title"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Question Title
              </label>
              <input
                id="vault-new-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Rolling sphere on accelerating wedge"
                className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-2 px-3 focus:border-dark-secondary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="vault-new-subject"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Subject
              </label>
              <select
                id="vault-new-subject"
                value={newSubject}
                onChange={(e) => handleSubjectSelect(e.target.value as SubjectName)}
                className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-2 px-3 focus:border-dark-secondary focus:outline-none"
              >
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Mathematics">Mathematics</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="vault-new-chapter"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Chapter
              </label>
              <select
                id="vault-new-chapter"
                value={newChapter}
                onChange={(e) => setNewChapter(e.target.value)}
                className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-2 px-3 focus:border-dark-secondary focus:outline-none"
              >
                {CHAPTER_OPTIONS[newSubject].map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="vault-new-tag"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Trap Tag
              </label>
              <select
                id="vault-new-tag"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value as TrapTag)}
                className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-2 px-3 focus:border-dark-secondary focus:outline-none"
              >
                <option value="First-Principles Trap">First-Principles Trap</option>
                <option value="Multi-Concept">Multi-Concept</option>
                <option value="Calculation Heavy">Calculation Heavy</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="vault-new-source"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Source
              </label>
              <select
                id="vault-new-source"
                value={newSource}
                onChange={(e) => setNewSource(e.target.value)}
                className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-2 px-3 focus:border-dark-secondary focus:outline-none"
              >
                {SOURCE_OPTIONS.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 flex flex-col gap-gutter-xs">
              <label
                htmlFor="vault-new-idea"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Key Idea / Solution
              </label>
              <textarea
                id="vault-new-idea"
                rows={2}
                value={newIdea}
                onChange={(e) => setNewIdea(e.target.value)}
                placeholder="Write the breakthrough step or trap to watch out for..."
                className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm p-3 focus:border-dark-secondary focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-gutter-md py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer hover:opacity-90"
              >
                Save to Vault
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="relative w-full sm:w-56">
            <span
              className="material-symbols-outlined text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onChangeSearchQuery(e.target.value)}
              placeholder="Search questions, chapters..."
              aria-label="Search interesting questions"
              className="w-full rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 pl-8 pr-7 focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onChangeSearchQuery("")}
                aria-label="Clear question search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter by Subject"
            className="inline-flex items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-gutter-xs"
          >
            {(["All", "Physics", "Chemistry", "Mathematics"] as SubjectFilter[]).map(
              (subj) => {
                const active = filterSubject === subj;
                return (
                  <button
                    key={subj}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => onChangeFilterSubject(subj)}
                    className={
                      active
                        ? "px-3 py-1 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-sm cursor-pointer whitespace-nowrap"
                        : "px-3 py-1 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-sm cursor-pointer whitespace-nowrap"
                    }
                  >
                    {subj}
                  </button>
                );
              }
            )}
          </div>

          <select
            aria-label="Filter by Trap Tag"
            value={filterTag}
            onChange={(e) => onChangeFilterTag(e.target.value as "All" | TrapTag)}
            className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-sm py-1.5 px-3 focus:border-dark-secondary focus:outline-none"
          >
            <option value="All">All Trap Tags</option>
            <option value="First-Principles Trap">First-Principles Trap</option>
            <option value="Multi-Concept">Multi-Concept</option>
            <option value="Calculation Heavy">Calculation Heavy</option>
          </select>

          <select
            aria-label="Filter by Revision Status"
            value={filterStatus}
            onChange={(e) =>
              onChangeFilterStatus(e.target.value as "All" | RevisionStatus)
            }
            className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-sm py-1.5 px-3 focus:border-dark-secondary focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Revisit Soon">Revisit Soon</option>
            <option value="Mastered">Mastered</option>
          </select>
        </div>

        <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          Showing {questions.length} of {totalCount} questions
        </span>
      </div>

      {/* Empty State or Grid */}
      {questions.length === 0 ? (
        <div className="p-gutter-xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center justify-center text-center gap-gutter-sm">
          <span
            className="material-symbols-outlined text-headline-lg text-light-on-surface-variant dark:text-dark-on-surface-variant"
            aria-hidden="true"
          >
            filter_list_off
          </span>
          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            No matching questions in this filter
          </p>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Clear active filters or upload a new snippet above.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-gutter-xs px-gutter-md py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:border-light-primary dark:hover:border-dark-primary cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div
          className={
            viewMode === "cards"
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch"
              : "grid grid-cols-1 gap-gutter-md items-stretch"
          }
        >
          {questions.map((q) => {
            const isMastered = q.status === "Mastered";
            const isEditing = editingId === q.id;

            if (isEditing) {
              return (
                <article
                  key={q.id}
                  className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-secondary dark:border-dark-secondary flex flex-col gap-gutter-sm h-full"
                >
                  <form
                    onSubmit={(e) => handleSaveEditedQuestion(e, q)}
                    className="flex flex-col gap-gutter-sm h-full justify-between"
                  >
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary">
                          EDIT QUESTION
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel edit"
                          className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            close
                          </span>
                        </button>
                      </div>

                      <div className="rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant relative">
                        <ResilientImage
                          src={editImageUrl}
                          alt={editTitle || q.title}
                          fallbackLabel={editChapter}
                          className="w-full h-36 object-cover"
                        />
                        <label className="absolute bottom-2 right-2 cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded bg-dark-surface/90 border border-dark-outline-variant text-dark-on-surface font-label text-label-sm">
                          <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                            upload
                          </span>
                          <span>Change Pic</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleEditImageChange}
                            className="sr-only"
                          />
                        </label>
                      </div>

                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        aria-label="Edit question title"
                        placeholder="Question title"
                        className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 px-2.5 focus:border-dark-secondary focus:outline-none"
                      />

                      <div className="grid grid-cols-2 gap-gutter-xs">
                        <select
                          aria-label="Edit subject"
                          value={editSubject}
                          onChange={(e) => {
                            const s = e.target.value as SubjectName;
                            setEditSubject(s);
                            setEditChapter(CHAPTER_OPTIONS[s][0]);
                          }}
                          className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 px-2 focus:border-dark-secondary focus:outline-none"
                        >
                          <option value="Physics">Physics</option>
                          <option value="Chemistry">Chemistry</option>
                          <option value="Mathematics">Mathematics</option>
                        </select>

                        <select
                          aria-label="Edit chapter"
                          value={editChapter}
                          onChange={(e) => setEditChapter(e.target.value)}
                          className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 px-2 focus:border-dark-secondary focus:outline-none"
                        >
                          {CHAPTER_OPTIONS[editSubject].map((ch) => (
                            <option key={ch} value={ch}>
                              {ch}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label="Edit trap tag"
                          value={editTag}
                          onChange={(e) => setEditTag(e.target.value as TrapTag)}
                          className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 px-2 focus:border-dark-secondary focus:outline-none"
                        >
                          <option value="First-Principles Trap">First-Principles Trap</option>
                          <option value="Multi-Concept">Multi-Concept</option>
                          <option value="Calculation Heavy">Calculation Heavy</option>
                        </select>

                        <input
                          type="text"
                          value={editSource}
                          onChange={(e) => setEditSource(e.target.value)}
                          aria-label="Edit source"
                          placeholder="Source"
                          className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 px-2 focus:border-dark-secondary focus:outline-none"
                        />
                      </div>

                      <textarea
                        rows={3}
                        value={editIdea}
                        onChange={(e) => setEditIdea(e.target.value)}
                        aria-label="Edit key idea"
                        placeholder="Key idea or solution"
                        className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm p-2 focus:border-dark-secondary focus:outline-none"
                      />
                    </div>

                    <div className="flex justify-end gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer hover:opacity-90"
                      >
                        Save
                      </button>
                    </div>
                  </form>
                </article>
              );
            }

            return (
              <article
                key={q.id}
                className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-md h-full"
              >
                <div
                  className={
                    viewMode === "list"
                      ? "grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-start"
                      : "flex flex-col gap-gutter-md"
                  }
                >
                  <div
                    className={`rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant ${
                      viewMode === "list" ? "md:col-span-4" : ""
                    }`}
                  >
                    <ResilientImage
                      src={q.imageUrl}
                      alt={q.imageAlt}
                      fallbackLabel={q.chapter}
                      className="w-full h-44 object-cover"
                    />
                  </div>

                  <div
                    className={`flex flex-col gap-gutter-md ${
                      viewMode === "list" ? "md:col-span-8" : ""
                    }`}
                  >
                    <header className="flex flex-col items-start gap-gutter-xs">
                      <div className="w-full flex items-center justify-between gap-2">
                        <span className={getSubjectAccentClasses(q.subject)}>
                          {SUBJECT_SHORT_CODE[q.subject]} • {q.chapter}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingQuestion(q)}
                            aria-label={`Edit ${q.title}`}
                            className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-secondary dark:hover:text-dark-secondary transition-colors cursor-pointer"
                          >
                            <span
                              className="material-symbols-outlined text-body-md"
                              aria-hidden="true"
                            >
                              edit
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteQuestion(q.id)}
                            aria-label={`Delete ${q.title}`}
                            className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error transition-colors cursor-pointer"
                          >
                            <span
                              className="material-symbols-outlined text-body-md"
                              aria-hidden="true"
                            >
                              delete_outline
                            </span>
                          </button>
                        </div>
                      </div>
                      <span className={getTagBadgeClasses(q.tag)}>{q.tag}</span>
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface pt-gutter-xs">
                        {q.title}
                      </h3>
                    </header>

                    {/* Collapsible Key Idea / Solution */}
                    <details className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-3">
                      <summary className="cursor-pointer font-label text-label-sm text-light-on-surface dark:text-dark-on-surface flex items-center justify-between list-none">
                        <span>My Key Idea / Solution</span>
                        <span
                          className="material-symbols-outlined text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                          aria-hidden="true"
                        >
                          expand_more
                        </span>
                      </summary>
                      <p className="mt-2 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {q.keyIdea}
                      </p>
                    </details>
                  </div>
                </div>

                <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {q.source}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleQuestionStatus(q.id)}
                    className={
                      isMastered
                        ? "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-mono text-mono-sm transition-colors duration-120 ease-out cursor-pointer"
                        : "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-mono text-mono-sm transition-colors duration-120 ease-out cursor-pointer"
                    }
                  >
                    <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                      {isMastered ? "verified" : "schedule"}
                    </span>
                    <span>{q.status}</span>
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
