/* lovethislife visitor tracker → /api/track → Telegram. No cookies; ids live in session/local storage. */
(() => {
  const host = location.hostname;
  // skip local previews (localhost / raw IPs) unless ?track is added
  if (/^(localhost|0\.0\.0\.0|\d+\.\d+\.\d+\.\d+|\[.*\])$/.test(host) && !/[?&]track\b/.test(location.search)) return;
  // owner opt-out: open any page once with ?notrack (undo with ?notrack=off)
  const q0 = new URLSearchParams(location.search);
  try {
    if (q0.has("notrack")) q0.get("notrack") === "off" ? localStorage.removeItem("ltl-notrack") : localStorage.setItem("ltl-notrack", "1");
    if (localStorage.getItem("ltl-notrack")) return;
  } catch {}
  const site = host.startsWith("design.") || document.body?.classList.contains("is-design") ? "design" : "studio";
  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const store = (s, k, v) => { try { return v === undefined ? s.getItem(k) : s.setItem(k, v); } catch { return null; } };
  const ss = window.sessionStorage, ls = window.localStorage;
  const page = location.pathname;
  const t0 = Date.now();

  // a visit = this tab, until 30 minutes of inactivity
  let sid = store(ss, "ltl-sid");
  const idle = Date.now() - Number(store(ss, "ltl-seen-at") || 0) > 30 * 60e3;
  const fresh = !sid || idle;
  if (fresh) sid = rid();
  store(ss, "ltl-sid", sid);
  const touch = () => store(ss, "ltl-seen-at", String(Date.now()));
  touch();

  const send = (d) => {
    const body = JSON.stringify({ sid, site, ...d });
    try { if (navigator.sendBeacon && navigator.sendBeacon("/api/track/", new Blob([body], { type: "text/plain" }))) return; } catch {}
    try { fetch("/api/track/", { method: "POST", body, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {}); } catch {}
  };

  if (fresh) {
    const n = Number(store(ls, "ltl-visits") || 0) + 1;
    store(ls, "ltl-visits", String(n));
    let ref = document.referrer;
    try { if (ref && new URL(ref).hostname === host) ref = ""; } catch {}
    const q = new URLSearchParams(location.search);
    const utm = [q.get("utm_source"), q.get("utm_medium"), q.get("utm_campaign")].filter(Boolean).join(" / ");
    let tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
    send({ t: "start", n, page, ref, utm, lang: navigator.language, scr: `${screen.width}×${screen.height}`, tz });
  } else {
    send({ t: "page", page });
  }

  // time on this page, sent when the page is hidden or left
  let sent = false;
  const hide = () => { if (sent) return; sent = true; touch(); send({ t: "hide", page, ms: Date.now() - t0 }); };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") hide(); else sent = false; });
  addEventListener("pagehide", hide);
  addEventListener("pageshow", (e) => { if (e.persisted) { sent = false; send({ t: "page", page }); } });

  // where they escape to: outside links, mail, phone
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    let u; try { u = new URL(a.href, location.href); } catch { return; }
    if (/^(mailto|tel):/.test(u.protocol) || (/^https?:$/.test(u.protocol) && u.hostname !== host)) send({ t: "out", page, url: u.href });
  }, true);
})();
