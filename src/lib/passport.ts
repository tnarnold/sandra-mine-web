import { verifyReceipt, formatChallenge } from "./pow";
import { QUEST_BY_ID, QUESTS, type QuestId } from "./quests";
import { LESSON_SLUGS } from "./course/lessons/slugs.js";

export interface PoolProof {
  method: "pool";
  pool: "public-pool" | "ckpool";
  addressHint: string;
  bestDiff: number;
  workers: number;
  verifiedAt: string;
}

export interface PowProof {
  method: "pow";
  receipt: string;
  hashHex: string;
  zeroBits: number;
  verifiedAt: string;
}

export type QuestProof = PowProof | PoolProof;

export interface LessonProgress {
  max: number;
  done: boolean;
  quizPassed?: boolean;
  quizScore?: number;
  quizTotal?: number;
}

export interface Passport {
  v: 1;
  id: string;
  name: string;
  createdAt: string;
  lessons: Record<string, LessonProgress>;
  proofs: Partial<Record<QuestId, QuestProof>>;
}

const STORAGE_KEY = "sandramine.passport.v1";
const LEGACY_PROGRESS_KEY = "course.progress";

function randomPassportId(): string {
  const bytes = new Uint8Array(4);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 4; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function loadLegacyProgress(): Record<string, { max: number; done: boolean }> {
  try {
    const raw = localStorage.getItem(LEGACY_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function createPassport(name = ""): Passport {
  return {
    v: 1,
    id: randomPassportId(),
    name: name.trim().slice(0, 40),
    createdAt: new Date().toISOString().slice(0, 10),
    lessons: typeof localStorage !== "undefined" ? loadLegacyProgress() : {},
    proofs: {},
  };
}

export function loadPassport(): Passport {
  if (typeof localStorage === "undefined") return createPassport();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Passport;
      if (parsed && parsed.v === 1 && typeof parsed.id === "string" && /^[a-f0-9]{8,16}$/.test(parsed.id)) {
        parsed.lessons ||= {};
        parsed.proofs ||= {};
        return parsed;
      }
    }
  } catch {
    // ignore corrupt storage and recreate
  }
  const fresh = createPassport();
  savePassport(fresh);
  return fresh;
}

export function savePassport(p: Passport): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    window.dispatchEvent(new CustomEvent("passport:change", { detail: p }));
  } catch {
    // quota / private mode
  }
}

export function setPassportName(name: string): Passport {
  const p = loadPassport();
  p.name = name.trim().slice(0, 40);
  savePassport(p);
  return p;
}

export function recordLessonStep(slug: string, stepIndex: number, totalSteps: number): Passport {
  const p = loadPassport();
  const cur = p.lessons[slug] || { max: 0, done: false };
  cur.max = Math.max(cur.max, stepIndex + 1);
  if (stepIndex + 1 >= totalSteps) cur.done = true;
  p.lessons[slug] = cur;
  savePassport(p);
  return p;
}

export function recordQuizResult(slug: string, score: number, total: number, passed: boolean): Passport {
  const p = loadPassport();
  const cur = p.lessons[slug] || { max: 0, done: true };
  cur.done = true;
  cur.quizTotal = total;
  cur.quizScore = Math.max(cur.quizScore ?? 0, score);
  cur.quizPassed = Boolean(cur.quizPassed || passed);
  p.lessons[slug] = cur;
  savePassport(p);
  return p;
}

export function isQuizPassed(p: Passport, slug: string): boolean {
  const st = p.lessons[slug];
  if (!st?.quizPassed) return false;
  if (typeof st.quizTotal === "number" && st.quizTotal > 0) {
    return (st.quizScore ?? 0) >= st.quizTotal;
  }
  return true;
}

/**
 * Sequential lesson unlock: lesson 01 (`follow`) is always open;
 * lesson N requires 100% on lesson N-1's quiz.
 */
export function isLessonUnlocked(p: Passport, slug: string): boolean {
  const idx = LESSON_SLUGS.indexOf(slug);
  if (idx <= 0) return true;
  return isQuizPassed(p, LESSON_SLUGS[idx - 1]);
}

export function previousLessonSlug(slug: string): string | null {
  const idx = LESSON_SLUGS.indexOf(slug);
  return idx > 0 ? LESSON_SLUGS[idx - 1] : null;
}

export function challengeForQuest(p: Passport, questId: QuestId): string {
  const q = QUEST_BY_ID[questId];
  return formatChallenge({ quest: q.powQuest, bits: q.powBits, passportId: p.id });
}

export function isQuestCompleted(p: Passport, questId: QuestId): boolean {
  const proof = p.proofs[questId];
  if (!proof) return false;
  const q = QUEST_BY_ID[questId];
  if (proof.method === "pow") {
    return verifyReceipt(proof.receipt, {
      quest: q.powQuest,
      bits: q.powBits,
      passportId: p.id,
    }).valid;
  }
  if (!q.poolCheck) return false;
  return proof.bestDiff >= q.poolCheck.minBestDiff && proof.workers >= q.poolCheck.minWorkers;
}

export function recordPowReceipt(
  questId: QuestId,
  rawReceipt: string
): { ok: boolean; reason?: string; passport: Passport; hashHex?: string; zeroBits?: number } {
  const p = loadPassport();
  const q = QUEST_BY_ID[questId];
  const res = verifyReceipt(rawReceipt, {
    quest: q.powQuest,
    bits: q.powBits,
    passportId: p.id,
  });
  if (!res.valid || !res.receipt || !res.hashHex || res.zeroBits == null) {
    return { ok: false, reason: res.reason, passport: p, hashHex: res.hashHex, zeroBits: res.zeroBits };
  }
  p.proofs[questId] = {
    method: "pow",
    receipt: rawReceipt.trim(),
    hashHex: res.hashHex,
    zeroBits: res.zeroBits,
    verifiedAt: new Date().toISOString().slice(0, 10),
  };
  savePassport(p);
  return { ok: true, passport: p, hashHex: res.hashHex, zeroBits: res.zeroBits };
}

export function recordPoolProof(
  questId: QuestId,
  proof: Omit<PoolProof, "method" | "verifiedAt">
): Passport {
  const p = loadPassport();
  p.proofs[questId] = {
    method: "pool",
    ...proof,
    verifiedAt: new Date().toISOString().slice(0, 10),
  };
  savePassport(p);
  return p;
}

export function advancedQuestsDone(p: Passport): QuestId[] {
  return (["lab-pow", "stratum-pool", "fleet-headless"] as QuestId[]).filter((id) =>
    isQuestCompleted(p, id)
  );
}

export function hasCertificate(p: Passport): boolean {
  return advancedQuestsDone(p).length === 3;
}

/** Portable Base64URL encoding for Passport backup & shareable Certificate URLs. */
function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64: string): string {
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function exportPassportCode(p: Passport): string {
  return "SMP1." + toBase64Url(JSON.stringify(p));
}

export function importPassportCode(raw: string): { ok: boolean; passport?: Passport; reason?: string } {
  const trimmed = raw.trim();
  const payload = trimmed.startsWith("SMP1.") ? trimmed.slice(5) : trimmed;
  try {
    const json = payload.startsWith("{") ? payload : fromBase64Url(payload);
    const parsed = JSON.parse(json) as Passport;
    if (!parsed || parsed.v !== 1 || !/^[a-f0-9]{8,16}$/.test(parsed.id || "")) {
      return { ok: false, reason: "invalid_passport" };
    }
    // Re-validate every PoW proof on import so tampered codes are rejected
    const cleanProofs: Passport["proofs"] = {};
    for (const q of QUESTS) {
      const pr = parsed.proofs?.[q.id];
      if (!pr) continue;
      if (pr.method === "pow") {
        const res = verifyReceipt(pr.receipt, {
          quest: q.powQuest,
          bits: q.powBits,
          passportId: parsed.id,
        });
        if (res.valid && res.hashHex && res.zeroBits != null) {
          cleanProofs[q.id] = {
            method: "pow",
            receipt: pr.receipt,
            hashHex: res.hashHex,
            zeroBits: res.zeroBits,
            verifiedAt: pr.verifiedAt || new Date().toISOString().slice(0, 10),
          };
        }
      } else if (pr.method === "pool" && q.poolCheck) {
        if (pr.bestDiff >= q.poolCheck.minBestDiff && pr.workers >= q.poolCheck.minWorkers) {
          cleanProofs[q.id] = pr;
        }
      }
    }
    const clean: Passport = {
      v: 1,
      id: parsed.id.toLowerCase(),
      name: String(parsed.name || "").trim().slice(0, 40),
      createdAt: String(parsed.createdAt || new Date().toISOString().slice(0, 10)).slice(0, 10),
      lessons: parsed.lessons && typeof parsed.lessons === "object" ? parsed.lessons : {},
      proofs: cleanProofs,
    };
    return { ok: true, passport: clean };
  } catch {
    return { ok: false, reason: "parse_error" };
  }
}
