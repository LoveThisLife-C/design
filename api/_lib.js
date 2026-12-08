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
const short = (v) => [v.city, v.cc].filter(Boolean).join(", ") || "Unknown";

function device(ua = "") {
  const type = /iPad|Tablet/i.test(ua) ? "Tablet" : /Mobi|iPhone|Android/i.test(ua) ? "Mobile" : "Desktop";
  const os = /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "";
  const br = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox\/|FxiOS/.test(ua) ? "Firefox" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "";
  return [type, br, os].filter(Boolean).join(" · ");
}

/* ---------- where they came from: LinkedIn, ChatGPT, Claude, Google… ---------- */
// [pattern matched against the referrer host or utm_source, friendly name]
const SOURCES = [
  [/(^|\.)linkedin\.com$|^lnkd\.in$|^linkedin$/, "LinkedIn"],
  [/(^|\.)chatgpt\.com$|^chat\.openai\.com$|^openai\.com$|^chatgpt/, "ChatGPT"],
  [/(^|\.)claude\.ai$|^claude/, "Claude"],
  [/(^|\.)perplexity\.ai$|^perplexity/, "Perplexity"],
  [/^gemini\.google\.com$|^bard\.google\.com$|^gemini/, "Gemini"],
  [/^copilot\.microsoft\.com$|^copilot/, "Copilot"],
  [/(^|\.)deepseek\.com$|^deepseek/, "DeepSeek"],
  [/(^|\.)grok\.com$|^grok/, "Grok"],
  [/(^|\.)you\.com$/, "You.com"],
  [/(^|\.)phind\.com$/, "Phind"],
  [/^mail\.google\.com$/, "Gmail"],
  [/(^|\.)outlook\.(live|office|office365)\.com$/, "Outlook"],
  [/(^|\.)google\.[a-z.]+$|^google$/, "Google"],
  [/(^|\.)bing\.com$|^bing$/, "Bing"],
  [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)search\.yahoo\.com$|(^|\.)yahoo\.com$/, "Yahoo"],
  [/(^|\.)yandex\.[a-z]+$/, "Yandex"],
  [/(^|\.)baidu\.com$/, "Baidu"],
  [/(^|\.)ecosia\.org$/, "Ecosia"],
  [/(^|\.)brave\.com$/, "Brave Search"],
  [/(^|\.)freelancer\.[a-z.]+$|^freelancer$/, "Freelancer"],
  [/(^|\.)upwork\.com$/, "Upwork"],
  [/(^|\.)fiverr\.com$/, "Fiverr"],
  [/(^|\.)github\.com$/, "GitHub"],
  [/(^|\.)facebook\.com$|^fb\.me$|^facebook$|^fb$/, "Facebook"],
  [/(^|\.)instagram\.com$|^instagram$|^ig$/, "Instagram"],
  [/^t\.co$|(^|\.)x\.com$|(^|\.)twitter\.com$|^twitter$|^x$/, "X / Twitter"],
  [/(^|\.)threads\.net$/, "Threads"],
  [/(^|\.)reddit\.com$|^reddit$/, "Reddit"],
  [/(^|\.)youtube\.com$|^youtu\.be$|^youtube$/, "YouTube"],
  [/(^|\.)tiktok\.com$|^tiktok$/, "TikTok"],
  [/(^|\.)pinterest\.[a-z.]+$|^pin\.it$/, "Pinterest"],
  [/(^|\.)behance\.net$/, "Behance"],
  [/(^|\.)dribbble\.com$/, "Dribbble"],
  [/(^|\.)medium\.com$/, "Medium"],
  [/(^|\.)producthunt\.com$/, "Product Hunt"],
  [/(^|\.)news\.ycombinator\.com$/, "Hacker News"],
  [/^t\.me$|(^|\.)telegram\.org$|^telegram$/, "Telegram"],
  [/(^|\.)whatsapp\.com$|^wa\.me$|^whatsapp$/, "WhatsApp"],
  [/(^|\.)slack\.com$/, "Slack"],
  [/(^|\.)discord\.com$|^discord\.gg$/, "Discord"],
  [/^design\.lovethislife\.studio$/, "Design site (lovethislife design)"],
  [/(^|\.)lovethislife\.studio$/, "Engineering site (lovethislife.studio)"],
];
// in-app browsers name themselves in the user agent even when they hide the referrer
const APPS = [[/LinkedInApp/i, "LinkedIn"], [/Instagram/i, "Instagram"], [/FBAN|FBAV|FB_IAB|FBIOS/i, "Facebook"], [/musical_ly|BytedanceWebview|TikTok/i, "TikTok"], [/Twitter/i, "X / Twitter"], [/Snapchat/i, "Snapchat"], [/Pinterest/i, "Pinterest"], [/\bLine\//i, "LINE"], [/WhatsApp/i, "WhatsApp"], [/Telegram/i, "Telegram"], [/Reddit/i, "Reddit"], [/GSA\//, "Google app"]];
const named = (x) => { const k = String(x || "").toLowerCase().replace(/^www\./, ""); const m = SOURCES.find(([re]) => re.test(k)); return m ? m[1] : ""; };
const refHost = (v) => { try { return new URL(v.ref).hostname.replace(/^www\./, ""); } catch { return ""; } };
// → { name: "LinkedIn", how: "app" | "link" | "tag" | "", detail: "linkedin.com/feed" }
function origin(v) {
  const host = refHost(v);
  if (host) {
    let detail = host;
    try { const u = new URL(v.ref); if (u.pathname.length > 1) detail += u.pathname.slice(0, 60); } catch {}
    return { name: named(host) || host, how: "link", detail };
  }
  const tag = String(v.utm || "").split(" / ")[0];
  if (tag) return { name: named(tag) || tag, how: "tag", detail: v.utm };
  const app = APPS.find(([re]) => re.test(v.ua || ""));
  if (app) return { name: app[1], how: "app", detail: "" };
  return { name: "Direct", how: "", detail: "" };
}
const source = (v) => origin(v).name;
function sourceLine(v) {
  const o = origin(v);
  if (o.name === "Direct") return "🔗 From: <b>Direct</b> <i>(typed the address, a bookmark, or an app that hides where it came from)</i>";
  const how = o.how === "app" ? " <i>(in-app browser)</i>" : o.how === "tag" ? ` <i>(${esc(o.detail)})</i>` : o.detail && o.detail !== o.name ? ` <i>(${esc(o.detail)})</i>` : "";
  return `🔗 From: <b>${esc(o.name)}</b>${how}`;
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
    sourceLine(v),
    "",
    `📍 ${flag(v.cc)} <b>${esc(place(v))}</b>`,
    opt(network(v)),
    opt(v.vtz && v.iptz && v.vtz !== v.iptz && !(v.net?.hosting || v.net?.proxy) && `⚠️ Device time zone ${esc(v.vtz)} ≠ IP location ${esc(v.iptz)} — travelling or on a VPN?`),
    opt(v.ip && `🔢 IP <code>${esc(v.ip)}</code>`),
    "",
    `🕒 ${esc(when(v.ts))}${v.vtz && v.vtz !== TZ ? ` · their time ${esc(new Intl.DateTimeFormat("en-US", { timeZone: v.vtz, hour: "numeric", minute: "2-digit" }).format(v.ts))}` : ""}`,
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

module.exports = { origin, TZ, DAY, redis, hasRedis, tg, ipInfo, network, esc, dur, when, flag, place, short, device, source, exitOf, spent, render, env };
