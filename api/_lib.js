// Shared helpers for the visitor tracker (files starting with "_" are not routes on Vercel).
// Env: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
//      (or KV_REST_API_URL + KV_REST_API_TOKEN), CRON_SECRET.
const env = (k) => process.env[k] || "";
const TZ = "America/Los_Angeles";
const DAY = 864e5;

/* ---------- storage: Upstash Redis over REST (no npm needed) ---------- */
const redisUrl = () => (env("UPSTASH_REDIS_REST_URL") || env("KV_REST_API_URL")).replace(/\/$/, "");
const redisTok = () => env("UPSTASH_REDIS_REST_TOKEN") || env("KV_REST_API_TOKEN");
const hasRedis = () => !!(redisUrl() && redisTok());
async function redis(...cmds) {
  if (!hasRedis()) return cmds.map(() => null);
  const r = await fetch(`${redisUrl()}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${redisTok()}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  return (await r.json()).map((x) => x.result);
}

/* ---------- Telegram ---------- */
async function tg(method, payload) {
  const token = env("TELEGRAM_BOT_TOKEN"), chat = env("TELEGRAM_CHAT_ID");
  if (!token || !chat) return null;
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chat, parse_mode: "HTML", disable_web_page_preview: true, ...payload }),
  });
  return r.json().catch(() => null);
}

/* ---------- formatting ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const dur = (ms) => {
  const s = Math.max(0, Math.round((ms || 0) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};
const when = (ts, opts = { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) =>
  `${new Intl.DateTimeFormat("en-US", { timeZone: TZ, ...opts }).format(ts)} PT`;
const flag = (cc) => (/^[A-Z]{2}$/.test(cc || "") ? String.fromCodePoint(...[...cc].map((c) => 127397 + c.charCodeAt(0))) : "🌐");
const countryName = (cc) => { try { return new Intl.DisplayNames(["en"], { type: "region" }).of(cc); } catch { return cc; } };
const place = (v) => [v.city, v.region && v.region !== v.city ? v.region : "", v.cc ? countryName(v.cc) : ""].filter(Boolean).join(", ") || "Unknown location";
const short = (v) => [v.city, v.cc].filter(Boolean).join(", ") || "Unknown";

function device(ua = "") {
  const type = /iPad|Tablet/i.test(ua) ? "Tablet" : /Mobi|iPhone|Android/i.test(ua) ? "Mobile" : "Desktop";
  const os = /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "";
  const br = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox\/|FxiOS/.test(ua) ? "Firefox" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "";
  return [type, br, os].filter(Boolean).join(" · ");
}

// "https://www.google.com/search?q=…" → "google.com"; internal/empty → "Direct"
function source(v) {
  if (v.utm) return v.utm;
  if (!v.ref) return "Direct";
  try { return new URL(v.ref).hostname.replace(/^www\./, ""); } catch { return "Direct"; }
}
const exitOf = (v) => {
  if (v.out) { try { const u = new URL(v.out); return u.protocol.startsWith("http") ? `${u.hostname.replace(/^www\./, "")}${u.pathname.length > 1 ? u.pathname : ""}` : v.out.split("?")[0]; } catch { return v.out; } }
  return null;
};
const spent = (v) => Math.max(0, (v.last || v.ts) - v.ts);

// The live alert message: arrival details + the journey so far.
function render(v) {
  const head = v.n > 1 ? `🔁 <b>Returning visitor</b> (visit #${v.n})` : "🟢 <b>New visitor</b>";
  const lines = [
    `${head} · ${esc(v.host || v.site)}`,
    `📍 ${flag(v.cc)} ${esc(place(v))}`,
    `🕒 ${esc(when(v.ts))}${v.vtz && v.vtz !== TZ ? ` · their time ${esc(new Intl.DateTimeFormat("en-US", { timeZone: v.vtz, hour: "numeric", minute: "2-digit" }).format(v.ts))}` : ""}`,
    `🔗 From: <b>${esc(source(v))}</b>${v.ref && source(v) !== "Direct" && !v.utm ? ` — ${esc(v.ref.slice(0, 120))}` : ""}`,
    `💻 ${esc([device(v.ua), v.scr, v.lang].filter(Boolean).join(" · "))}`,
    "",
    "🧭 <b>Journey</b>",
    ...v.pages.slice(0, 25).map((p, i) => `${i + 1}. ${esc(p.p)}${p.ms ? ` · ${dur(p.ms)}` : ""}`),
  ];
  if (v.pages.length > 25) lines.push(`… +${v.pages.length - 25} more`);
  const ex = exitOf(v);
  lines.push("", ex ? `🚪 Left to <b>${esc(ex)}</b>` : `🚪 Last page: <b>${esc(v.pages[v.pages.length - 1]?.p || "/")}</b>`);
  lines.push(`⏱ ${dur(spent(v))} on site · ${v.pages.length} page${v.pages.length === 1 ? "" : "s"}`);
  if (v.ip) lines.push(`<code>${esc(v.ip)}</code>`);
  return lines.join("\n");
}

module.exports = { TZ, DAY, redis, hasRedis, tg, esc, dur, when, flag, place, short, device, source, exitOf, spent, render, env };
