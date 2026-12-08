// GET /api/report — daily Telegram summary of the last 24h across both sites.
// Called by Vercel Cron at 13:00 UTC (5 AM PST). Vercel sends "Authorization: Bearer $CRON_SECRET".
// Manual run: /api/report?key=CRON_SECRET  (add &dry=1 to see the text without sending)
const L = require("./_lib");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const secret = L.env("CRON_SECRET");
  const q = new URL(req.url, "http://x").searchParams;
  if (!secret || (req.headers.authorization !== `Bearer ${secret}` && q.get("key") !== secret)) return res.status(401).end("unauthorized");
  if (!L.hasRedis()) return res.status(500).end("Redis is not configured");

  const now = Date.now();
  const [ids] = await L.redis(["ZRANGEBYSCORE", "visits", now - L.DAY, now]);
  let visits = [];
  for (let i = 0; i < (ids || []).length; i += 200) {
    const [vals] = await L.redis(["MGET", ...ids.slice(i, i + 200).map((s) => `v:${s}`)]);
    visits.push(...(vals || []).filter(Boolean).map((x) => JSON.parse(x)));
  }
  visits.sort((a, b) => a.ts - b.ts);
  const text = summary(visits, now);
  if (q.get("dry")) return res.status(200).setHeader("Content-Type", "text/plain; charset=utf-8").end(text);
  await L.tg("sendMessage", { text });
  res.status(200).end("sent");
};

const AI = new Set(["ChatGPT", "Claude", "Perplexity", "Gemini", "Copilot", "DeepSeek", "Grok", "You.com", "Phind"]);
const top = (arr, n = 5) => {
  const m = new Map();
  arr.forEach((k) => k && m.set(k, (m.get(k) || 0) + 1));
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, n);
};
const list = (pairs) => pairs.map(([k, c]) => `${L.esc(k)} <b>${c}</b>`).join(" · ") || "—";

function summary(V, now) {
  const head = `📊 <b>Daily report</b> — ${L.esc(L.when(now - L.DAY, { weekday: "short", month: "short", day: "numeric", hour: "numeric" }))} → ${L.esc(L.when(now, { weekday: "short", month: "short", day: "numeric", hour: "numeric" }))}`;
  if (!V.length) return `${head}\n\nNo visitors in the last 24 hours.`;
  const pages = V.reduce((s, v) => s + v.pages.length, 0);
  const avg = V.reduce((s, v) => s + L.spent(v), 0) / V.length;
  const bounce = V.filter((v) => v.pages.length === 1 && !v.out).length;
  const hours = top(V.map((v) => L.when(v.ts, { hour: "numeric" })), 1)[0];
  const out = [
    head,
    "",
    `👥 <b>${V.length}</b> visitor${V.length === 1 ? "" : "s"} · ${V.filter((v) => v.n > 1).length} returning · ${pages} page views`,
    `🏠 ${list(top(V.map((v) => v.host || v.site)))}`,
    `⏱ Avg ${L.dur(avg)} on site · ${Math.round((bounce / V.length) * 100)}% left after one page`,
    hours ? `🕒 Busiest hour: ${L.esc(hours[0])}` : "",
    "",
    `🌍 <b>Where from</b>\n${top(V.map((v) => `${L.flag(v.cc)} ${L.place(v)}`), 8).map(([k, c]) => `${L.esc(k)} — ${c}`).join("\n")}`,
    "",
    `📶 <b>Networks</b>: ${list(top(V.map((v) => v.net?.org || v.net?.isp), 5))}`,
    `🛡 VPN / data centre: ${V.filter((v) => v.net?.hosting || v.net?.proxy).length} · 📱 Mobile: ${V.filter((v) => v.net?.mobile).length}`,
    "",
    `🔗 <b>Where they came from</b>: ${list(top(V.map(L.source), 8))}`,
    `🤖 From AI assistants (ChatGPT, Claude, Perplexity…): <b>${V.filter((v) => AI.has(L.source(v))).length}</b>`,
    `📄 <b>Top pages</b>: ${list(top(V.flatMap((v) => v.pages.map((p) => `${v.site === "design" ? "design" : ""}${p.p}`)), 6))}`,
    `🚪 <b>Exits</b>: ${list(top(V.map((v) => L.exitOf(v) || `last on ${v.pages[v.pages.length - 1]?.p}`), 6))}`,
    `💻 ${list(top(V.map((v) => L.device(v.ua).split(" · ")[0]), 3))}`,
    "",
    "<b>Visits</b>",
  ];
  const rows = V.map((v) => `${L.esc(L.when(v.ts, { hour: "numeric", minute: "2-digit" }).replace(" PT", ""))} ${L.flag(v.cc)} ${L.esc(L.short(v))} · ${v.site === "design" ? "design · " : ""}${v.pages.length}p ${L.dur(L.spent(v))} · ${L.esc(L.source(v))} → ${L.esc(L.exitOf(v) || v.pages[v.pages.length - 1]?.p)}`);
  let text = out.filter((x, i) => x !== "" || out[i - 1] !== "").join("\n");
  for (const r of rows) {
    if (text.length + r.length > 3900) { text += `\n… +${rows.length - rows.indexOf(r)} more`; break; }
    text += `\n${r}`;
  }
  return text;
}
