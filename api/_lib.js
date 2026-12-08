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

/* ---------- network lookup: ISP / company / mobile / VPN-or-hosting ---------- */
const PRIVATE = /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|f[cd])/i;
async function ipInfo(ip) {
  if (!ip || PRIVATE.test(ip)) return {};
  const get = (u) => fetch(u, { signal: AbortSignal.timeout(1800) }).then((r) => r.json());
  try {
    const d = await get(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,countryCode,regionName,city,district,zip,lat,lon,timezone,isp,org,as,mobile,proxy,hosting`);
    if (d.status === "success") return { cc: d.countryCode, region: d.regionName, city: d.city, isp: d.isp, org: d.org, asn: d.as, mobile: d.mobile, proxy: d.proxy, hosting: d.hosting, zip: d.zip, lat: d.lat, lon: d.lon, district: d.district, iptz: d.timezone };
  } catch {}
  try {
    const d = await get(`https://ipwho.is/${encodeURIComponent(ip)}?fields=success,country_code,region,city,postal,latitude,longitude,timezone,connection`);
    if (d.success) return { cc: d.country_code, region: d.region, city: d.city, isp: d.connection?.isp, org: d.connection?.org, asn: d.connection?.asn ? `AS${d.connection.asn}` : "", zip: d.postal, lat: d.latitude, lon: d.longitude, iptz: d.timezone?.id };
  } catch {}
  return {};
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
const regionName = (v) => { if (!v.region || v.region === v.city) return ""; try { return /^[A-Z0-9]{1,3}$/.test(v.region) && v.cc ? new Intl.DisplayNames(["en"], { type: "region" }).of(`${v.cc}-${v.region}`) || v.region : v.region; } catch { return v.region; } };
const place = (v) => [v.district && v.district !== v.city ? v.district : "", v.city, [regionName(v), v.zip].filter(Boolean).join(" "), v.cc ? countryName(v.cc) : ""].filter(Boolean).join(", ") || "Unknown location";
// how to read the location: home/office line, mobile carrier, or VPN/data centre (location not real)
function network(v) {
  const n = v.net || {};
  if (!n.isp && !n.org) return "";
  const name = [n.org && n.org !== n.isp ? n.org : "", n.isp].filter(Boolean).join(" — ");
  const kind = n.hosting || n.proxy ? "🛡 <b>VPN / data centre</b> — real location hidden" : n.mobile ? "📱 Mobile network" : "🏠 Home / office internet";
  return `${kind}\n📶 ${esc(name)}${n.asn ? ` <i>(${esc(String(n.asn).split(" ")[0])})</i>` : ""}`;
}
const mapLink = (v) => (v.lat && v.lon ? `🗺 <a href="https://www.google.com/maps?q=${v.lat},${v.lon}">Open map</a> <i>(area, not exact address)</i>` : "");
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
  const opt = (x) => x || null; // optional lines are dropped when empty
  const lines = [
    `${head} · ${esc(v.host || v.site)}`,
    "",
    `📍 ${flag(v.cc)} <b>${esc(place(v))}</b>`,
    opt(mapLink(v)),
    opt(network(v)),
    opt(v.vtz && v.iptz && v.vtz !== v.iptz && !(v.net?.hosting || v.net?.proxy) && `⚠️ Device time zone ${esc(v.vtz)} ≠ IP location ${esc(v.iptz)} — travelling or on a VPN?`),
    opt(v.ip && `🔢 IP <code>${esc(v.ip)}</code>`),
    "",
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
  return lines.filter((l) => l !== null).join("\n");
}

module.exports = { TZ, DAY, redis, hasRedis, tg, ipInfo, network, esc, dur, when, flag, place, short, device, source, exitOf, spent, render, env };
