import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, FormEvent } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { Dispatch, SetStateAction } from "react";
import {
  CHAPTER_OPTIONS,
  DEFAULT_READER_IMAGE,
  SOURCE_OPTIONS,
} from "../data/initialData";
import type { ExamTarget, SavedNoteItem, SubjectName } from "../types/vault";
import { PinnedWorkspaceBar } from "./PinnedWorkspaceBar";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface NotesWorkspaceSectionProps {
  savedNotes: SavedNoteItem[];
  onChangeSavedNotes: Dispatch<SetStateAction<SavedNoteItem[]>>;
  requestedNote?: { id: string; nonce: number } | null;
  exams: ExamTarget[];
  activeExamId: string;
  onSelectExam: (id: string) => void;
  formattedTime: string;
  timerRunning: boolean;
  onToggleTimer: () => void;
}

export function NotesWorkspaceSection({
  savedNotes,
  onChangeSavedNotes: setSavedNotes,
  requestedNote,
  exams,
  activeExamId,
  onSelectExam,
  formattedTime,
  timerRunning,
  onToggleTimer,
}: NotesWorkspaceSectionProps) {
  const [subject, setSubject] = useState<SubjectName>("Physics");
  const [chapter, setChapter] = useState<string>(CHAPTER_OPTIONS.Physics[0]);
  const [source, setSource] = useState<string>(SOURCE_OPTIONS[0]);
  const [noteText, setNoteText] = useState<string>("");

  const [bookmarkedPages, setBookmarkedPages] = useState<Record<string, boolean>>({});
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);

  // Active reader state
  const firstNote = savedNotes[0] ?? null;
  const [activeNoteId, setActiveNoteId] = useState<string | null>(firstNote?.id ?? null);
  const [fileName, setFileName] = useState<string>(
    firstNote?.fileName ?? "No file selected"
  );
  const [loadedType, setLoadedType] = useState<"sample" | "image" | "pdf" | null>(
    firstNote?.fileType ?? null
  );
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>(
    firstNote?.previewUrl ?? DEFAULT_READER_IMAGE
  );
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(
    firstNote?.fileType === "sample" ? 2 : 1
  );
  const [totalPages, setTotalPages] = useState<number>(firstNote?.totalPages ?? 1);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Inline Edit Modal/Panel State for any file
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editFileName, setEditFileName] = useState<string>("");
  const [editSubject, setEditSubject] = useState<SubjectName>("Physics");
  const [editChapter, setEditChapter] = useState<string>(CHAPTER_OPTIONS.Physics[0]);
  const [editSource, setEditSource] = useState<string>(SOURCE_OPTIONS[0]);
  const [editNoteText, setEditNoteText] = useState<string>("");

  // File search inside Notes tab
  const [noteSearch, setNoteSearch] = useState<string>("");

  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const pageKey = `${fileName}-p${currentPage}`;
  const isCurrentBookmarked = Boolean(bookmarkedPages[pageKey]);

  const normalizedNoteSearch = noteSearch.trim().toLowerCase();
  const visibleNotes = normalizedNoteSearch
    ? savedNotes.filter((item) =>
        `${item.fileName} ${item.subject} ${item.chapter} ${item.source} ${item.note}`
          .toLowerCase()
          .includes(normalizedNoteSearch)
      )
    : savedNotes;

  const handleSubjectChange = (nextSubject: SubjectName) => {
    setSubject(nextSubject);
    setChapter(CHAPTER_OPTIONS[nextSubject][0]);
  };

  // Render PDF page when pdfDoc or currentPage changes
  useEffect(() => {
    if (loadedType !== "pdf" || !pdfDoc || !pdfCanvasRef.current) return;
    let cancelled = false;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(currentPage);
        if (cancelled || !pdfCanvasRef.current) return;
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = pdfCanvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      } catch (err: unknown) {
        if (!cancelled) {
          setFileError(
            err instanceof Error ? err.message : "Failed to render PDF page."
          );
        }
      }
    };

    renderPage();
    return () => {
      cancelled = true;
    };
  }, [loadedType, pdfDoc, currentPage]);

  const openSavedNote = async (item: SavedNoteItem) => {
    setFileError(null);
    setActiveNoteId(item.id);
    setSubject(item.subject);
    setChapter(item.chapter);
    setSource(item.source);
    setNoteText(item.note);
    setFileName(item.fileName);

    if (item.fileType === "pdf" && item.pdfBuffer) {
      setPdfLoading(true);
      try {
        const loaded = await pdfjsLib.getDocument({
          data: item.pdfBuffer.slice(0),
        }).promise;
        setPdfDoc(loaded);
        setLoadedType("pdf");
        setCurrentPage(1);
        setTotalPages(loaded.numPages);
      } catch (err: unknown) {
        setFileError(
          err instanceof Error ? err.message : "Could not open this PDF file."
        );
      } finally {
        setPdfLoading(false);
      }
      return;
    }

    setPdfDoc(null);
    setLoadedType(item.fileType);
    setUploadedImageUrl(item.previewUrl ?? DEFAULT_READER_IMAGE);
    setCurrentPage(item.fileType === "sample" ? 2 : 1);
    setTotalPages(item.totalPages);
  };

  useEffect(() => {
    if (!requestedNote) return;
    const target = savedNotes.find((n) => n.id === requestedNote.id);
    if (target) {
      setNoteSearch("");
      void openSavedNote(target);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedNote?.nonce]);

  const processSelectedFile = async (file: File) => {
    setFileError(null);
    setSaveNotice(null);

    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      setPdfLoading(true);
      try {
        const buffer = await file.arrayBuffer();
        const loaded = await pdfjsLib.getDocument({ data: buffer.slice(0) }).promise;
        const newId = `note-${Date.now()}`;
        const newNote: SavedNoteItem = {
          id: newId,
          fileName: file.name,
          fileType: "pdf",
          subject,
          chapter,
          source,
          note: noteText.trim(),
          pdfBuffer: buffer,
          totalPages: loaded.numPages,
        };
        setPdfDoc(loaded);
        setLoadedType("pdf");
        setFileName(file.name);
        setCurrentPage(1);
        setTotalPages(loaded.numPages);
        setSavedNotes((prev) => [newNote, ...prev]);
        setActiveNoteId(newId);
        setSaveNotice(`Added PDF "${file.name}" (${loaded.numPages} pages)`);
      } catch (err: unknown) {
        setFileError(
          err instanceof Error ? err.message : "Could not open this PDF file."
        );
      } finally {
        setPdfLoading(false);
      }
      return;
    }

    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          const newId = `note-${Date.now()}`;
          const newNote: SavedNoteItem = {
            id: newId,
            fileName: file.name,
            fileType: "image",
            subject,
            chapter,
            source,
            note: noteText.trim(),
            previewUrl: reader.result,
            totalPages: 1,
          };
          setPdfDoc(null);
          setLoadedType("image");
          setUploadedImageUrl(reader.result);
          setFileName(file.name);
          setCurrentPage(1);
          setTotalPages(1);
          setSavedNotes((prev) => [newNote, ...prev]);
          setActiveNoteId(newId);
          setSaveNotice(`Added image "${file.name}"`);
        }
      };
      reader.onerror = () => {
        setFileError("Unable to read selected image file.");
      };
      reader.readAsDataURL(file);
      return;
    }

    setFileError("Unsupported file type. Please choose a PDF or an image (JPG, PNG).");
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      void processSelectedFile(files[0]);
    }
    e.target.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processSelectedFile(file);
    }
  };

  const handleSaveCurrentNoteDetails = () => {
    if (!activeNoteId) return;
    setSavedNotes((prev) =>
      prev.map((item) =>
        item.id === activeNoteId
          ? {
              ...item,
              subject,
              chapter,
              source,
              note: noteText.trim(),
            }
          : item
      )
    );
    setSaveNotice(`Saved tags & note for "${fileName}"`);
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const startEditingNote = (item: SavedNoteItem) => {
    setEditingNoteId(item.id);
    setEditFileName(item.fileName);
    setEditSubject(item.subject);
    setEditChapter(item.chapter);
    setEditSource(item.source);
    setEditNoteText(item.note);
  };

  const handleEditSubjectChange = (nextSubj: SubjectName) => {
    setEditSubject(nextSubj);
    setEditChapter(CHAPTER_OPTIONS[nextSubj][0]);
  };

  const handleReplaceEditFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingNoteId) return;
    setFileError(null);

    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      try {
        const buffer = await file.arrayBuffer();
        const loaded = await pdfjsLib.getDocument({ data: buffer.slice(0) }).promise;
        setSavedNotes((prev) =>
          prev.map((n) =>
            n.id === editingNoteId
              ? {
                  ...n,
                  fileName: file.name,
                  fileType: "pdf",
                  pdfBuffer: buffer,
                  previewUrl: undefined,
                  totalPages: loaded.numPages,
                }
              : n
          )
        );
        setEditFileName(file.name);
        if (activeNoteId === editingNoteId) {
          setPdfDoc(loaded);
          setLoadedType("pdf");
          setFileName(file.name);
          setCurrentPage(1);
          setTotalPages(loaded.numPages);
        }
      } catch (err: unknown) {
        setFileError(err instanceof Error ? err.message : "Could not load replacement PDF.");
      }
      return;
    }

    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          const dataUrl = reader.result;
          setSavedNotes((prev) =>
            prev.map((n) =>
              n.id === editingNoteId
                ? {
                    ...n,
                    fileName: file.name,
                    fileType: "image",
                    previewUrl: dataUrl,
                    pdfBuffer: undefined,
                    totalPages: 1,
                  }
                : n
            )
          );
          setEditFileName(file.name);
          if (activeNoteId === editingNoteId) {
            setPdfDoc(null);
            setLoadedType("image");
            setUploadedImageUrl(dataUrl);
            setFileName(file.name);
            setCurrentPage(1);
            setTotalPages(1);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveEditedNote = (e: FormEvent) => {
    e.preventDefault();
    if (!editingNoteId) return;
    const trimmedName = editFileName.trim() || "Untitled Note";
    const trimmedNote = editNoteText.trim();

    setSavedNotes((prev) =>
      prev.map((item) =>
        item.id === editingNoteId
          ? {
              ...item,
              fileName: trimmedName,
              subject: editSubject,
              chapter: editChapter,
              source: editSource,
              note: trimmedNote,
            }
          : item
      )
    );

    if (activeNoteId === editingNoteId) {
      setFileName(trimmedName);
      setSubject(editSubject);
      setChapter(editChapter);
      setSource(editSource);
      setNoteText(trimmedNote);
    }

    setSaveNotice(`Updated "${trimmedName}"`);
    setTimeout(() => setSaveNotice(null), 3500);
    setEditingNoteId(null);
  };

  const handleDeleteNote = (id: string) => {
    const remaining = savedNotes.filter((n) => n.id !== id);
    setSavedNotes(remaining);
    if (editingNoteId === id) {
      setEditingNoteId(null);
    }

    if (activeNoteId === id) {
      if (remaining.length > 0) {
        void openSavedNote(remaining[0]);
      } else {
        setActiveNoteId(null);
        setLoadedType(null);
        setPdfDoc(null);
        setFileName("No file selected");
        setNoteText("");
        setCurrentPage(1);
        setTotalPages(1);
      }
    }
  };

  const statusPillText =
    loadedType === null
      ? "No active file"
      : loadedType === "pdf"
      ? `PDF: ${fileName} (Page ${currentPage}/${totalPages})`
      : loadedType === "image"
      ? `Image: ${fileName}`
      : `Viewing: ${fileName} (Page ${currentPage}/${totalPages})`;

  const pdfCount = savedNotes.filter(
    (n) => n.fileType === "pdf" || n.fileType === "sample"
  ).length;
  const picCount = savedNotes.filter((n) => n.fileType === "image").length;

  return (
    <section id="notes-workspace" className="flex flex-col gap-gutter-lg">
      <PinnedWorkspaceBar
        uploadLabel="Notes Uploaded"
        uploadCount={savedNotes.length}
        uploadBreakdown={`(${pdfCount} PDFs • ${picCount} Pictures)`}
        exams={exams}
        activeExamId={activeExamId}
        onSelectExam={onSelectExam}
        formattedFocusTime={formattedTime}
        timerRunning={timerRunning}
        onToggleTimer={onToggleTimer}
      />

      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Notes Upload &amp; Reader Workspace
          </h2>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Upload multi-page PDFs or photos of handwritten notes, edit or
            organize files by subject and chapter, and read distraction-free.
          </p>
        </div>
        <span className="font-mono text-mono-sm px-3 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-secondary dark:text-dark-secondary">
          {statusPillText}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        {/* Left Column: Upload Dropzone & Tagging Controls */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-md p-gutter-lg rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          {/* Drag & Drop Zone */}
          <label
            htmlFor="note-file-input"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingOver(true);
            }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={handleDrop}
            className={`cursor-pointer p-gutter-lg rounded-md border border-dashed transition-colors duration-120 ease-out flex flex-col items-center justify-center text-center gap-gutter-sm ${
              isDraggingOver
                ? "border-light-primary dark:border-dark-primary bg-light-primary-container/20 dark:bg-dark-primary-container/20"
                : "border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary"
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                add_photo_alternate
              </span>
            </div>
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Drop PDFs or note photos here
            </p>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Supports multi-page PDF, JPG, PNG from camera or gallery
            </p>
            <span className="mt-gutter-xs inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-sm">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                folder_open
              </span>
              Choose PDF or Picture
            </span>
            <input
              id="note-file-input"
              type="file"
              accept=".pdf,image/*"
              onChange={handleFileInputChange}
              className="sr-only"
            />
          </label>

          {fileError && (
            <div
              role="alert"
              className="p-2.5 rounded bg-light-error-container/60 dark:bg-dark-error-container/60 text-body-sm text-light-on-error-container dark:text-dark-on-error-container"
            >
              {fileError}
            </div>
          )}

          {/* Tagging Controls */}
          <div className="flex flex-col gap-gutter-md pt-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Subject
              </span>
              <div className="grid grid-cols-3 gap-gutter-xs">
                {(["Physics", "Chemistry", "Mathematics"] as SubjectName[]).map(
                  (subj) => {
                    const active = subject === subj;
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => handleSubjectChange(subj)}
                        className={
                          active
                            ? "py-2 rounded border border-light-secondary dark:border-dark-secondary bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm cursor-pointer"
                            : "py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm cursor-pointer hover:text-light-on-surface dark:hover:text-dark-on-surface"
                        }
                      >
                        {subj === "Mathematics" ? "Maths" : subj}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="note-chapter-select"
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  Chapter
                </label>
                <select
                  id="note-chapter-select"
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value)}
                  className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-sm py-2 px-3 focus:border-dark-secondary focus:outline-none"
                >
                  {CHAPTER_OPTIONS[subject].map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="note-source-select"
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  Source
                </label>
                <select
                  id="note-source-select"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-sm py-2 px-3 focus:border-dark-secondary focus:outline-none"
                >
                  {SOURCE_OPTIONS.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="note-idea-input"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Summary / Note
              </label>
              <textarea
                id="note-idea-input"
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add chapter notes, formulas, or key takeaways for this file..."
                className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-sm p-3 focus:border-dark-secondary focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={!activeNoteId}
              onClick={handleSaveCurrentNoteDetails}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                save
              </span>
              <span>Save Note Details</span>
            </button>
          </div>
        </div>

        {/* Right Column: Clean PDF & Picture Reader */}
        <div className="lg:col-span-7 flex flex-col rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
          {/* Reader Toolbar */}
          <div className="px-gutter-md py-3 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs flex-wrap">
              <button
                type="button"
                disabled={!activeNoteId}
                onClick={() =>
                  setBookmarkedPages((prev) => ({
                    ...prev,
                    [pageKey]: !prev[pageKey],
                  }))
                }
                aria-label="Bookmark page"
                aria-pressed={isCurrentBookmarked}
                className={
                  isCurrentBookmarked
                    ? "inline-flex items-center justify-center w-9 h-9 rounded border border-light-primary dark:border-dark-primary bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container cursor-pointer disabled:opacity-40"
                    : "inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:border-light-secondary dark:hover:border-dark-secondary cursor-pointer disabled:opacity-40"
                }
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {isCurrentBookmarked ? "bookmark_added" : "bookmark_add"}
                </span>
              </button>

              {loadedType === "pdf" && totalPages > 1 && (
                <div className="inline-flex items-center gap-1 ml-1 px-2 py-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous PDF page"
                    className="text-light-on-surface dark:text-dark-on-surface disabled:opacity-40 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      chevron_left
                    </span>
                  </button>
                  <span className="font-mono text-mono-sm tabular-nums px-1">
                    {currentPage}/{totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next PDF page"
                    className="text-light-on-surface dark:text-dark-on-surface disabled:opacity-40 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      chevron_right
                    </span>
                  </button>
                </div>
              )}

              <span className="ml-gutter-xs font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate max-w-[260px]">
                {fileName}
              </span>
            </div>

            <span className="font-mono text-mono-sm text-light-tertiary dark:text-dark-tertiary">
              {loadedType === null
                ? "EMPTY"
                : isCurrentBookmarked
                ? "BOOKMARKED"
                : `${subject} • ${chapter}`}
            </span>
          </div>

          {/* Reader Viewport */}
          <div className="flex-1 p-gutter-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-md">
            {saveNotice && (
              <div
                role="status"
                className="px-3 py-2 rounded bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-mono text-mono-sm"
              >
                {saveNotice}
              </div>
            )}

            <div className="rounded-md overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-dark-surface-container-lowest">
              {pdfLoading ? (
                <div className="w-full h-96 flex items-center justify-center bg-light-surface-container dark:bg-dark-surface-container font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Rendering PDF pages...
                </div>
              ) : loadedType === null ? (
                <div className="w-full h-72 flex flex-col items-center justify-center gap-2 bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant p-6 text-center">
                  <span
                    className="material-symbols-outlined text-headline-lg"
                    aria-hidden="true"
                  >
                    note_stack
                  </span>
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    No files in Notes yet
                  </p>
                  <p className="text-body-sm">
                    Drop a PDF or picture on the left to start reading.
                  </p>
                </div>
              ) : loadedType === "pdf" ? (
                <canvas
                  ref={pdfCanvasRef}
                  className="w-full max-h-[460px] object-contain bg-white mx-auto block"
                />
              ) : (
                <img
                  src={uploadedImageUrl}
                  alt={`Note preview: ${fileName}`}
                  className="w-full max-h-[460px] object-contain mx-auto block"
                />
              )}
            </div>

            {/* Inline File Editor when Edit is clicked on a file */}
            {editingNoteId && (
              <form
                onSubmit={handleSaveEditedNote}
                className="p-gutter-md rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-secondary/50 dark:border-dark-secondary/50 flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary">
                    EDITING FILE
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingNoteId(null)}
                    aria-label="Cancel file edit"
                    className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                  <div className="sm:col-span-2 flex flex-col gap-1">
                    <label
                      htmlFor="edit-note-filename"
                      className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      File Name
                    </label>
                    <input
                      id="edit-note-filename"
                      type="text"
                      value={editFileName}
                      onChange={(e) => setEditFileName(e.target.value)}
                      className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 px-2.5 focus:border-dark-secondary focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="edit-note-subject"
                      className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      Subject
                    </label>
                    <select
                      id="edit-note-subject"
                      value={editSubject}
                      onChange={(e) => handleEditSubjectChange(e.target.value as SubjectName)}
                      className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 px-2.5 focus:border-dark-secondary focus:outline-none"
                    >
                      <option value="Physics">Physics</option>
                      <option value="Chemistry">Chemistry</option>
                      <option value="Mathematics">Mathematics</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="edit-note-chapter"
                      className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      Chapter
                    </label>
                    <select
                      id="edit-note-chapter"
                      value={editChapter}
                      onChange={(e) => setEditChapter(e.target.value)}
                      className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 px-2.5 focus:border-dark-secondary focus:outline-none"
                    >
                      {CHAPTER_OPTIONS[editSubject].map((ch) => (
                        <option key={ch} value={ch}>
                          {ch}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="edit-note-source"
                      className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      Source
                    </label>
                    <select
                      id="edit-note-source"
                      value={editSource}
                      onChange={(e) => setEditSource(e.target.value)}
                      className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 px-2.5 focus:border-dark-secondary focus:outline-none"
                    >
                      {SOURCE_OPTIONS.map((src) => (
                        <option key={src} value={src}>
                          {src}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1 justify-end">
                    <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border border-dashed border-light-outline dark:border-dark-outline bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        swap_horiz
                      </span>
                      <span>Replace PDF / Pic</span>
                      <input
                        type="file"
                        accept=".pdf,image/*"
                        onChange={(e) => void handleReplaceEditFile(e)}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="sm:col-span-2 flex flex-col gap-1">
                    <label
                      htmlFor="edit-note-summary"
                      className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      Summary / Note
                    </label>
                    <textarea
                      id="edit-note-summary"
                      rows={2}
                      value={editNoteText}
                      onChange={(e) => setEditNoteText(e.target.value)}
                      className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm p-2 focus:border-dark-secondary focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-gutter-xs pt-1">
                  <button
                    type="button"
                    onClick={() => setEditingNoteId(null)}
                    className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer hover:opacity-90"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            )}

            {/* Uploaded PDFs & Pics Library */}
            <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Your Uploaded PDFs &amp; Pictures ({visibleNotes.length}
                  {normalizedNoteSearch ? ` of ${savedNotes.length}` : ""})
                </span>
                <div className="relative w-full sm:w-64">
                  <span
                    className="material-symbols-outlined text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <input
                    type="search"
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                    placeholder="Find PDF, picture, chapter..."
                    aria-label="Search uploaded PDFs and pictures"
                    className="w-full rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm py-1.5 pl-8 pr-7 focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                  />
                  {noteSearch && (
                    <button
                      type="button"
                      onClick={() => setNoteSearch("")}
                      aria-label="Clear notes search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                        close
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {savedNotes.length === 0 ? (
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No uploaded files yet. Add a PDF or picture using the panel on the left.
                </p>
              ) : visibleNotes.length === 0 ? (
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No uploaded files match &ldquo;{noteSearch.trim()}&rdquo;.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                  {visibleNotes.map((item) => {
                    const isActive = item.id === activeNoteId;
                    return (
                      <div
                        key={item.id}
                        className={`p-2.5 rounded border flex items-center justify-between gap-2 ${
                          isActive
                            ? "border-light-secondary dark:border-dark-secondary bg-light-secondary-container/30 dark:bg-dark-secondary-container/30"
                            : "border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void openSavedNote(item)}
                          className="flex items-center gap-2 min-w-0 text-left flex-1 cursor-pointer"
                        >
                          <span
                            className="material-symbols-outlined text-title-md text-light-secondary dark:text-dark-secondary shrink-0"
                            aria-hidden="true"
                          >
                            {item.fileType === "pdf" ? "picture_as_pdf" : "image"}
                          </span>
                          <div className="min-w-0">
                            <span className="block font-label text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
                              {item.fileName}
                            </span>
                            <span className="block font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                              {item.subject} • {item.chapter}
                            </span>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingNote(item)}
                            aria-label={`Edit ${item.fileName}`}
                            className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-secondary dark:hover:text-dark-secondary cursor-pointer"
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
                            onClick={() => handleDeleteNote(item.id)}
                            aria-label={`Delete ${item.fileName}`}
                            className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error cursor-pointer"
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
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
