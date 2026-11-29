import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import type { ExamTarget } from "../types/vault";

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  roleTitle?: string;
}

type ChatbotRoleId = "tutor" | "auditor" | "coach";
type ChatModelId = "gemini-4-hydrogen" | "gemini-3.1-flash-lite";

interface GeminiChatSectionProps {
  activeExam: ExamTarget | undefined;
  notesCount: number;
  vaultCount: number;
}

const CHATBOT_ROLES: {
  id: ChatbotRoleId;
  label: string;
  description: string;
  prompts: string[];
}[] = [
  {
    id: "tutor",
    label: "Concept Tutor",
    description: "First-principles Physics, Chem & Maths explanations",
    prompts: [
      "Derive the pure rolling condition for a sphere on a moving wedge",
      "Explain why earthing the outer concentric shell fixes potential to zero",
      "Clarify pinacol-pinacolone vs Wagner-Meerwein ring expansion",
    ],
  },
  {
    id: "auditor",
    label: "Trap & PYQ Auditor",
    description: "Spot boundary conditions, sign traps & common mistakes",
    prompts: [
      "What is the #1 hidden trap in rolling without slipping problems?",
      "Check common Gauss Law mistakes with non-uniform charge density",
      "Quiz me on 2 tricky JEE Advanced calculus limit traps",
    ],
  },
  {
    id: "coach",
    label: "Strategy Coach",
    description: "Tailor study blocks and mocks to your countdown",
    prompts: [
      "Build a 25-minute Focus Block drill using my current Vault",
      "How should I split Physics, Chem & Maths revision with my days left?",
      "Give a 3-step mock test post-mortem checklist",
    ],
  },
];

export function GeminiChatSection({
  activeExam,
  notesCount,
  vaultCount,
}: GeminiChatSectionProps) {
  const [selectedRole, setSelectedRole] = useState<ChatbotRoleId>("tutor");
  const [selectedModel, setSelectedModel] =
    useState<ChatModelId>("gemini-4-hydrogen");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-msg",
      role: "model",
      roleTitle: "Concept Tutor",
      text: `Ready for your ${activeExam?.name ?? "JEE 2028"} session${
        activeExam ? ` (${activeExam.days} days left)` : ""
      }. Ask a Physics, Chemistry, or Mathematics question, paste a tricky step, or pick a prompt below.`,
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const threadRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = threadRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isStreaming]);

  const currentRole =
    CHATBOT_ROLES.find((r) => r.id === selectedRole) ?? CHATBOT_ROLES[0];

  const handleClearChat = () => {
    setErrorMessage(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: "model",
        roleTitle: currentRole.label,
        text: `Started a fresh ${currentRole.label} thread for ${
          activeExam?.name ?? "JEE 2028"
        }. What concept or problem are we tackling?`,
      },
    ]);
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isStreaming) return;

    setErrorMessage(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    const assistantMsgId = `model-${Date.now() + 1}`;
    const historyPayload = messages
      .filter((m) => m.id !== "welcome-msg" && m.text.trim().length > 0)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      userMsg,
      {
        id: assistantMsgId,
        role: "model",
        roleTitle: currentRole.label,
        text: "",
      },
    ]);
    setInputValue("");
    setIsStreaming(true);

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          roleId: selectedRole,
          modelId: selectedModel,
          examName: activeExam?.name,
          daysLeft: activeExam?.days,
          notesCount,
          vaultCount,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(
          errData.error || `Gemini request failed (${response.status}).`
        );
      }

      if (!response.body) {
        throw new Error("No response stream returned from server.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const evt of events) {
          const lines = evt.split("\n");
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;

            const payload = JSON.parse(jsonStr) as {
              text?: string;
              done?: boolean;
              error?: string;
            };

            if (payload.error) {
              throw new Error(payload.error);
            }

            if (payload.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, text: m.text + payload.text }
                    : m
                )
              );
            }
          }
        }
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unable to reach Gemini right now.";
      setErrorMessage(message);
      setMessages((prev) =>
        prev.filter((m) => m.id !== assistantMsgId || m.text.length > 0)
      );
    } finally {
      setIsStreaming(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(inputValue);
    }
  };

  return (
    <section
      aria-labelledby="gemini-chat-heading"
      className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant gemini-card-glow overflow-hidden flex flex-col"
    >
      {/* Top Header & Role Controls */}
      <div className="p-gutter-md sm:px-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-9 h-9 rounded-md bg-light-primary-container dark:bg-dark-primary-container border border-light-primary/40 dark:border-dark-primary/40 text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              voice_chat
            </span>
          </div>
          <div>
            <h2
              id="gemini-chat-heading"
              className="font-headline text-title-md sm:text-headline-md text-light-on-surface dark:text-dark-on-surface"
            >
              Gemini Study Assistant
            </h2>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {currentRole.description}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          {/* Role Selector */}
          <div
            role="tablist"
            aria-label="Assistant role"
            className="inline-flex items-center p-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant gap-gutter-xs"
          >
            {CHATBOT_ROLES.map((role) => {
              const active = selectedRole === role.id;
              return (
                <button
                  key={role.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSelectedRole(role.id)}
                  className={
                    active
                      ? "px-3 py-1 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-120"
                      : "px-3 py-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-120"
                  }
                >
                  {role.label}
                </button>
              );
            })}
          </div>

          {/* Model Speed Selector */}
          <select
            aria-label="Gemini model"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value as ChatModelId)}
            className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-mono text-mono-sm py-1.5 px-2.5 focus:border-light-primary dark:focus:border-dark-primary focus:outline-none cursor-pointer"
          >
            <option value="gemini-4-hydrogen">Gemini 4 Hydrogen</option>
            <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite (Fast)</option>
          </select>

          <button
            type="button"
            onClick={handleClearChat}
            disabled={isStreaming}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              refresh
            </span>
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {/* Scrollable Multi-Turn Conversation Thread */}
      <div
        ref={threadRef}
        className="h-[340px] sm:h-[380px] overflow-y-auto p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest"
      >
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex gap-gutter-sm ${isUser ? "justify-end" : "justify-start"}`}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-md bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0 mt-0.5">
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    voice_chat
                  </span>
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-md px-gutter-md py-3 text-body-sm whitespace-pre-wrap leading-relaxed ${
                  isUser
                    ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                    : "bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
                }`}
              >
                {!isUser && (
                  <div className="flex items-center gap-2 text-mono-sm font-mono text-light-primary dark:text-dark-primary mb-1">
                    <span>{msg.roleTitle ?? currentRole.label}</span>
                  </div>
                )}
                {msg.text ? (
                  msg.text
                ) : (
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Thinking...
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Starter Prompt Bar & Error Banner */}
      <div className="px-gutter-md sm:px-gutter-lg py-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-gutter-sm">
        {errorMessage && (
          <div
            role="alert"
            className="px-3 py-2 rounded bg-light-error-container/70 dark:bg-dark-error-container/70 text-body-sm text-light-on-error-container dark:text-dark-on-error-container"
          >
            {errorMessage}
          </div>
        )}

        <div className="flex items-center gap-gutter-xs overflow-x-auto pb-0.5">
          {currentRole.prompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isStreaming}
              onClick={() => void sendMessage(prompt)}
              className="px-3 py-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="flex items-end gap-gutter-sm pb-1">
          <textarea
            rows={1}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isStreaming}
            placeholder={`Ask ${currentRole.label} about a JEE concept, equation, or study plan...`}
            aria-label="Message Gemini Study Assistant"
            className="flex-1 min-h-[42px] max-h-32 resize-y rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-body-sm px-3 py-2.5 focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={isStreaming || inputValue.trim().length === 0}
            className="inline-flex items-center justify-center gap-1.5 px-gutter-md py-2.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              send
            </span>
            <span>{isStreaming ? "Sending..." : "Send"}</span>
          </button>
        </form>
      </div>
    </section>
  );
}
