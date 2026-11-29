export type SubjectName = "Physics" | "Chemistry" | "Mathematics";
export type SubjectFilter = "All" | SubjectName;

export type TrapTag =
  | "First-Principles Trap"
  | "Multi-Concept"
  | "Calculation Heavy";

export type RevisionStatus = "Revisit Soon" | "Mastered";

export interface ExamTarget {
  id: string;
  name: string;
  days: number;
  date: string;
  targetIsoDate: string;
  isPrimary?: boolean;
}

export interface RevisionTarget {
  id: string;
  label: string;
  duration: string;
  completed: boolean;
}

export interface VaultQuestion {
  id: string;
  title: string;
  subject: SubjectName;
  chapter: string;
  tag: TrapTag;
  status: RevisionStatus;
  source: string;
  keyIdea: string;
  imageUrl: string;
  imageAlt: string;
}

export interface GeminiPlanState {
  summary: string;
  paceTag: string;
  phase1: string;
  phase2: string;
  phase3: string;
}

export interface CropRect {
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
}

export interface SavedNoteItem {
  id: string;
  fileName: string;
  fileType: "sample" | "image" | "pdf";
  subject: SubjectName;
  chapter: string;
  source: string;
  note: string;
  previewUrl?: string;
  pdfBuffer?: ArrayBuffer;
  totalPages: number;
}
