// POST /api/track — receives visit beacons from /js/track.js and alerts Telegram.
// Events: start (first page of a visit), page (next page), hide (left/hid a page, with time spent), out (clicked an outside link).
const L = require("./_lib");

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|go-http|java\/|scrapy|vercel/i;
const TTL = 3 * 86400; // keep each visit 3 days; the 5 AM report reads the last 24h
const clip = (s, n = 300) => String(s || "").slice(0, n);
const path = (p) => clip(p, 200).split("?")[0] || "/";

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  let b = req.body;
  try {
    if (Buffer.isBuffer(b)) b = b.toString("utf8");
    if (typeof b === "string") b = JSON.parse(b);
  } catch { return res.status(400).end(); }
  if (!b || typeof b !== "object" || !/^[a-z0-9]{8,40}$/i.test(b.sid || "")) return res.status(400).end();

  const h = req.headers;
  const ua = clip(h["user-agent"], 400);
  if (!ua || BOT.test(ua)) return res.status(204).end();
  // only accept beacons sent from our own sites
  const from = String(h.origin || h.referer || "");
  if (from && !/^https?:\/\/([a-z0-9-]+\.)*(lovethislife\.studio|vercel\.app)(:\d+)?(\/|$)/i.test(from)) return res.status(403).end();

  try { await handle(b, h, ua); } catch (e) { console.error("track", e); }
  res.status(204).end();
};

// Beacons for one visit often land together (leaving one page + opening the next),
// so updates to a visit are serialised with a short Redis lock.
async function handle(b, h, ua) {
  const lock = `lk:${b.sid}`, me = Math.random().toString(36).slice(2);
  for (let i = 0; i < 40; i++) {
    const [ok] = await L.redis(["SET", lock, me, "NX", "PX", 5000]);
    if (ok || !L.hasRedis()) break;
    await new Promise((r) => setTimeout(r, 150));
  }
  try { await update(b, h, ua); } finally {
    const [owner] = await L.redis(["GET", lock]);
    if (owner === me) await L.redis(["DEL", lock]);
  }
}

async function update(b, h, ua) {
  const now = Date.now(), key = `v:${b.sid}`;
  const [raw] = await L.redis(["GET", key]);
  let v = raw ? JSON.parse(raw) : null;

  if (!v) {
    if (b.t !== "start" && b.t !== "page") return; // a hide/out for a visit we never saw
    const ip = String(h["x-forwarded-for"] || h["x-real-ip"] || "").split(",")[0].trim();
    // flood guard: at most 30 new visits per IP per hour
    const [count] = await L.redis(["INCR", `rl:${ip}`], ["EXPIRE", `rl:${ip}`, 3600]);
    if (count && count > 30) return;
    const dec = (x) => { try { return decodeURIComponent(x || ""); } catch { return x || ""; } };
    v = {
      sid: b.sid, site: clip(b.site, 20), host: clip(String(h.host || "").replace(/:\d+$/, ""), 80), ts: now, last: now,
      n: Math.min(9999, Math.max(1, parseInt(b.n, 10) || 1)),
      ip, cc: clip(h["x-vercel-ip-country"], 2).toUpperCase(), region: dec(h["x-vercel-ip-country-region"]), city: dec(h["x-vercel-ip-city"]),
      ref: clip(b.ref), utm: clip(b.utm, 80), ua, scr: clip(b.scr, 20), lang: clip(b.lang, 20), vtz: clip(b.tz, 50),
      pages: [{ p: path(b.page), t: now }], out: null, mid: null,
      // precise-as-possible location: Vercel's edge geo first, then a network lookup fills the gaps
      zip: clip(h["x-vercel-ip-postal-code"], 12), lat: parseFloat(h["x-vercel-ip-latitude"]) || null, lon: parseFloat(h["x-vercel-ip-longitude"]) || null,
      iptz: clip(h["x-vercel-ip-timezone"], 50), district: "", net: {},
    };
    // network lookup, cached per IP for a week (the free lookup allows ~45 requests/min)
    const [hit] = await L.redis(["GET", `ip:${ip}`]);
    const n = hit ? JSON.parse(hit) : await L.ipInfo(ip);
    if (!hit && Object.keys(n).length) await L.redis(["SET", `ip:${ip}`, JSON.stringify(n), "EX", 7 * 86400]);
    if (n.region && /^[A-Z0-9]{1,3}$/.test(v.region) && (!n.cc || n.cc === v.cc)) v.region = clip(n.region, 80); // "CA" → "California"
    if (!v.city) { v.city = clip(n.city, 80); v.region = v.region || clip(n.region, 80); v.cc = v.cc || clip(n.cc, 2).toUpperCase(); }
    v.net = { isp: clip(n.isp, 80), org: clip(n.org, 80), asn: clip(n.asn, 60), mobile: !!n.mobile, proxy: !!n.proxy, hosting: !!n.hosting };
    v.zip = v.zip || clip(n.zip, 12); v.district = clip(n.district, 60);
    v.lat = v.lat || n.lat || null; v.lon = v.lon || n.lon || null; v.iptz = v.iptz || clip(n.iptz, 50);
    const msg = await L.tg("sendMessage", { text: L.render(v) });
    v.mid = msg?.result?.message_id || null;
    // a silent map pin under the alert, so where they are is visible at a glance
    if (v.mid && v.lat && v.lon) await L.tg("sendLocation", { latitude: v.lat, longitude: v.lon, reply_to_message_id: v.mid, disable_notification: true });
    await L.redis(["SET", key, JSON.stringify(v), "EX", TTL], ["ZADD", "visits", now, b.sid], ["ZREMRANGEBYSCORE", "visits", 0, now - 8 * L.DAY]);
    return;
  }

  const before = L.render(v);
  const last = v.pages[v.pages.length - 1];
  if (b.t === "page" || b.t === "start") {
    const p = path(b.page);
    if (last?.p !== p || now - last.t > 5000) v.pages.push({ p, t: now });
    v.out = null; // they came back from wherever they went
  } else if (b.t === "hide") {
    const p = path(b.page);
    const pg = [...v.pages].reverse().find((x) => x.p === p) || last;
    if (pg) pg.ms = Math.max(pg.ms || 0, Math.min(Number(b.ms) || 0, 6 * 3600e3));
  } else if (b.t === "out") {
    v.out = clip(b.url, 300);
  }
  v.last = now;
  await L.redis(["SET", key, JSON.stringify(v), "EX", TTL]);
  const text = L.render(v);
  if (v.mid && text !== before) await L.tg("editMessageText", { message_id: v.mid, text });
}
