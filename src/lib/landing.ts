const REPO = "tnarnold/sandra-mine";

export function initLanding(locale: "pt" | "en") {
  const isPt = locale === "pt";
  const nf = (n: number, d?: number) =>
    n.toLocaleString(isPt ? "pt-BR" : "en-US", { maximumFractionDigits: d == null ? 0 : d });

  /* ---------- reveal ---------- */
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (es) => {
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
  }

  /* ---------- formatting ---------- */
  const fmtHash = (h: number) => {
    const u = ["H/s", "kH/s", "MH/s", "GH/s", "TH/s", "PH/s", "EH/s", "ZH/s"];
    let i = 0;
    while (h >= 1000 && i < u.length - 1) {
      h /= 1000;
      i++;
    }
    return nf(h, h < 10 ? 2 : h < 100 ? 1 : 0) + " " + u[i];
  };

  const fmtBig = (n: number) => {
    const u: [number, string][] = isPt
      ? [[1e12, " tri"], [1e9, " bi"], [1e6, " mi"]]
      : [[1e12, "T"], [1e9, "B"], [1e6, "M"]];
    for (const [lim, suf] of u) {
      if (n >= lim) return nf(n / lim, 2) + suf;
    }
    return nf(n);
  };

  const fmtDuration = (sec: number) => {
    const y = sec / 31557600;
    if (y >= 1e6) return fmtBig(y) + (isPt ? " anos" : " years");
    if (y >= 2) return nf(y) + (isPt ? " anos" : " years");
    const d = sec / 86400;
    if (d >= 2) return nf(d) + (isPt ? " dias" : " days");
    const h = sec / 3600;
    if (h >= 2) return nf(h, 1) + " h";
    const m = sec / 60;
    if (m >= 1) return nf(m, 1) + " min";
    return nf(sec, 1) + " s";
  };

  const fmtOdds = (p: number) => {
    if (p >= 0.995) return "≈ 100%";
    if (p >= 0.01) return nf(p * 100, 1) + "%";
    return (isPt ? "1 em " : "1 in ") + fmtBig(1 / p);
  };

  /* ---------- live network data ---------- */
  const net = { diff: 1.5e14, hash: null as number | null, height: null as number | null, usd: null as number | null, brl: null as number | null, live: false };
  const getJSON = (url: string) =>
    fetch(url, { cache: "no-store" }).then((r) => {
      if (!r.ok) throw r;
      return r.json();
    });

  const $ = (id: string) => document.getElementById(id);

  function renderTicker() {
    if (net.height && $("t-height")) $("t-height")!.textContent = nf(net.height);
    if (net.hash && $("t-hash")) $("t-hash")!.textContent = fmtHash(net.hash);
    if (net.live && $("t-diff")) $("t-diff")!.textContent = fmtBig(net.diff);
    if (net.usd && $("t-price")) {
      $("t-price")!.textContent = isPt && net.brl ? "R$ " + nf(net.brl) : "$" + nf(net.usd);
    }
    const prize = $("r-prize");
    if (net.usd && prize) {
      const v = 3.125 * (isPt && net.brl ? net.brl : net.usd);
      prize.innerHTML =
        `3.125 BTC<br><span style="font-size:.6em;color:var(--muted)">≈ ${isPt && net.brl ? "R$ " : "$"}${fmtBig(v)}</span>`;
    }
  }

  /* ---------- odds calculator ---------- */
  const range = $("h-range") as HTMLInputElement | null;
  const hOut = $("h-out");
  const presets = document.querySelectorAll<HTMLButtonElement>("#presets button");
  let exactH: number | null = 8e7;
  const hashrate = () => exactH || Math.pow(10, parseFloat(range?.value || "7.903"));

  function renderCalc() {
    const H = hashrate();
    if (hOut) hOut.textContent = fmtHash(H);
    const perBlock = net.diff * 4294967296;
    const t = perBlock / H;
    const pDay = 1 - Math.exp((-H * 86400) / perBlock);
    const pYear = 1 - Math.exp((-H * 31557600) / perBlock);
    if ($("r-time")) $("r-time")!.textContent = fmtDuration(t);
    if ($("r-day")) $("r-day")!.textContent = fmtOdds(pDay);
    if ($("r-year")) $("r-year")!.textContent = fmtOdds(pYear);
  }

  range?.addEventListener("input", () => {
    exactH = null;
    presets.forEach((b) => b.classList.remove("on"));
    renderCalc();
  });
  presets.forEach((b) => {
    b.addEventListener("click", () => {
      presets.forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      exactH = parseFloat(b.getAttribute("data-h") || "8e7");
      if (range) range.value = String(Math.log10(exactH));
      renderCalc();
    });
  });

  /* ---------- downloads (GitHub Releases) ---------- */
  const ua = navigator.userAgent;
  const os = /Mac|iPhone|iPad/.test(ua)
    ? "mac"
    : /Win/.test(ua)
      ? "win"
      : /Linux|X11/.test(ua) && !/Android/.test(ua)
        ? "linux"
        : null;
  const match: Record<string, RegExp> = {
    mac: /macos.*\.dmg$/i,
    win: /windows.*\.zip$/i,
    linux: /SandraMine-[^-]+-linux-x86_64\.tar\.gz$/i,
  };
  const osName: Record<string, string> = { mac: "macOS", win: "Windows", linux: "Linux" };

  if (os) {
    const card = document.querySelector<HTMLElement>(`.dl[data-os="${os}"]`);
    if (card && card.parentNode) {
      card.classList.add("mine");
      card.parentNode.insertBefore(card, card.parentNode.firstChild);
    }
  }

  const fmtSize = (b: number) => nf(b / 1048576, 1) + " MB";

  getJSON(`https://api.github.com/repos/${REPO}/releases?per_page=20`)
    .then((r: any[]) => {
      const releases = r.filter((x) => !x.draft);
      if (!releases.length) return;
      const latest = releases[0];
      document.querySelectorAll(".js-version").forEach((e) => {
        e.textContent = latest.tag_name.replace(/^v/, "");
      });
      document.querySelectorAll(".js-version-full").forEach((e) => {
        e.textContent = latest.tag_name;
      });
      let mine: any = null;
      document.querySelectorAll<HTMLElement>(".dl").forEach((card) => {
        const k = card.getAttribute("data-os") || "";
        const re = match[k];
        if (!re) return;
        const a = (latest.assets || []).find((x: any) => re.test(x.name));
        if (!a) return;
        const fileEl = card.querySelector(".js-file");
        const linkEl = card.querySelector<HTMLAnchorElement>(".js-link");
        if (fileEl) fileEl.textContent = `${a.name} · ${fmtSize(a.size)}`;
        if (linkEl) linkEl.href = a.browser_download_url;
        if (k === os) mine = a;
      });
      const heroBtn = document.querySelector<HTMLAnchorElement>(".js-hero-dl");
      const heroTxt = document.querySelector(".js-hero-dl-text");
      const hint = document.querySelector(".js-os-hint");
      if (mine && heroBtn && heroTxt && hint && os) {
        heroBtn.href = mine.browser_download_url;
        heroTxt.textContent = (isPt ? "Baixar para " : "Download for ") + osName[os];
        hint.textContent = `${latest.tag_name} · ${mine.name} · ${fmtSize(mine.size)}`;
      }
      const list = $("ver-list");
      if (list) {
        list.innerHTML = "";
        releases.forEach((rel) => {
          const row = document.createElement("div");
          row.className = "ver";
          const b = document.createElement("b");
          b.textContent = rel.tag_name;
          row.appendChild(b);
          const d = document.createElement("span");
          d.className = "date";
          d.textContent = new Date(rel.published_at).toLocaleDateString(isPt ? "pt-BR" : "en-US");
          row.appendChild(d);
          (rel.assets || []).forEach((a: any) => {
            const l = document.createElement("a");
            l.href = a.browser_download_url;
            l.textContent = a.name;
            row.appendChild(l);
          });
          const n = document.createElement("a");
          n.href = rel.html_url;
          n.textContent = isPt ? "notas" : "notes";
          row.appendChild(n);
          list.appendChild(row);
        });
      }
    })
    .catch(() => {});

  /* ---------- tray menu preview ---------- */
  let st: any = null;
  const BR = (v: number, d = 0) =>
    v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const brBig = (n: number) => {
    const u: [number, string][] = [[1e12, "tri"], [1e9, "bi"], [1e6, "mi"], [1e3, "mil"]];
    for (const [lim, suf] of u) {
      if (n >= lim) {
        const v = n / lim;
        return BR(v, v < 100 && v % 1 > 0.05 ? 1 : 0) + " " + suf;
      }
    }
    return BR(n);
  };
  const feerate = (f: number) =>
    f >= 10 || Math.abs(f - Math.round(f)) < 0.05 ? BR(Math.round(f)) : BR(f, f < 1 ? 2 : 1);
  const dur = (sec: number) => {
    sec = Math.max(0, sec);
    if (sec < 60) return Math.round(sec) + " s";
    if (sec < 3600) return Math.floor(sec / 60) + " min";
    if (sec < 172800) {
      const m = Math.floor(sec / 60);
      return Math.floor(m / 60) + " h " + ("0" + (m % 60)).slice(-2);
    }
    if (sec < 86400 * 730) return BR(sec / 86400, 1).replace(",0", "") + " dias";
    return brBig(sec / 31557600) + " anos";
  };
  const odds = (p: number) => (p >= 0.01 ? BR(p * 100, 1) + "%" : "1 em " + brBig(1 / p));
  const LEVELS = [
    { dot: "🟢", name: "Livre", color: "#34c759", tier: 3, why: "rede livre, não pague mais" },
    { dot: "🟡", name: "Moderada", color: "#ffcc00", tier: 1, why: "deve confirmar em ~30 min" },
    { dot: "🟠", name: "Congestionada", color: "#ff9500", tier: 2, why: "taxa baixa pode demorar horas" },
    { dot: "🔴", name: "Muito congestionada", color: "#ff3b30", tier: 2, why: "rede cheia: envie só se for urgente" },
  ];
  const level = (fee: number) => {
    const f = Math.round(fee * 10) / 10;
    return f <= 2.49 ? 0 : f <= 10.49 ? 1 : f <= 50.49 ? 2 : 3;
  };
  const barFrac = (f: number) => {
    const seg = (x: number, lo: number, hi: number) => Math.min(1, Math.max(0, (x - lo) / (hi - lo)));
    return f <= 2
      ? 0.25 * seg(f, 0, 2)
      : f <= 10
        ? 0.25 + 0.25 * seg(f, 2, 10)
        : f <= 50
          ? 0.5 + 0.25 * seg(f, 10, 50)
          : 0.75 + 0.25 * seg(f, 50, 300);
  };
  const money = (btc: number) => {
    const brl = isPt && net.brl;
    const p = brl ? net.brl : net.usd;
    if (!p) return "";
    return " ≈ " + (brl ? "R$ " : "US$ ") + BR(btc * p, 2);
  };

  function renderStatus() {
    const clock = new Date();
    if ($("mb-clock")) {
      $("mb-clock")!.textContent = clock.toLocaleTimeString(isPt ? "pt-BR" : "en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }
    if (!st) return;
    const f = st.f,
      m = st.m,
      minFee = f.minimumFee || 1;
    const backlog = (m.fee_histogram || []).reduce(
      (a: number, e: [number, number]) => (e[0] >= minFee ? a + e[1] : a),
      0
    );
    const blocks = backlog / 1e6,
      half = f.halfHourFee,
      lv = LEVELS[level(half)];
    const tiers = [f.fastestFee, f.halfHourFee, f.hourFee, f.economyFee];
    const rec = tiers[lv.tier];
    if ($("mb-title")) $("mb-title")!.textContent = `82.4 MH/s · ⛽${lv.dot} ${feerate(rec)} sat/vB`;
    if ($("m-level")) $("m-level")!.textContent = `${lv.dot} ${lv.name}`;
    const bar = $("m-bar");
    if (bar) {
      bar.style.width = (barFrac(half) * 100).toFixed(1) + "%";
      bar.style.background = lv.color;
    }
    if ($("m-queue")) $("m-queue")!.textContent = `taxa p/ ~30 min: ${feerate(half)} sat/vB`;
    const cheap = m.vsize - backlog;
    if ($("m-mempool")) {
      $("m-mempool")!.textContent =
        `${brBig(m.count)} tx · ${BR(m.vsize / 1e6, 1)} vMB · fila pagante ${BR(blocks, blocks < 10 ? 1 : 0)}${blocks <= 1 ? " bloco" : " blocos"}` +
        (cheap > m.vsize * 0.5 ? ` (maioria abaixo de ${feerate(minFee)} sat/vB)` : "");
    }
    if (st.mb?.[0] && $("m-next")) {
      const nb = st.mb[0],
        fr = nb.feeRange;
      $("m-next")!.textContent = `${feerate(fr[0])} – ${feerate(fr[fr.length - 1])} sat/vB · mediana ${feerate(nb.medianFee)} · ${brBig(nb.nTx)} tx`;
    }
    tiers.forEach((t, i) => {
      const sats = Math.round(t * 141);
      const el = $("m-f" + i);
      if (el) el.textContent = `${feerate(t)} sat/vB · ${BR(sats)} sats${money(sats / 1e8)}`;
    });
    if ($("m-rec")) $("m-rec")!.textContent = `✅ Recomendado: ${feerate(rec)} sat/vB — ${lv.why}`;
    if (st.blocks?.[0] && $("m-block")) {
      const b = st.blocks[0],
        pool = b.extras?.pool?.name || "?";
      $("m-block")!.textContent = `#${BR(b.height)} · ${pool} · há ${dur(Date.now() / 1000 - b.timestamp)}`;
    }
    if (st.adj && $("m-adj")) {
      const a = st.adj;
      $("m-adj")!.textContent = `${BR(a.progressPercent)}% · ${a.difficultyChange >= 0 ? "+" : "−"}${BR(Math.abs(a.difficultyChange), 2)}% em ~${dur(a.remainingTime / 1000)}`;
    }
    const brl = isPt && net.brl;
    if ((net.usd || net.brl) && $("m-price")) {
      $("m-price")!.textContent = brl ? "R$ " + BR(net.brl!) : "US$ " + BR(net.usd!);
    }
    const per = net.diff * 4294967296,
      H = 8.24e7;
    if ($("m-chance")) {
      $("m-chance")!.textContent = `${odds(-Math.expm1((-H * 86400) / per))} · bloco a cada ~${dur(per / H)}`;
    }
    document.querySelectorAll(".levels tr[data-level]").forEach((tr) => {
      tr.classList.toggle("now", +(tr.getAttribute("data-level") || -1) === level(half));
    });
  }

  function loadNet() {
    Promise.allSettled([
      getJSON("https://mempool.space/api/blocks/tip/height"),
      getJSON("https://mempool.space/api/v1/mining/hashrate/3d"),
      getJSON("https://mempool.space/api/v1/prices"),
      getJSON("https://api.coinbase.com/v2/prices/BTC-BRL/spot"),
    ]).then((r) => {
      if (r[0].status === "fulfilled") net.height = r[0].value;
      if (r[1].status === "fulfilled" && r[1].value.currentDifficulty) {
        net.diff = r[1].value.currentDifficulty;
        net.hash = r[1].value.currentHashrate;
        net.live = true;
      }
      if (r[2].status === "fulfilled") net.usd = r[2].value.USD;
      if (r[3].status === "fulfilled") net.brl = parseFloat(r[3].value.data.amount) || null;
      renderTicker();
      renderCalc();
      renderStatus();
    });
  }

  function loadStatus() {
    const B = "https://mempool.space/api";
    Promise.allSettled([
      getJSON(B + "/mempool"),
      getJSON(B + "/v1/fees/recommended"),
      getJSON(B + "/v1/fees/mempool-blocks"),
      getJSON(B + "/v1/blocks"),
      getJSON(B + "/v1/difficulty-adjustment"),
    ]).then((r) => {
      const v = (i: number) => (r[i].status === "fulfilled" ? r[i].value : null);
      if (!v(0) || !v(1)) return;
      st = { m: v(0), f: v(1), mb: v(2), blocks: v(3), adj: v(4) };
      renderStatus();
    });
  }

  renderCalc();
  loadNet();
  setInterval(loadNet, 60000);
  loadStatus();
  setInterval(loadStatus, 30000);
  setInterval(renderStatus, 15000);
}
