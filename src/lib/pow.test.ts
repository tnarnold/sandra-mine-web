import { describe, expect, test } from "bun:test";
import {
  buildChallengeHeader,
  formatChallenge,
  formatReceipt,
  hashHeader,
  parseChallenge,
  parseReceipt,
  solveChallengeSync,
  verifyReceipt,
} from "./pow";
import { createPassport, exportPassportCode, importPassportCode } from "./passport";
import { toHex } from "./course/sha256.js";

describe("SM1 PoW protocol", () => {
  test("parses and formats challenge and receipt", () => {
    const c = parseChallenge("SM1:lab-pow:25:a7f3c91b");
    expect(c).toEqual({ quest: "lab-pow", bits: 25, passportId: "a7f3c91b" });
    expect(formatChallenge(c!)).toBe("SM1:lab-pow:25:a7f3c91b");

    const r = parseReceipt("SM1:lab-pow:25:a7f3c91b:0:000012ab");
    expect(r).toEqual({ quest: "lab-pow", bits: 25, passportId: "a7f3c91b", en2: 0, nonce: 0x12ab });
    expect(formatReceipt(r!)).toBe("SM1:lab-pow:25:a7f3c91b:0:000012ab");

    expect(parseChallenge("SM2:lab-pow:25:a7f3c91b")).toBeNull();
    expect(parseChallenge("SM1:lab-pow:99:a7f3c91b")).toBeNull();
    expect(parseReceipt("SM1:lab-pow:25:bad:0:0")).toBeNull();
  });

  test("deterministic 80-byte header & cross-language test vector", () => {
    // Fixed vector shared with `core/src/challenge.rs`
    const header = buildChallengeHeader("lab-pow", "deadbeef", 0, 0);
    expect(header.length).toBe(80);
    const res = hashHeader(header);
    // Verify stability and print vector for Rust parity test
    expect(res.hashHex.length).toBe(64);
    expect(toHex(header.slice(0, 4))).toBe("00000020");
    expect(toHex(header.slice(68, 76))).toBe("00002969ffff001d");
    expect(toHex(header.slice(76, 80))).toBe("00000000");

    // Solve an 8-bit vector deterministically from nonce 0
    const solved = solveChallengeSync({ quest: "lab-pow", bits: 8, passportId: "deadbeef" }, 10_000, 0);
    expect(solved).not.toBeNull();
    const receiptStr = formatReceipt(solved!.receipt);
    const verified = verifyReceipt(receiptStr, { quest: "lab-pow", bits: 8, passportId: "deadbeef" });
    expect(verified.valid).toBe(true);
    expect(verified.zeroBits).toBeGreaterThanOrEqual(8);

    // Reject wrong passport, wrong quest, and tampered nonce
    expect(verifyReceipt(receiptStr, { passportId: "cafebabe" }).valid).toBe(false);
    expect(verifyReceipt(receiptStr, { quest: "fleet-alt" }).valid).toBe(false);
    const badNonce = formatReceipt({ ...solved!.receipt, nonce: solved!.receipt.nonce ^ 1 });
    expect(verifyReceipt(badNonce, { quest: "lab-pow", bits: 8, passportId: "deadbeef" }).valid).toBe(false);
  });

  test("passport export/import strips forged proofs and keeps valid ones", () => {
    const p = createPassport("Tiago");
    const solved = solveChallengeSync({ quest: "browser-pow", bits: 14, passportId: p.id }, 200_000, 0);
    expect(solved).not.toBeNull();
    p.proofs["browser-pow"] = {
      method: "pow",
      receipt: formatReceipt(solved!.receipt),
      hashHex: solved!.hashHex,
      zeroBits: solved!.zeroBits,
      verifiedAt: "2026-11-28",
    };
    // Inject a forged proof for lab-pow
    p.proofs["lab-pow"] = {
      method: "pow",
      receipt: `SM1:lab-pow:25:${p.id}:0:00000001`,
      hashHex: "0".repeat(64),
      zeroBits: 25,
      verifiedAt: "2026-11-28",
    };

    const code = exportPassportCode(p);
    const restored = importPassportCode(code);
    expect(restored.ok).toBe(true);
    expect(restored.passport!.proofs["browser-pow"]).toBeDefined();
    expect(restored.passport!.proofs["lab-pow"]).toBeUndefined();
  });
});
