// Interactive SVG player for lessons 01..09 inside Astro routes (/pt/curso/[slug], /en/course/[slug]).
import { setLang, t } from "./course/i18n/index.js";
import { LESSONS } from "./course/lessons/index.js";
import { net, loadNet, onNet } from "./course/net.js";
import { netVars } from "./course/fmt.js";
import { reducedMotion } from "./course/svg.js";
import { recordLessonStep, loadPassport, isQuizPassed } from "./passport";
import { paths, courseLang, url, type Locale } from "./i18n";
import { getLessonQuiz } from "./quizzes";

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] || c);

function markup(s: string, vars: Record<string, string>, locale: Locale): string {
  const p = paths(locale);
  return String(s)
    .split(/\n\n+/)
    .map(
      (para) =>
        "<p>" +
        esc(para)
          .replace(/\{(\w+)\}/g, (m, k) => (k in vars ? `<span class="v">${esc(String(vars[k]))}</span>` : m))
          .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
          .replace(/`(.+?)`/g, "<code>$1</code>")
          .replace(/\[([^\]]+)\]\(((?:#\/|\.\.\/|https:\/\/)[^)\s]*)\)/g, (_, txt, url) => {
            let href = url;
            if (url.startsWith("#/")) {
              const slug = url.slice(2).split("/")[0];
              href = slug ? p.lesson(slug) : p.course;
            } else if (url.startsWith("../")) {
              href = p.home + url.slice(3);
            }
            return `<a href="${href}"${href.startsWith("https") ? ' rel="noopener"' : ""}>${txt}</a>`;
          })
          .replace(/\n/g, "<br>") +
        "</p>"
    )
    .join("");
}

export async function mountLessonPlayer(rootEl: HTMLElement, slug: string, locale: Locale) {
  await setLang(courseLang(locale));
  const index = LESSONS.findIndex((l) => l.slug === slug && l.module);
  if (index < 0) return;

  const L = LESSONS[index];
  const mod = L.module!;
  const total = mod.steps.length;
  const p = paths(locale);

  const svg = rootEl.querySelector<SVGSVGElement>(".stage svg")!;
  const controls = rootEl.querySelector<HTMLElement>(".controls")!;
  const stepno = rootEl.querySelector<HTMLElement>(".stepno")!;
  const h2 = rootEl.querySelector<HTMLElement>(".panel h2")!;
  const body = rootEl.querySelector<HTMLElement>(".panel .body")!;
  const more = rootEl.querySelector<HTMLDetailsElement>(".panel .more")!;
  const moreBody = rootEl.querySelector<HTMLElement>(".panel .more div")!;
  const dots = rootEl.querySelector<HTMLElement>(".dots")!;
  const prevBtn = rootEl.querySelector<HTMLButtonElement>(".prev")!;
  const replayBtn = rootEl.querySelector<HTMLButtonElement>(".replay")!;
  const nextLink = rootEl.querySelector<HTMLAnchorElement>(".next")!;
  const offlineBar = document.getElementById("offline");

  const memo: Record<string, any> = {};
  let gen = 0;
  let step = 0;
  let stepVars: Record<string, any> = {};
  let netHooks: Array<(n: typeof net) => void> = [];

  const parseStepFromHash = () => {
    const m = location.hash.match(/^#(?:step-)?(\d+)$/);
    if (!m) return 0;
    return Math.min(total - 1, Math.max(0, parseInt(m[1], 10) - 1));
  };

  const allVars = () => ({ ...netVars(net), ...stepVars });

  function renderText() {
    const sk = `lessons.${L.slug}.steps.${step}`;
    const v = allVars();
    stepno.innerHTML = `<span class="idx">${esc(t("ui.step_n", { n: step + 1, total }))}</span>`;
    h2.textContent = t(sk + ".title");
    body.innerHTML = markup(t(sk + ".body"), v, locale);
    const moreTxt = t(sk + ".more");
    const hasMore = moreTxt !== sk + ".more";
    more.hidden = !hasMore;
    if (hasMore) moreBody.innerHTML = markup(moreTxt, v, locale);

    window.dispatchEvent(
      new CustomEvent("course:stepchange", {
        detail: {
          locale,
          slug: L.slug,
          lessonTitle: t(`lessons.${L.slug}.title`),
          step: step + 1,
          totalSteps: total,
          stepTitle: t(sk + ".title"),
          stepBody: t(sk + ".body"),
          netSummary: `block #${v.height}, diff ${v.difficulty}, fee ${v.feeFast} sat/vB`,
        },
      })
    );
  }

  function renderNav() {
    dots.replaceChildren(
      ...mod.steps.map((_: unknown, i: number) => {
        const a = document.createElement("a");
        a.href = `#${i + 1}`;
        a.className = i === step ? "on" : i < step ? "past" : "";
        a.setAttribute("aria-label", t("ui.step_n", { n: i + 1, total }));
        a.addEventListener("click", (e) => {
          e.preventDefault();
          go(i);
        });
        return a;
      })
    );
    prevBtn.disabled = step === 0;
    const isLast = step === total - 1;
    const nextLesson = LESSONS.slice(index + 1).find((l) => l.module);
    const hasQuiz = getLessonQuiz(L.slug, locale).length > 0;
    const quizOk = !hasQuiz || isQuizPassed(loadPassport(), L.slug);

    delete nextLink.dataset.openQuiz;
    if (!isLast) {
      nextLink.textContent = t("ui.next") + " →";
      nextLink.href = `#${step + 2}`;
      nextLink.dataset.localStep = String(step + 1);
    } else if (!quizOk) {
      nextLink.textContent = (locale === "pt" ? "Fazer Quiz da Lição" : "Take Lesson Quiz") + " →";
      nextLink.href = "#lesson-quiz";
      nextLink.dataset.openQuiz = "1";
      delete nextLink.dataset.localStep;
    } else if (nextLesson) {
      nextLink.textContent = t("ui.next_lesson") + " →";
      nextLink.href = p.lesson(nextLesson.slug);
      delete nextLink.dataset.localStep;
    } else {
      nextLink.textContent = (locale === "pt" ? "Ir para Missões Avançadas" : "Go to Advanced Quests") + " →";
      nextLink.href = p.course + "#advanced";
      delete nextLink.dataset.localStep;
    }
  }

  async function playStep() {
    const my = ++gen;
    stepVars = {};
    netHooks = [];
    svg.replaceChildren();
    controls.replaceChildren();
    const reduced = reducedMotion();

    const mk = (animate: boolean) => ({
      animate,
      alive: () => my === gen,
      wait: (ms: number) =>
        animate && !reduced
          ? new Promise<void>((res) => setTimeout(() => my === gen && res(), ms))
          : Promise.resolve(),
      loop: (fn: (dt: number) => void) => {
        let last = performance.now();
        const tick = (now: number) => {
          if (my !== gen) return;
          fn(Math.min(0.1, (now - last) / 1000));
          last = now;
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      every: (ms: number, fn: () => void) => {
        const id = setInterval(() => (my === gen ? fn() : clearInterval(id)), ms);
      },
      label: (k: string, v?: Record<string, any>) => t(`lessons.${L.slug}.labels.${k}`, v),
      asset: (path: string) => url(path),
      lessonUrl: (targetSlug: string) => p.lesson(targetSlug),
      setVars: (v: Record<string, any>) => {
        if (my === gen) {
          stepVars = { ...stepVars, ...v };
          renderText();
        }
      },
      onNet: (fn: (n: typeof net) => void) => netHooks.push(fn),
      memo,
      controls,
      net,
      reduced,
    });

    renderText();
    renderNav();
    recordLessonStep(L.slug, step, total);

    const scene = mod.build(svg, mk(false));
    for (let j = 0; j < step; j++) {
      await mod.steps[j](scene, mk(false));
      if (my !== gen) return;
    }
    await mod.steps[step](scene, mk(true));
  }

  function go(next: number) {
    if (next < 0 || next >= total) return;
    step = next;
    history.replaceState(null, "", `#${step + 1}`);
    playStep();
  }

  prevBtn.addEventListener("click", () => go(step - 1));
  replayBtn.addEventListener("click", () => playStep());
  nextLink.addEventListener("click", (e) => {
    if (nextLink.dataset.openQuiz) {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("course:openquiz"));
      return;
    }
    if (nextLink.dataset.localStep != null) {
      e.preventDefault();
      go(parseInt(nextLink.dataset.localStep, 10));
    }
  });

  window.addEventListener("passport:change", () => renderNav());

  // Allow AI Tutor & LessonQuiz to drive navigation/animations safely
  window.addEventListener("course:action", ((e: CustomEvent<{ type: string; arg?: string }>) => {
    const act = e.detail;
    if (!act) return;
    switch (act.type) {
      case "replay_step":
        playStep();
        break;
      case "next_step":
        if (step + 1 < total) go(step + 1);
        else window.dispatchEvent(new CustomEvent("course:openquiz"));
        break;
      case "prev_step":
        if (step > 0) go(step - 1);
        break;
      case "goto_step": {
        const target = parseInt(String(act.arg || "1"), 10) - 1;
        if (!Number.isNaN(target)) go(Math.min(total - 1, Math.max(0, target)));
        window.scrollTo({ top: 0, behavior: "smooth" });
        break;
      }
      case "go_lesson":
        if (act.arg) window.location.href = p.lesson(act.arg);
        break;
      case "open_quiz":
        window.dispatchEvent(new CustomEvent("course:openquiz"));
        break;
    }
  }) as EventListener);

  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target as HTMLElement)?.tagName || "";
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      nextLink.click();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(step - 1);
    } else if (e.key === "r" || e.key === "R") {
      playStep();
    }
  });

  window.addEventListener("hashchange", () => {
    const s = parseStepFromHash();
    if (s !== step) {
      step = s;
      playStep();
    }
  });

  onNet(() => {
    if (offlineBar) {
      offlineBar.hidden = !net.loaded || net.live;
      offlineBar.textContent = t("ui.offline");
    }
    renderText();
    netHooks.forEach((fn) => fn(net));
  });

  step = parseStepFromHash();
  await playStep();
  loadNet();
}
