import { sha256, sha256d, utf8, displayHex } from "./course/sha256.js";

export interface Challenge {
  quest: string;
  bits: number;
  passportId: string;
}

export interface Receipt extends Challenge {
  en2: number;
  nonce: number;
}

export interface VerifyResult {
  valid: boolean;
  reason?: string;
  receipt?: Receipt;
  hashHex?: string;
  zeroBits?: number;
}

const QUEST_RE = /^[a-z0-9-]{1,24}$/;
const PASSPORT_RE = /^[a-f0-9]{8,16}$/;
const HEX_U64_RE = /^[0-9a-f]{1,16}$/;
const HEX_U32_RE = /^[0-9a-f]{1,8}$/;

/** Protocol constants — MUST match `core/src/challenge.rs` bit-for-bit. */
export const HEADER_VERSION = 0x20000000;
export const HEADER_NTIME = 0x69290000;
export const HEADER_NBITS = 0x1d00ffff;

export function formatChallenge(c: Challenge): string {
  return `SM1:${c.quest}:${c.bits}:${c.passportId.toLowerCase()}`;
}

export function formatReceipt(r: Receipt): string {
  const en2Hex = Math.max(0, Math.floor(r.en2)).toString(16);
  const nonceHex = (r.nonce >>> 0).toString(16).padStart(8, "0");
  return `${formatChallenge(r)}:${en2Hex}:${nonceHex}`;
}

export function parseChallenge(raw: string): Challenge | null {
  const parts = raw.trim().split(":");
  if (parts.length !== 4 || parts[0] !== "SM1") return null;
  const [, quest, bitsStr, passportId] = parts;
  if (!QUEST_RE.test(quest)) return null;
  if (!/^\d+$/.test(bitsStr)) return null;
  const bits = Number.parseInt(bitsStr, 10);
  if (bits < 1 || bits > 64) return null;
  const pid = passportId.toLowerCase();
  if (!PASSPORT_RE.test(pid)) return null;
  return { quest, bits, passportId: pid };
}

export function parseReceipt(raw: string): Receipt | null {
  const parts = raw.trim().split(":");
  if (parts.length !== 6 || parts[0] !== "SM1") return null;
  const base = parseChallenge(parts.slice(0, 4).join(":"));
  if (!base) return null;
  const en2Str = parts[4].toLowerCase();
  const nonceStr = parts[5].toLowerCase();
  if (!HEX_U64_RE.test(en2Str) || !HEX_U32_RE.test(nonceStr)) return null;
  const en2 = Number.parseInt(en2Str, 16);
  const nonce = Number.parseInt(nonceStr, 16) >>> 0;
  if (!Number.isSafeInteger(en2) || en2 < 0) return null;
  return { ...base, en2, nonce };
}

/**
 * Deterministic 80-byte Bitcoin block header for a course challenge.
 * Identical layout to `sandra-core::challenge::build_header`.
 */
export function buildChallengeHeader(
  quest: string,
  passportId: string,
  en2: number,
  nonce: number
): Uint8Array {
  const header = new Uint8Array(80);
  const dv = new DataView(header.buffer);
  const pid = passportId.toLowerCase();
  const en2Hex = Math.max(0, Math.floor(en2)).toString(16);

  const prevHash = sha256(utf8(`sandra-mine:quest:v1:${quest}`));
  const merkleRoot = sha256(utf8(`sandra-mine:passport:v1:${pid}:${en2Hex}`));

  dv.setUint32(0, HEADER_VERSION, true);
  header.set(prevHash, 4);
  header.set(merkleRoot, 36);
  dv.setUint32(68, HEADER_NTIME, true);
  dv.setUint32(72, HEADER_NBITS, true);
  dv.setUint32(76, nonce >>> 0, true);
  return header;
}

/** Leading zero bits of the displayed (byte-reversed) SHA-256d hash. */
export function leadingZeroBits(hash: Uint8Array): number {
  let zeros = 0;
  for (let i = 31; i >= 0; i--) {
    const b = hash[i];
    if (b === 0) {
      zeros += 8;
      continue;
    }
    return zeros + Math.clz32(b) - 24;
  }
  return zeros;
}

export function hashHeader(header: Uint8Array): { hash: Uint8Array; hashHex: string; zeroBits: number } {
  const hash = sha256d(header);
  return {
    hash,
    hashHex: displayHex(hash),
    zeroBits: leadingZeroBits(hash),
  };
}

/**
 * Verifies a receipt string against expected quest, minimum bits, and passport ID.
 */
export function verifyReceipt(
  raw: string,
  expected?: Partial<Challenge>
): VerifyResult {
  const receipt = parseReceipt(raw);
  if (!receipt) {
    return { valid: false, reason: "invalid_format" };
  }
  if (expected?.quest && receipt.quest !== expected.quest) {
    return { valid: false, reason: "wrong_quest", receipt };
  }
  if (expected?.passportId && receipt.passportId !== expected.passportId.toLowerCase()) {
    return { valid: false, reason: "wrong_passport", receipt };
  }
  const requiredBits = Math.max(receipt.bits, expected?.bits ?? 0);
  if (receipt.bits < (expected?.bits ?? 0)) {
    return { valid: false, reason: "bits_too_low", receipt };
  }
  const header = buildChallengeHeader(receipt.quest, receipt.passportId, receipt.en2, receipt.nonce);
  const { hashHex, zeroBits } = hashHeader(header);
  if (zeroBits < requiredBits) {
    return { valid: false, reason: "insufficient_pow", receipt, hashHex, zeroBits };
  }
  return { valid: true, receipt, hashHex, zeroBits };
}

/**
 * Synchronous small-difficulty solver for browser mini-challenges (12..18 bits) and tests.
 */
export function solveChallengeSync(
  challenge: Challenge,
  maxAttempts = 200_000,
  startNonce = 0
): { receipt: Receipt; hashHex: string; zeroBits: number; attempts: number } | null {
  const header = buildChallengeHeader(challenge.quest, challenge.passportId, 0, startNonce);
  const dv = new DataView(header.buffer);
  for (let i = 0; i < maxAttempts; i++) {
    const nonce = (startNonce + i) >>> 0;
    dv.setUint32(76, nonce, true);
    const hash = sha256d(header);
    const zeroBits = leadingZeroBits(hash);
    if (zeroBits >= challenge.bits) {
      return {
        receipt: { ...challenge, en2: 0, nonce },
        hashHex: displayHex(hash),
        zeroBits,
        attempts: i + 1,
      };
    }
  }
  return null;
}
