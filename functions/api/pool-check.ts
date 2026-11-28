// Cloudflare Pages Function: GET /api/pool-check?pool=public-pool|ckpool&address=<btc>
// Lightweight CORS proxy that mirrors `core/src/fleet.rs` active-worker & bestDiff parsing.

const ACTIVE_MS = 15 * 60 * 1000;
const BTC_ADDR_RE = /^(bc1[a-z0-9]{25,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/;

function num(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "string") {
    const n = Number.parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=60",
      "access-control-allow-origin": "*",
    },
  });
}

export const onRequestGet = async (context: { request: Request }) => {
  const url = new URL(context.request.url);
  const address = (url.searchParams.get("address") || "").trim();
  const pool = url.searchParams.get("pool") === "ckpool" ? "ckpool" : "public-pool";

  if (!BTC_ADDR_RE.test(address)) {
    return json({ ok: false, error: "Invalid Bitcoin address" }, 400);
  }

  const upstream =
    pool === "ckpool"
      ? `https://solo.ckpool.org/users/${encodeURIComponent(address)}`
      : `https://public-pool.io:40557/api/client/${encodeURIComponent(address)}`;

  try {
    const resp = await fetch(upstream, {
      headers: { "user-agent": "SandraMine-Course/1.0" },
    });
    if (!resp.ok) {
      return json({ ok: false, error: `Pool returned HTTP ${resp.status}` }, 200);
    }
    const data: any = await resp.json();
    const now = Date.now();

    if (pool === "public-pool" && Array.isArray(data?.workers)) {
      const active = data.workers.filter((w: any) => {
        if (!w?.lastSeen) return true;
        const ts = Date.parse(w.lastSeen);
        return Number.isNaN(ts) || now - ts < ACTIVE_MS;
      });
      const bestDiff = active.reduce((m: number, w: any) => Math.max(m, num(w.bestDifficulty)), 0);
      return json({
        ok: true,
        pool,
        workers: active.length,
        bestDiff,
      });
    }

    if (pool === "ckpool" && Array.isArray(data?.worker)) {
      const nowSec = Math.floor(now / 1000);
      const active = data.worker.filter((w: any) => {
        const last = typeof w?.lastshare === "number" ? w.lastshare : null;
        return last === null || nowSec - last < ACTIVE_MS / 1000;
      });
      const bestDiff = active.reduce((m: number, w: any) => Math.max(m, num(w.bestshare)), 0);
      return json({
        ok: true,
        pool,
        workers: active.length,
        bestDiff,
      });
    }

    return json({ ok: false, error: "No active workers found for this address" }, 200);
  } catch {
    return json({ ok: false, error: "Failed to contact pool API" }, 502);
  }
};
