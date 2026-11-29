import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment variables.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "10mb" }));

  app.post("/api/gemini/plan", async (req: Request, res: Response) => {
    try {
      const {
        examName,
        daysLeft,
        examDate,
        focusMinutes,
        promptKind,
        customPrompt,
        vaultSummary,
      } = req.body ?? {};

      const ai = getGenAIClient();

      const safeExamName = typeof examName === "string" ? examName : "JEE Main 2028";
      const safeDays = typeof daysLeft === "number" ? daysLeft : 419;
      const safeDate = typeof examDate === "string" ? examDate : "22 Jan";
      const safeMinutes = typeof focusMinutes === "number" ? focusMinutes : 25;
      const safeVault = Array.isArray(vaultSummary)
        ? vaultSummary.slice(0, 8).join("; ")
        : "Pure Rolling Threshold (#42), Earthing Outer Concentric Shell (PYQ Adv 2023), Bicyclic Ring Expansion (#19)";

      let userGoal = `Create a concise, high-yield study plan for ${safeExamName} (${safeDays} days left, exam date ${safeDate}) tailored to a ${safeMinutes}-minute Focus Block.`;
      if (promptKind === "roadmap") {
        userGoal = `Build a 3-phase exam roadmap for ${safeExamName} with ${safeDays} days left (exam on ${safeDate}), splitting days across Core Notes & Traps, Vault PYQ Sprints, and Timed Mock Audits.`;
      } else if (promptKind === "plan") {
        userGoal = `Allocate every minute of this ${safeMinutes}-minute Focus Block across the student's active Vault questions (${safeVault}) for ${safeExamName}.`;
      } else if (promptKind === "trap") {
        userGoal = `Explain the First-Principles Trap in JEE Rotational Mechanics pure rolling problems (static friction vs kinetic friction, tan(theta) <= 7/2 * mu for solid sphere) in crisp, exam-ready steps.`;
      } else if (promptKind === "hint") {
        userGoal = `Give a Step-1 hint without spoiling the full solution for the Rotational Mechanics pure rolling threshold problem (Sphere on incline / accelerating wedge) and how to spot the limiting condition.`;
      } else if (typeof customPrompt === "string" && customPrompt.trim().length > 0) {
        userGoal = `Student question for ${safeExamName} (${safeDays} days left, ${safeMinutes}m Focus Block, Vault items: ${safeVault}): "${customPrompt.trim()}"`;
      }

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: userGoal,
        config: {
          systemInstruction:
            "You are a concise, technically rigorous JEE Main & Advanced study coach inside the JEE Vault workspace. Always give concrete, equation-grounded advice in 2 to 4 crisp sentences for the main summary, plus short 3-4 word labels for each of the 3 study phases and a suggested pace tag like '3 Qs / 25m'. Never use filler or motivational fluff.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description:
                  "Concise 2-3 sentence actionable JEE revision answer or hint grounded in the student's exam countdown and focus block.",
              },
              paceTag: {
                type: Type.STRING,
                description: "Short pace tag such as '3 Qs / 25m' or '2 Traps / 45m'.",
              },
              phase1: {
                type: Type.STRING,
                description: "Short label for Phase 1 (3-5 words), e.g., 'Core Notes & Traps'.",
              },
              phase2: {
                type: Type.STRING,
                description: "Short label for Phase 2 (3-5 words), e.g., 'Vault PYQ Sprints'.",
              },
              phase3: {
                type: Type.STRING,
                description: "Short label for Phase 3 (3-5 words), e.g., 'Timed Mock Audits'.",
              },
              suggestedTarget: {
                type: Type.STRING,
                description:
                  "Optional single actionable revision target to add to today's checklist, e.g., 'Rotational Mechanics • Rolling Friction Traps (4 Qs)'.",
              },
            },
            required: ["summary", "paceTag", "phase1", "phase2", "phase3"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to generate Gemini revision plan.";
      const status = message.includes("API_KEY") || message.includes("not configured") ? 500 : 502;
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/gemini/hint", async (req: Request, res: Response) => {
    try {
      const { title, subject, chapter, keyIdea } = req.body ?? {};
      const ai = getGenAIClient();

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Give a Step-1 nudge (without revealing the final formula or full answer) for this JEE ${subject ?? "Physics"} problem from ${chapter ?? "Core"}: "${title ?? "Question"}". Reference context: ${keyIdea ?? ""}`,
        config: {
          systemInstruction:
            "Provide a sharp 2-sentence conceptual nudge that helps a JEE aspirant start solving from first principles without spoiling the final equation.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ hint: response.text?.trim() ?? "Identify the limiting constraint and free-body forces first." });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to generate question hint.";
      res.status(502).json({ error: message });
    }
  });

  app.post("/api/gemini/chat", async (req: Request, res: Response) => {
    try {
      const {
        message,
        history,
        roleId,
        modelId,
        examName,
        daysLeft,
        vaultCount,
        notesCount,
      } = req.body ?? {};

      const userMessage = typeof message === "string" ? message.trim() : "";
      if (!userMessage) {
        res.status(400).json({ error: "Message is required." });
        return;
      }

      const ai = getGenAIClient();

      const allowedModel =
        modelId === "gemini-3.1-flash-lite"
          ? "gemini-3.1-flash-lite"
          : "gemini-4-hydrogen";

      const roleInstructions: Record<string, string> = {
        tutor:
          "You are a rigorous JEE Main & Advanced Concept Tutor inside the JEE Vault workspace. Explain Physics, Chemistry, and Mathematics concepts clearly from first principles, highlight key equations, and walk through reasoning step-by-step without filler.",
        auditor:
          "You are a sharp JEE Trap & PYQ Auditor inside JEE Vault. Spot subtle boundary conditions, frame-of-reference mistakes, sign errors, and common wrong-option traps in JEE problems.",
        coach:
          "You are a practical JEE Exam Strategy Coach inside JEE Vault. Help the student plan revision blocks, balance Notes vs Question Vault drills, and optimize speed and accuracy ahead of their target exam.",
      };

      const baseRole =
        roleInstructions[typeof roleId === "string" ? roleId : "tutor"] ??
        roleInstructions.tutor;

      const safeExam = typeof examName === "string" ? examName : "JEE Main 2028";
      const safeDays = typeof daysLeft === "number" ? daysLeft : 419;
      const safeVault = typeof vaultCount === "number" ? vaultCount : 0;
      const safeNotes = typeof notesCount === "number" ? notesCount : 0;

      const systemInstruction = `${baseRole} Active student context: Targeting ${safeExam} (${safeDays} days left), ${safeNotes} saved notes, ${safeVault} vault questions. Keep answers focused, well-structured, and concise unless the student asks for a full derivation.`;

      const formattedHistory = Array.isArray(history)
        ? history
            .filter(
              (turn: unknown): turn is { role: "user" | "model"; text: string } =>
                Boolean(turn) &&
                typeof turn === "object" &&
                ((turn as { role?: string }).role === "user" ||
                  (turn as { role?: string }).role === "model") &&
                typeof (turn as { text?: string }).text === "string" &&
                (turn as { text: string }).text.trim().length > 0
            )
            .slice(-20)
            .map((turn) => ({
              role: turn.role,
              parts: [{ text: turn.text }],
            }))
        : [];

      const chat = ai.chats.create({
        model: allowedModel,
        history: formattedHistory,
        config: {
          systemInstruction,
          ...(allowedModel === "gemini-4-hydrogen"
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const stream = await chat.sendMessageStream({ message: userMessage });

      for await (const chunk of stream) {
        const text = chunk.text ?? "";
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to get response from Gemini.";
      if (!res.headersSent) {
        const status =
          message.includes("API_KEY") || message.includes("not configured") ? 500 : 502;
        res.status(status).json({ error: message });
      } else {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`JEE Vault server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
