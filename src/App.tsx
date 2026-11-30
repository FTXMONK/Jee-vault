import { useEffect, useMemo, useState } from "react";
import { ExamCountdownPanel } from "./components/ExamCountdownPanel";
import { GeminiChatSection } from "./components/GeminiChatSection";
import { HeaderNav } from "./components/HeaderNav";
import type { WorkspaceTab } from "./components/HeaderNav";
import { HeroSection } from "./components/HeroSection";
import { NotesWorkspaceSection } from "./components/NotesWorkspaceSection";
import { QuestionVaultSection } from "./components/QuestionVaultSection";
import { RandomPracticeModal } from "./components/RandomPracticeModal";
import {
  addDaysToTodayIso,
  computeDaysUntil,
  getLocalTodayIso,
  INITIAL_EXAMS,
  INITIAL_NOTES,
  INITIAL_VAULT_QUESTIONS,
} from "./data/initialData";
import type {
  ExamTarget,
  RevisionStatus,
  SavedNoteItem,
  SubjectFilter,
  TrapTag,
  VaultQuestion,
} from "./types/vault";

const STORAGE_KEYS = {
  questions: "jee_vault_questions_v2",
  exams: "jee_vault_exams_v1",
  activeExam: "jee_vault_active_exam_v1",
};

const ASSET_MIGRATION_BY_ID: Record<string, string> = {
  "q-rotational-42": "/src/assets/images/vault_q_rotational_1795969110077.jpg",
  "q-electrostatics-2023": "/src/assets/images/vault_q_electrostatics_1795969110405.jpg",
  "q-organic-19": "/src/assets/images/vault_q_organic_1795969111860.jpg",
};

function formatSeconds(sec: number): string {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("home");

  const [savedNotes, setSavedNotes] = useState<SavedNoteItem[]>(INITIAL_NOTES);

  const [questions, setQuestions] = useState<VaultQuestion[]>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEYS.questions) ??
        localStorage.getItem("jee_vault_questions_v1");
      if (!saved) return INITIAL_VAULT_QUESTIONS;
      const parsed = JSON.parse(saved) as VaultQuestion[];
      return parsed.map((q) => {
        if (q.imageUrl?.includes("lh3.googleusercontent.com/aida/")) {
          return {
            ...q,
            imageUrl:
              ASSET_MIGRATION_BY_ID[q.id] ??
              "/src/assets/images/vault_q_rotational_1795969110077.jpg",
          };
        }
        return q;
      });
    } catch {
      return INITIAL_VAULT_QUESTIONS;
    }
  });

  const [exams, setExams] = useState<ExamTarget[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.exams);
      if (!saved) return INITIAL_EXAMS;
      const parsed = JSON.parse(saved) as ExamTarget[];
      return parsed.map((exam) => {
        if (exam.targetIsoDate) return exam;
        const matched = INITIAL_EXAMS.find((d) => d.id === exam.id);
        return {
          ...exam,
          targetIsoDate: matched?.targetIsoDate ?? addDaysToTodayIso(exam.days),
        };
      });
    } catch {
      return INITIAL_EXAMS;
    }
  });

  // Track current local day so countdowns decrement automatically at midnight
  const [todayIso, setTodayIso] = useState<string>(() => getLocalTodayIso());

  useEffect(() => {
    const syncToday = () => {
      const next = getLocalTodayIso();
      setTodayIso((prev) => (prev === next ? prev : next));
    };
    const interval = window.setInterval(syncToday, 60_000);
    window.addEventListener("focus", syncToday);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", syncToday);
    };
  }, []);

  const liveExams = useMemo(() => {
    return exams.map((exam) => ({
      ...exam,
      days: computeDaysUntil(exam.targetIsoDate),
    }));
    // todayIso triggers daily recomputation
  }, [exams, todayIso]);

  const [activeExamId, setActiveExamId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.activeExam) ?? INITIAL_EXAMS[0].id;
    } catch {
      return INITIAL_EXAMS[0].id;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.questions, JSON.stringify(questions));
    } catch {
      // Ignore storage quota issues for large inline crops
    }
  }, [questions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.exams, JSON.stringify(exams));
    } catch {
      // Ignore
    }
  }, [exams]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.activeExam, activeExamId);
    } catch {
      // Ignore
    }
  }, [activeExamId]);

  // Synced Focus Timer State
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const formattedTime = formatSeconds(secondsLeft);

  const handleToggleTimer = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(25 * 60);
    }
    setTimerRunning((prev) => !prev);
  };

  // Exam Countdown Handlers
  const handleUpdateExam = (id: string, targetIsoDate: string, dateLabel: string) => {
    const computedDays = computeDaysUntil(targetIsoDate);
    setExams((prev) =>
      prev.map((exam) =>
        exam.id === id
          ? { ...exam, targetIsoDate, date: dateLabel, days: computedDays }
          : exam
      )
    );
  };

  const handleAddExam = (name: string, targetIsoDate: string, dateLabel: string) => {
    const id = `exam-${Date.now()}`;
    const computedDays = computeDaysUntil(targetIsoDate);
    setExams((prev) => [
      ...prev,
      { id, name, targetIsoDate, date: dateLabel, days: computedDays },
    ]);
    setActiveExamId(id);
  };

  const handleDeleteExam = (id: string) => {
    const next = exams.filter((e) => e.id !== id);
    setExams(next);
    if (activeExamId === id && next.length > 0) {
      setActiveExamId(next[0].id);
    }
  };

  // Vault Filters & View Mode
  const [filterSubject, setFilterSubject] = useState<SubjectFilter>("All");
  const [filterTag, setFilterTag] = useState<"All" | TrapTag>("All");
  const [filterStatus, setFilterStatus] = useState<"All" | RevisionStatus>("All");
  const [vaultSearchQuery, setVaultSearchQuery] = useState<string>("");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [requestedNote, setRequestedNote] = useState<{ id: string; nonce: number } | null>(null);

  const filteredQuestions = useMemo(() => {
    const qLower = vaultSearchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      const matchSubject = filterSubject === "All" || q.subject === filterSubject;
      const matchTag = filterTag === "All" || q.tag === filterTag;
      const matchStatus = filterStatus === "All" || q.status === filterStatus;
      const matchQuery =
        !qLower ||
        `${q.title} ${q.subject} ${q.chapter} ${q.source} ${q.tag} ${q.keyIdea}`
          .toLowerCase()
          .includes(qLower);
      return matchSubject && matchTag && matchStatus && matchQuery;
    });
  }, [questions, filterSubject, filterTag, filterStatus, vaultSearchQuery]);

  const handleSaveToVault = (newQuestion: VaultQuestion) => {
    setQuestions((prev) => [newQuestion, ...prev]);
  };

  const handleDeleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleUpdateQuestion = (updated: VaultQuestion) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === updated.id ? updated : q))
    );
  };

  const handleToggleQuestionStatus = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === id
          ? {
              ...q,
              status: q.status === "Revisit Soon" ? "Mastered" : "Revisit Soon",
            }
          : q
      )
    );
  };

  // Random Practice Modal
  const [practiceModalOpen, setPracticeModalOpen] = useState<boolean>(false);
  const [practiceQuestionId, setPracticeQuestionId] = useState<string | null>(null);

  const pickRandomQuestionId = (excludeId?: string | null) => {
    const pool = filteredQuestions.length > 0 ? filteredQuestions : questions;
    if (pool.length === 0) return null;
    if (pool.length === 1) return pool[0].id;
    const candidates = pool.filter((q) => q.id !== excludeId);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    return chosen.id;
  };

  const handleOpenRandomPractice = () => {
    const nextId = pickRandomQuestionId();
    if (!nextId) return;
    setPracticeQuestionId(nextId);
    setPracticeModalOpen(true);
  };

  const handleNextRandomQuestion = () => {
    const nextId = pickRandomQuestionId(practiceQuestionId);
    if (nextId) setPracticeQuestionId(nextId);
  };

  const practiceQuestion =
    questions.find((q) => q.id === practiceQuestionId) ?? questions[0] ?? null;

  const masteredDelta = questions.filter((q) => q.status === "Mastered").length - 1;
  const doneCount = Math.max(0, 18 + masteredDelta);
  const totalDailyGoal = 24;

  const handleSelectTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectNoteFromSearch = (noteId: string) => {
    setRequestedNote({ id: noteId, nonce: Date.now() });
    setActiveTab("notes");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectQuestionFromSearch = (question: VaultQuestion) => {
    setFilterSubject("All");
    setFilterTag("All");
    setFilterStatus("All");
    setVaultSearchQuery(question.title);
    setActiveTab("vault");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeExam = useMemo(
    () => liveExams.find((e) => e.id === activeExamId) ?? liveExams[0],
    [liveExams, activeExamId]
  );

  return (
    <div className="min-h-screen flex flex-col graph-paper-bg gemini-ambient">
      <HeaderNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        notesCount={savedNotes.length}
        vaultCount={questions.length}
        savedNotes={savedNotes}
        vaultQuestions={questions}
        onSelectNoteFromSearch={handleSelectNoteFromSearch}
        onSelectQuestionFromSearch={handleSelectQuestionFromSearch}
        formattedTime={formattedTime}
        timerRunning={timerRunning}
        onToggleTimer={handleToggleTimer}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-section">
        {activeTab === "home" && (
          <>
            <HeroSection
              formattedTime={formattedTime}
              doneCount={doneCount}
              totalDailyGoal={totalDailyGoal}
              streakDays={12}
              onJumpToUpload={() => handleSelectTab("notes")}
              onJumpToVault={() => handleSelectTab("vault")}
            />

            <GeminiChatSection
              activeExam={activeExam}
              notesCount={savedNotes.length}
              vaultCount={questions.length}
            />

            <ExamCountdownPanel
              exams={liveExams}
              activeExamId={activeExamId}
              onSelectExam={setActiveExamId}
              onUpdateExam={handleUpdateExam}
              onAddExam={handleAddExam}
              onDeleteExam={handleDeleteExam}
            />
          </>
        )}

        {activeTab === "notes" && (
          <NotesWorkspaceSection
            savedNotes={savedNotes}
            onChangeSavedNotes={setSavedNotes}
            requestedNote={requestedNote}
            exams={liveExams}
            activeExamId={activeExamId}
            onSelectExam={setActiveExamId}
            formattedTime={formattedTime}
            timerRunning={timerRunning}
            onToggleTimer={handleToggleTimer}
          />
        )}

        {activeTab === "vault" && (
          <QuestionVaultSection
            questions={filteredQuestions}
            totalCount={questions.length}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            filterSubject={filterSubject}
            onChangeFilterSubject={setFilterSubject}
            filterTag={filterTag}
            onChangeFilterTag={setFilterTag}
            filterStatus={filterStatus}
            onChangeFilterStatus={setFilterStatus}
            searchQuery={vaultSearchQuery}
            onChangeSearchQuery={setVaultSearchQuery}
            onResetFilters={() => {
              setFilterSubject("All");
              setFilterTag("All");
              setFilterStatus("All");
              setVaultSearchQuery("");
            }}
            onToggleQuestionStatus={handleToggleQuestionStatus}
            onDeleteQuestion={handleDeleteQuestion}
            onUpdateQuestion={handleUpdateQuestion}
            onAddQuestion={handleSaveToVault}
            onOpenRandomPractice={handleOpenRandomPractice}
            exams={liveExams}
            activeExamId={activeExamId}
            onSelectExam={setActiveExamId}
            formattedTime={formattedTime}
            timerRunning={timerRunning}
            onToggleTimer={handleToggleTimer}
          />
        )}
      </main>

      <RandomPracticeModal
        isOpen={practiceModalOpen}
        question={practiceQuestion}
        onClose={() => setPracticeModalOpen(false)}
        onNextRandom={handleNextRandomQuestion}
        onToggleStatus={handleToggleQuestionStatus}
      />
    </div>
  );
}
