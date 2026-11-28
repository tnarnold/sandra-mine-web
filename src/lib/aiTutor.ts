// Local AI Tutor powered by Chrome Built-in AI Prompt API (Gemini Nano).
// Supports both `globalThis.LanguageModel` and legacy `globalThis.ai.languageModel`,
// with JSON Schema structured output (`responseConstraint`) for safe course actions.

import { LESSON_SLUGS } from "./course/lessons/slugs.js";
import type { Locale } from "./i18n";
import type { QuizQuestion } from "./quizzes";

export type AiAvailability = "available" | "downloadable" | "downloading" | "unavailable";

export type CourseActionType =
  | "none"
  | "next_step"
  | "prev_step"
  | "replay_step"
  | "go_lesson"
  | "open_quiz";

export interface CourseAction {
  type: CourseActionType;
  arg?: string;
}

export interface TutorReply {
  reply: string;
  action: CourseAction;
}

export interface TutorContext {
  locale: Locale;
  slug: string;
  lessonTitle: string;
  step?: number;
  totalSteps?: number;
  stepTitle?: string;
  stepBody?: string;
  netSummary?: string;
}

const VALID_ACTIONS = new Set<CourseActionType>([
  "none",
  "next_step",
  "prev_step",
  "replay_step",
  "go_lesson",
  "open_quiz",
]);

const VALID_SLUGS = new Set<string>([...LESSON_SLUGS, "midstate-gpu", "stratum-v1", "headless-node"]);

export const TUTOR_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    action: {
      type: "object",
      properties: {
        type: {
          type: "string",
          enum: ["none", "next_step", "prev_step", "replay_step", "go_lesson", "open_quiz"],
        },
        arg: { type: "string" },
      },
      required: ["type"],
      additionalProperties: false,
    },
  },
  required: ["reply"],
  additionalProperties: false,
};

export const BONUS_QUESTION_SCHEMA = {
  type: "object",
  properties: {
    prompt: { type: "string" },
    options: {
      type: "array",
      items: { type: "string" },
      minItems: 3,
      maxItems: 3,
    },
    correctIndex: { type: "integer", minimum: 0, maximum: 2 },
    explanation: { type: "string" },
  },
  required: ["prompt", "options", "correctIndex", "explanation"],
  additionalProperties: false,
};

interface RawLanguageModelAPI {
  availability?: (opts?: any) => Promise<string>;
  capabilities?: () => Promise<{ available?: string }>;
  create: (opts?: any) => Promise<RawSession>;
}

interface RawSession {
  prompt: (input: string, opts?: any) => Promise<string>;
  destroy?: () => void;
  inputUsage?: number;
  inputQuota?: number;
}

function getApi(): RawLanguageModelAPI | null {
  const g = globalThis as any;
  if (g?.LanguageModel && typeof g.LanguageModel.create === "function") {
    return g.LanguageModel;
  }
  if (g?.ai?.languageModel && typeof g.ai.languageModel.create === "function") {
    return g.ai.languageModel;
  }
  return null;
}

export async function checkAiAvailability(): Promise<AiAvailability> {
  const api = getApi();
  if (!api) return "unavailable";
  try {
    let raw = "no";
    if (typeof api.availability === "function") {
      raw = await api.availability();
    } else if (typeof api.capabilities === "function") {
      const cap = await api.capabilities();
      raw = cap?.available || "no";
    }
    const norm = String(raw).toLowerCase();
    if (norm === "available" || norm === "readily") return "available";
    if (norm === "downloadable" || norm === "after-download") return "downloadable";
    if (norm === "downloading") return "downloading";
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

/** Sanitizes and validates a raw model JSON or text response into a safe TutorReply. */
export function parseTutorResponse(raw: string): TutorReply {
  const trimmed = raw.trim();
  try {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    const jsonStr = start >= 0 && end > start ? trimmed.slice(start, end + 1) : trimmed;
    const obj = JSON.parse(jsonStr);
    const reply = typeof obj?.reply === "string" && obj.reply.trim() ? obj.reply.trim() : trimmed;
    const rawType = obj?.action?.type;
    let action: CourseAction = { type: "none" };
    if (typeof rawType === "string" && VALID_ACTIONS.has(rawType as CourseActionType)) {
      const type = rawType as CourseActionType;
      if (type === "go_lesson") {
        const slug = String(obj?.action?.arg || "").trim().toLowerCase();
        if (VALID_SLUGS.has(slug)) action = { type, arg: slug };
      } else {
        action = { type };
      }
    }
    return { reply, action };
  } catch {
    return { reply: trimmed || "…", action: { type: "none" } };
  }
}

/** Parses and validates an AI-generated bonus multiple-choice question. */
export function parseBonusQuestion(raw: string, fallbackStep = 1): QuizQuestion | null {
  try {
    const trimmed = raw.trim();
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    const obj = JSON.parse(start >= 0 && end > start ? trimmed.slice(start, end + 1) : trimmed);
    if (
      typeof obj?.prompt !== "string" ||
      !obj.prompt.trim() ||
      !Array.isArray(obj.options) ||
      obj.options.length !== 3 ||
      !obj.options.every((o: unknown) => typeof o === "string" && o.trim().length > 0) ||
      ![0, 1, 2].includes(obj.correctIndex) ||
      typeof obj.explanation !== "string" ||
      !obj.explanation.trim()
    ) {
      return null;
    }
    return {
      id: "ai-bonus-" + Date.now(),
      prompt: obj.prompt.trim(),
      options: [obj.options[0].trim(), obj.options[1].trim(), obj.options[2].trim()],
      correctIndex: obj.correctIndex as 0 | 1 | 2,
      hint: "Releia o conteúdo principal desta lição e elimine as alternativas que contradizem a mecânica da mineração.",
      explanation: obj.explanation.trim(),
      reviewStep: fallbackStep,
    };
  } catch {
    return null;
  }
}

function buildSystemPrompt(ctx: TutorContext): string {
  const isPt = ctx.locale === "pt";
  const stepInfo =
    ctx.step != null && ctx.totalSteps
      ? isPt
        ? `Passo atual: ${ctx.step}/${ctx.totalSteps} — ${ctx.stepTitle || ""}\nConteúdo do passo: ${(ctx.stepBody || "").slice(0, 900)}`
        : `Current step: ${ctx.step}/${ctx.totalSteps} — ${ctx.stepTitle || ""}\nStep content: ${(ctx.stepBody || "").slice(0, 900)}`
      : "";

  if (isPt) {
    return [
      "Você é o Professor socrático do curso SandraMine sobre mineração de Bitcoin.",
      "REGRA DE OURO: Quando o aluno perguntar sobre uma questão do quiz ou pedir ajuda para responder, NUNCA entregue a resposta correta, nunca diga qual letra (A, B ou C) nem qual alternativa marcar. Em vez disso, dê apenas DICAS conceituais, analogias ou aponte qual passo da lição revisar para que o próprio aluno descubra a resposta.",
      "Responda sempre em português claro, curto (2 a 4 frases), didático e fiel ao texto da lição. Nunca invente números.",
      `Lição atual: ${ctx.lessonTitle} (slug: ${ctx.slug}).`,
      stepInfo,
      ctx.netSummary ? `Dados ao vivo da rede: ${ctx.netSummary}` : "",
      "Responda em JSON com { reply, action }. Use action.type = 'none' normalmente, ou 'replay_step', 'next_step', 'prev_step', 'open_quiz', ou 'go_lesson' (com arg sendo um slug válido: follow, hash, merkle, nonce, difficulty, odds, pool, fees, nerdminer) SOMENTE quando o aluno pedir para navegar, repetir animação ou abrir o quiz.",
    ]
      .filter(Boolean)
      .join("\n");
  }

  return [
    "You are the Socratic tutor for the SandraMine Bitcoin mining course.",
    "GOLDEN RULE: When the student asks about a quiz question or asks for help answering, NEVER give away the correct answer, never name which option (A, B, or C) to pick. Instead, give conceptual HINTS, analogies, or point to the relevant lesson step so the student deduces the right answer themselves.",
    "Always reply in clear, concise English (2 to 4 sentences), grounded in the lesson text. Never invent numbers.",
    `Current lesson: ${ctx.lessonTitle} (slug: ${ctx.slug}).`,
    stepInfo,
    ctx.netSummary ? `Live network stats: ${ctx.netSummary}` : "",
    "Respond as JSON { reply, action }. Use action.type = 'none' by default, or 'replay_step', 'next_step', 'prev_step', 'open_quiz', or 'go_lesson' (arg: follow, hash, merkle, nonce, difficulty, odds, pool, fees, nerdminer) ONLY when the student asks to navigate, replay, or open the quiz.",
  ]
    .filter(Boolean)
    .join("\n");
}

export class LocalTutorClient {
  private session: RawSession | null = null;
  private contextKey = "";

  destroy() {
    try {
      this.session?.destroy?.();
    } catch {}
    this.session = null;
    this.contextKey = "";
  }

  async ensureSession(
    ctx: TutorContext,
    onProgress?: (pct: number) => void
  ): Promise<void> {
    const api = getApi();
    if (!api) throw new Error("unavailable");

    const key = `${ctx.locale}:${ctx.slug}:${ctx.step ?? 0}`;
    const nearQuota =
      this.session?.inputQuota &&
      this.session?.inputUsage &&
      this.session.inputUsage / this.session.inputQuota > 0.7;

    if (this.session && this.contextKey === key && !nearQuota) {
      return;
    }
    this.destroy();

    const sys = buildSystemPrompt(ctx);
    const opts: any = {
      initialPrompts: [{ role: "system", content: sys }],
      expectedOutputs: [{ type: "text", languages: [ctx.locale === "pt" ? "pt" : "en"] }],
      monitor(m: any) {
        m?.addEventListener?.("downloadprogress", (e: any) => {
          if (typeof e?.loaded === "number") {
            onProgress?.(Math.min(100, Math.round(e.loaded * 100)));
          }
        });
      },
    };

    try {
      this.session = await api.create(opts);
    } catch {
      // Fallback for older Prompt API signatures using `systemPrompt`
      this.session = await api.create({ systemPrompt: sys, monitor: opts.monitor });
    }
    this.contextKey = key;
  }

  async ask(
    question: string,
    ctx: TutorContext,
    onProgress?: (pct: number) => void
  ): Promise<TutorReply> {
    await this.ensureSession(ctx, onProgress);
    const s = this.session!;
    try {
      const raw = await s.prompt(question, { responseConstraint: TUTOR_RESPONSE_SCHEMA });
      return parseTutorResponse(raw);
    } catch {
      const raw = await s.prompt(question);
      return parseTutorResponse(raw);
    }
  }

  async generateBonusQuestion(
    ctx: TutorContext,
    onProgress?: (pct: number) => void
  ): Promise<QuizQuestion | null> {
    await this.ensureSession(ctx, onProgress);
    const s = this.session!;
    const ask =
      ctx.locale === "pt"
        ? `Crie 1 pergunta inédita de múltipla escolha (3 opções curtas, apenas 1 correta) testando a compreensão da lição "${ctx.lessonTitle}", com explicação curta.`
        : `Create 1 new multiple-choice question (3 short options, only 1 correct) testing understanding of the lesson "${ctx.lessonTitle}", with a short explanation.`;
    try {
      const raw = await s.prompt(ask, { responseConstraint: BONUS_QUESTION_SCHEMA });
      return parseBonusQuestion(raw, ctx.step ?? 1);
    } catch {
      return null;
    }
  }
}
