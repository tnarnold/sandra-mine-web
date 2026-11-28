import { describe, expect, test } from "bun:test";
import { LESSON_SLUGS } from "./course/lessons/slugs.js";
import { LESSONS } from "./course/lessons/index.js";
import { getLessonQuiz, getLessonQuickQA, QUIZ_PASS_MIN } from "./quizzes";
import { createPassport, exportPassportCode, importPassportCode, isQuizPassed } from "./passport";
import { parseBonusQuestion, parseTutorResponse } from "./aiTutor";

describe("Lesson quizzes", () => {
  test("every foundational lesson has 3 valid questions in PT and EN with valid reviewStep", () => {
    for (const slug of LESSON_SLUGS) {
      const mod = LESSONS.find((l) => l.slug === slug)?.module;
      expect(mod).toBeDefined();
      const totalSteps = mod!.steps.length;

      for (const locale of ["pt", "en"] as const) {
        const qs = getLessonQuiz(slug, locale);
        expect(qs.length).toBe(3);
        expect(QUIZ_PASS_MIN).toBeLessThanOrEqual(qs.length);
        for (const q of qs) {
          expect(q.prompt.trim().length).toBeGreaterThan(10);
          expect(q.options.length).toBe(3);
          for (const opt of q.options) expect(opt.trim().length).toBeGreaterThan(2);
          expect([0, 1, 2]).toContain(q.correctIndex);
          expect(q.explanation.trim().length).toBeGreaterThan(10);
          expect(q.reviewStep).toBeGreaterThanOrEqual(1);
          expect(q.reviewStep).toBeLessThanOrEqual(totalSteps);
        }
        expect(getLessonQuickQA(slug, locale).length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  test("passport export/import preserves quizPassed and quizScore", () => {
    const p = createPassport("Aluno");
    p.lessons.hash = { max: 5, done: true, quizPassed: true, quizScore: 3, quizTotal: 3 };
    const code = exportPassportCode(p);
    const res = importPassportCode(code);
    expect(res.ok).toBe(true);
    expect(isQuizPassed(res.passport!, "hash")).toBe(true);
    expect(res.passport!.lessons.hash.quizScore).toBe(3);
  });
});

describe("Local AI Tutor parsers", () => {
  test("parseTutorResponse accepts valid structured actions and sanitizes unknown ones", () => {
    const ok = parseTutorResponse('{"reply":"Repetindo!","action":{"type":"replay_step"}}');
    expect(ok).toEqual({ reply: "Repetindo!", action: { type: "replay_step" } });

    const nav = parseTutorResponse('```json\n{"reply":"Abrindo nonce","action":{"type":"go_lesson","arg":"nonce"}}\n```');
    expect(nav).toEqual({ reply: "Abrindo nonce", action: { type: "go_lesson", arg: "nonce" } });

    const badSlug = parseTutorResponse('{"reply":"Oi","action":{"type":"go_lesson","arg":"../../etc/passwd"}}');
    expect(badSlug).toEqual({ reply: "Oi", action: { type: "none" } });

    const badAct = parseTutorResponse('{"reply":"Oi","action":{"type":"eval_js","arg":"alert(1)"}}');
    expect(badAct).toEqual({ reply: "Oi", action: { type: "none" } });

    const plain = parseTutorResponse("O efeito avalanche muda metade dos bits.");
    expect(plain).toEqual({ reply: "O efeito avalanche muda metade dos bits.", action: { type: "none" } });
  });

  test("parseBonusQuestion validates AI-generated multiple-choice output", () => {
    const valid = parseBonusQuestion(
      JSON.stringify({
        prompt: "Quantos bytes tem o cabeçalho de um bloco Bitcoin?",
        options: ["32 bytes", "80 bytes", "1024 bytes"],
        correctIndex: 1,
        explanation: "O cabeçalho fixo sempre tem 80 bytes.",
      }),
      5
    );
    expect(valid).not.toBeNull();
    expect(valid!.correctIndex).toBe(1);
    expect(valid!.reviewStep).toBe(5);

    expect(parseBonusQuestion('{"prompt":"x","options":["a","b"],"correctIndex":0,"explanation":"y"}')).toBeNull();
    expect(parseBonusQuestion('{"prompt":"x","options":["a","b","c"],"correctIndex":5,"explanation":"y"}')).toBeNull();
    expect(parseBonusQuestion("not json")).toBeNull();
  });
});
