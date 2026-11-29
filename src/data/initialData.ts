import type {
  ExamTarget,
  GeminiPlanState,
  RevisionTarget,
  SubjectName,
  VaultQuestion,
} from "../types/vault";

export const DEFAULT_READER_IMAGE =
  "/src/assets/images/notes_rotational_page_1795969110851.jpg";

export function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computeDaysUntil(targetIsoDate: string): number {
  const [ty, tm, td] = targetIsoDate.split("-").map(Number);
  if (!ty || !tm || !td) return 0;
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUtc = Date.UTC(ty, tm - 1, td);
  return Math.max(0, Math.round((targetUtc - todayUtc) / 86_400_000));
}

export function addDaysToTodayIso(days: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatShortExamDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${d} ${months[m - 1] ?? ""}`.trim();
}

export const INITIAL_EXAMS: ExamTarget[] = [
  {
    id: "jee-main-2028",
    name: "JEE Main 2028",
    days: 419,
    date: "22 Jan",
    targetIsoDate: "2028-01-22",
    isPrimary: true,
  },
  {
    id: "jee-adv-2028",
    name: "JEE Advanced 2028",
    days: 536,
    date: "18 May",
    targetIsoDate: "2028-05-18",
  },
  {
    id: "ts-eamcet-2028",
    name: "TS EAMCET (PCB) 2028",
    days: 520,
    date: "2 May",
    targetIsoDate: "2028-05-02",
  },
  {
    id: "bitsat-2028",
    name: "BITSAT 2028",
    days: 510,
    date: "22 Apr",
    targetIsoDate: "2028-04-22",
  },
  {
    id: "neet-ug-2028",
    name: "NEET UG 2028",
    days: 522,
    date: "4 May",
    targetIsoDate: "2028-05-04",
  },
];

export const INITIAL_NOTES = [
  {
    id: "note-sample-1",
    fileName: "Rotational_Mechanics_Lec04.pdf",
    fileType: "sample" as const,
    subject: "Physics" as const,
    chapter: "Rotational Mechanics",
    source: "Class Notes",
    note: "Check if static friction exceeds mu*N before assuming pure rolling.",
    previewUrl: DEFAULT_READER_IMAGE,
    totalPages: 6,
  },
];

export const INITIAL_REVISION_TARGETS: RevisionTarget[] = [
  {
    id: "target-1",
    label: "Rotational Mechanics • Rolling Friction Traps (4 Qs)",
    duration: "25m",
    completed: true,
  },
  {
    id: "target-2",
    label: "Electrostatics • Concentric Shell Earthing PYQs",
    duration: "20m",
    completed: false,
  },
];

export const INITIAL_GEMINI_PLAN: GeminiPlanState = {
  summary:
    "419 days to JEE Main (22 Jan): lock Rotational Mechanics & Electrostatics first. In this 25:00 Focus Block, drill Pure Rolling Threshold (#42) for 8m, Bicyclic Ring Expansion (#19) for 9m, and Electrostatics earthing for 8m.",
  paceTag: "3 Qs / 25m",
  phase1: "Core Notes & Traps",
  phase2: "Vault PYQ Sprints",
  phase3: "Timed Mock Audits",
};

export const INITIAL_VAULT_QUESTIONS: VaultQuestion[] = [
  {
    id: "q-rotational-42",
    title: "Pure Rolling Threshold on Rough Incline",
    subject: "Physics",
    chapter: "Rotational Mechanics",
    tag: "First-Principles Trap",
    status: "Revisit Soon",
    source: "Cengage • #42",
    keyIdea:
      "Static friction is self-adjusting up to mu*N. For a solid sphere, pure rolling holds only when tan(theta) <= 7/2 * mu; beyond this, angular acceleration lags and kinetic friction takes over.",
    imageUrl: "/src/assets/images/vault_q_rotational_1795969110077.jpg",
    imageAlt: "Rolling solid sphere on an inclined plane schematic",
  },
  {
    id: "q-electrostatics-2023",
    title: "Earthing Outer Concentric Shell",
    subject: "Physics",
    chapter: "Electrostatics",
    tag: "Multi-Concept",
    status: "Mastered",
    source: "PYQ Adv • 2023",
    keyIdea:
      "Set net potential of the earthed shell V_outer = 0 first; induced charge on the outermost surface drops to zero, locking inner surface charge to -Q.",
    imageUrl: "/src/assets/images/vault_q_electrostatics_1795969110405.jpg",
    imageAlt: "Concentric conducting spherical shells electric field diagram",
  },
  {
    id: "q-organic-19",
    title: "Bicyclic Ring Expansion & Hydride Shift",
    subject: "Chemistry",
    chapter: "Organic Mechanisms",
    tag: "Calculation Heavy",
    status: "Revisit Soon",
    source: "Coaching Sheet • #19",
    keyIdea:
      "Check Bredt's rule before migrating the bridgehead bond; only the less strained 4-to-5 membered ring expansion proceeds cleanly.",
    imageUrl: "/src/assets/images/vault_q_organic_1795969111860.jpg",
    imageAlt: "Bicyclic organic ring expansion mechanism diagram",
  },
];

export const CHAPTER_OPTIONS: Record<SubjectName, string[]> = {
  Physics: [
    "Rotational Mechanics",
    "Electrostatics & Gauss Law",
    "Current Electricity",
    "Optics & Wave Motion",
  ],
  Chemistry: [
    "Organic Mechanisms",
    "Chemical Thermodynamics",
    "Electrochemistry",
    "Coordination Compounds",
  ],
  Mathematics: [
    "Definite Integration",
    "Conic Sections",
    "Vector & 3D Geometry",
    "Complex Numbers",
  ],
};

export const SOURCE_OPTIONS = [
  "Class Notes",
  "Cengage",
  "Coaching Sheet",
  "PYQ",
];

export const SUBJECT_SHORT_CODE: Record<SubjectName, string> = {
  Physics: "PHY",
  Chemistry: "CHEM",
  Mathematics: "MATH",
};
