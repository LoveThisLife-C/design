/* lovethislife v6 — built from js/parts/*.js (concatenated into js/main.js) */
(function () {
  "use strict";
  const ED = window.EDITORIAL || {};
  const root = document.documentElement;
  const pad = (n, l = 2) => String(Math.max(0, Math.round(n))).padStart(l, "0");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const isMobile = () => window.innerWidth < 900;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const G = window.gsap;
  const ST = window.ScrollTrigger;
  const motion = !!(G && ST) && !reduced;
  if (G && ST) G.registerPlugin(ST);

  const path = window.location.pathname.replace(/\/$/, "") || "/";
  const current = path === "/" || path.endsWith("/index.html") ? "/" : "/" + path.split("/").filter(Boolean)[0];

  const NAV = [
    ["Disciplines", "/#stacks"],
    ["Work", "/#work"],
    ["Video", "/#edit"],
    ["Contact", "/contact/"],
  ];

  /* Wrap the last word of a title in <em> (red italic accent). */
  const accent = (t) => {
    const parts = t.split(" ");
    if (parts.length < 2) return `<em>${t}</em>`;
    const last = parts.pop();
    return `${parts.join(" ")} <em>${last}</em>`;
  };

  /* ---------------- lazy video: load + play only near the viewport ---------------- */
  function lazyVideo(v, src) {
    if (!v || !src) return;
    v.muted = true;
    v.playsInline = true;
    v.loop = true;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!v.src) { v.src = src; }
          const p = v.play();
          if (p && p.catch) p.catch(() => {});
        } else if (v.src) v.pause();
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(v);
  }

  /* ---------------- smooth scroll (Lenis) ---------------- */
  let lenis = null;
  function smooth() {
    if (!motion || !window.Lenis) return;
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
    lenis.on("scroll", ST.update);
    G.ticker.add((t) => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  }
  function scrollToTarget(target) {
    if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else if (typeof target === "number") window.scrollTo({ top: target, behavior: reduced ? "auto" : "smooth" });
    else target.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.pathname.replace(/\/$/, "") !== location.pathname.replace(/\/$/, "") || !url.hash) return;
    const t = url.hash === "#top" ? 0 : $(url.hash);
    if (t === null) return;
    e.preventDefault();
    setMenu(false);
    scrollToTarget(t);
  });

  /* ---------------- theme follows the section in view ---------------- */
  function setTheme(t) {
    if (root.dataset.theme === t) return;
    root.dataset.theme = t;
    const m = $('meta[name="theme-color"]');
    if (m) m.content = t === "light" ? "#fafaf8" : "#0b0b0b";
  }
  function themes() {
    const secs = $$("[data-tone]");
    if (!secs.length) return setTheme("light");
    setTheme(secs[0].dataset.tone);
    if (G && ST) {
      secs.forEach((s) =>
        ST.create({
          trigger: s,
          start: "top 50%",
          end: "bottom 50%",
          onToggle: (self) => self.isActive && setTheme(s.dataset.tone),
        }),
      );
    } else {
      const io = new IntersectionObserver(
        (es) => es.forEach((e) => e.isIntersecting && setTheme(e.target.dataset.tone)),
        { rootMargin: "-50% 0px -50% 0px" },
      );
      secs.forEach((s) => io.observe(s));
    }
  }

  /* ---------------- text splitting ---------------- */
  // chars: keeps <em>, each word is nowrap so lines break between words
  function splitChars(el) {
    if (el.dataset.split) return $$(".ch", el);
    el.dataset.split = "1";
    const walk = (node, into) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) return into.appendChild(document.createTextNode(" "));
            const word = document.createElement("span");
            word.style.display = "inline-block";
            word.style.whiteSpace = "nowrap";
            [...w].forEach((c) => {
              const s = document.createElement("span");
              s.className = "ch";
              s.textContent = c;
              word.appendChild(s);
            });
            into.appendChild(word);
          });
        } else if (n.nodeType === 1) {
          const clone = n.cloneNode(false);
          walk(n, clone);
          into.appendChild(clone);
        }
      });
    };
    const frag = document.createElement("span");
    walk(el, frag);
    el.replaceChildren(...frag.childNodes);
    return $$(".ch", el);
  }
  // words: each word in an overflow mask
  function splitWords(el, masked = true) {
    if (el.dataset.split) return $$(".wd", el);
    el.dataset.split = "1";
    const walk = (node, into) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) return into.appendChild(document.createTextNode(" "));
            const s = document.createElement("span");
            s.className = "wd";
            s.textContent = w;
            if (masked) {
              const m = document.createElement("span");
              m.className = "wd-mask";
              m.appendChild(s);
              into.appendChild(m);
            } else into.appendChild(s);
          });
        } else if (n.nodeType === 1) {
          const clone = n.cloneNode(false);
          walk(n, clone);
          into.appendChild(clone);
        }
      });
    };
    const frag = document.createElement("span");
    walk(el, frag);
    el.replaceChildren(...frag.childNodes);
    return $$(".wd", el);
  }

  /* generic scroll reveals */
  function reveals(scope = document) {
    if (!motion) return;
    $$("[data-chars]:not(.hero-line)", scope).forEach((el) => {
      const chars = splitChars(el);
      G.from(chars, {
        yPercent: 110, rotationX: -90, transformPerspective: 900, transformOrigin: "50% 100% -0.3em",
        duration: 1.5, ease: "expo.out", stagger: { each: 0.025 },
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      });
    });
    $$("[data-words]", scope).forEach((el) => {
      const words = splitWords(el);
      G.from(words, { yPercent: 115, rotate: 4, duration: 1.4, ease: "expo.out", stagger: 0.05, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
    });
    $$("[data-scrub-words]", scope).forEach((el) => {
      const words = splitWords(el, false);
      G.to(words, { opacity: 1, ease: "none", stagger: 0.1, scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 45%", scrub: true } });
    });
    $$("[data-reveal]", scope).forEach((el) => {
      G.from(el, { y: 60, autoAlpha: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
    });
    $$("[data-stagger]", scope).forEach((el) => {
      G.from(el.children, { y: 50, autoAlpha: 0, duration: 1.2, ease: "expo.out", stagger: 0.06, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
    });
    $$("[data-parallax]", scope).forEach((el) => {
      const amt = Number(el.dataset.parallax) || 0.1;
      G.fromTo(el, { yPercent: -amt * 50 }, { yPercent: amt * 50, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });
    $$("[data-clip]", scope).forEach((el) => {
      G.fromTo(el, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
    });
  }
  if (!motion) {
    // make sure scrub-words are readable without animation
    document.addEventListener("DOMContentLoaded", () => $$("[data-scrub-words]").forEach((el) => (el.style.opacity = 1)));
  }

  /* ---------------- magnetic buttons (elastic return) ---------------- */
  function magnetic(scope = document) {
    if (!motion || !finePointer) return;
    $$("[data-magnetic]", scope).forEach((el) => {
      const inner = el.firstElementChild;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        G.to(el, { x: x * 0.35, y: y * 0.35, duration: 0.8, ease: "power3.out" });
        if (inner) G.to(inner, { x: x * 0.15, y: y * 0.15, duration: 0.8, ease: "power3.out" });
      });
      el.addEventListener("pointerleave", () => {
        G.to(el, { x: 0, y: 0, duration: 1.2, ease: "elastic.out(1, 0.4)" });
        if (inner) G.to(inner, { x: 0, y: 0, duration: 1.2, ease: "elastic.out(1, 0.4)" });
      });
    });
  }

  /* ---------------- live LA clock ---------------- */
  function clock() {
    const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "2-digit", minute: "2-digit", hour12: false });
    const tick = () => {
      const t = fmt.format(new Date());
      $$("[data-clock]").forEach((n) => (n.textContent = t));
    };
    tick();
    setInterval(tick, 15000);
  }

  /* ---------------- scroll progress bar ---------------- */
  function scrollProgress() {
    const bar = $(".scroll-progress");
    if (!bar) return;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  /* ---------------- header + menu ---------------- */
  let setMenu = () => {};
  function renderHeader() {
    const el = $("#site-header");
    if (!el) return;
    el.innerHTML = `
      <header class="hd" id="header">
        <div class="hd-bar">
          <a class="hd-logo" href="/" aria-label="lovethislife home">
            <img src="/images/logo.svg" alt="" width="32" height="32" />
            <span><b>lovethislife <i class="hd-kind">design</i></b><small>Design studio · Los Angeles</small></span>
          </a>
          <nav class="hd-nav" aria-label="Primary">
            ${NAV.map(([l, h], i) => `<a href="${h}"><sup>${pad(i + 1)}</sup><span class="t" data-t="${l}">${l}</span></a>`).join("")}
          </nav>
          <div class="hd-right">
            <span class="hd-clock"><i class="pulse"></i>Los Angeles <time data-clock>--:--</time></span>
            <button class="hd-menu" id="menu-btn" type="button" aria-expanded="false" aria-controls="menu">
              <span class="hd-menu-label">Menu</span><span class="hd-burger" aria-hidden="true"><i></i><i></i></span>
            </button>
          </div>
        </div>
      </header>
      <div class="menu" id="menu" aria-hidden="true">
        <div class="menu-inner">
          <div>
            <span class="label">(Index)</span>
            <ol class="menu-main">${NAV.map(([l, h], i) => `<li><a href="${h}"><span>${pad(i + 1)}</span>${l}</a></li>`).join("")}</ol>
          </div>
          <div class="menu-side">
            <div>
              <span class="label">(Disciplines)</span>
              <ul>${STACKS.map((s, i) => `<li><a href="/${s.slug}/"><span>${pad(i + 1)}</span>${s.title}</a></li>`).join("")}</ul>
            </div>
            <div>
              <span class="label">(Say hello)</span>
              <p style="margin-top:12px"><a class="menu-mail" href="/contact/">Start a project →</a></p>
              <p><a class="menu-mail" href="https://www.freelancer.com/u/floatingfish29" target="_blank" rel="noopener">Preferred Freelancer ↗</a></p>
              <p><a class="menu-mail" href="${SITE.sister.url}" target="_blank" rel="noopener">${SITE.sister.label} ↗</a></p>
              <p class="label" style="margin-top:18px">${SITE.contact.location} · <time data-clock>--:--</time></p>
            </div>
          </div>
        </div>
      </div>`;

    const header = $("#header");
    const btn = $("#menu-btn");
    const menu = $("#menu");
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      header.classList.toggle("is-compact", y > 40);
      if (!root.classList.contains("menu-open")) header.classList.toggle("is-hidden", y > lastY + 2 && y > 700);
      if (y < lastY - 2) header.classList.remove("is-hidden");
      lastY = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    setMenu = (open) => {
      root.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-hidden", String(!open));
      $(".hd-menu-label", btn).textContent = open ? "Close" : "Menu";
      header.classList.remove("is-hidden");
      if (lenis) open ? lenis.stop() : lenis.start();
    };
    btn.addEventListener("click", () => setMenu(!root.classList.contains("menu-open")));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));
  }

  /* ---------------- footer (wordmark rises letter by letter) ---------------- */
  function renderFooter() {
    const el = $("#site-footer");
    if (!el) return;
    el.innerHTML = `
      <footer class="ft" data-tone="dark">
        <div class="wrap ft-grid">
          <div><span class="label">(Studio)</span><p>${SITE.tagline} Led by ${SITE.leader.name} in ${SITE.leader.location}.</p></div>
          <div><span class="label">(Disciplines)</span><ul>${STACKS.map((s) => `<li><a href="/${s.slug}/">${s.title}</a></li>`).join("")}</ul></div>
          <div><span class="label">(Contact)</span><ul>
            <li><a href="/contact/">Start a project →</a></li>
            <li><a href="https://www.freelancer.com/u/floatingfish29" target="_blank" rel="noopener">Hire on Freelancer ↗</a></li>
            <li><a href="${SITE.sister.url}" target="_blank" rel="noopener">${SITE.sister.label} ↗</a></li>
            <li>${SITE.contact.location} · <time data-clock>--:--</time></li></ul></div>
          <a class="ft-top link-u" href="#top">Back to top ↑</a>
        </div>
        <div class="ft-mark" aria-hidden="true" id="ft-mark">lovethislife.</div>
        <div class="wrap ft-bottom"><span>© ${new Date().getFullYear()} lovethislife design</span><span>${SITE.domain}</span><span>Product · Book · Brand · Video</span></div>
      </footer>`;
    const mark = $("#ft-mark");
    const chars = splitChars(mark);
    if (motion) G.from(chars, { yPercent: 100, rotationX: -80, transformPerspective: 800, duration: 1.4, ease: "expo.out", stagger: 0.04, scrollTrigger: { trigger: mark, start: "top 95%", once: true } });
  }

  /* ---------------- opening: 3D design helix → burst → full-bleed → curtain lift ---------------- */
  const PL_LOOKS = [
    "@b1", "1561070791-2526d30994b5", "@g3", "1589998059171-988d887df646", "@p4", "1626379953822-baec19c3accd",
    "@g2", "1457369804613-52c61a468e7d", "@v3", "1460661419201-fd4cecdf8a8b", "@p3",
  ];
  const PL_HERO = "@v1"; // the edit suite opens to full-bleed
  const plSrc = (id, w) => (id[0] === "@" ? `/images/work-${id.slice(1)}.jpg` : window.UNSPLASH(id, w));
  function preloader(done) {
    const pl = $("#pl");
    const finish = () => { root.classList.remove("is-loading"); done(); };
    if (!pl) return finish();
    const forced = /[?&]intro\b/.test(location.search);
    if (!motion || (sessionStorage.getItem("ltl-seen") && !forced)) { pl.remove(); return finish(); }
    sessionStorage.setItem("ltl-seen", "1");
    const S = STACKS.slice(0, 6), word = "lovethislife";
    const small = innerWidth < 760;
    const w = small ? innerWidth * 0.32 : Math.min(innerWidth * 0.155, 260), h = w * 1.36;
    const n = PL_LOOKS.length, R = w * (small ? 1.95 : 2.25), rise = h * 0.16;
    pl.innerHTML = `
      <div class="pl-scene"><div class="pl-ring">${PL_LOOKS.map((id, i) => `<div class="pl-p" style="--i:${i}"><figure class="pl-pi"><img src="${plSrc(id, 520)}" alt="" decoding="async" /><figcaption>${pad(i + 1, 2)}</figcaption></figure></div>`).join("")}</div></div>
      <div class="pl-hero"><img src="${plSrc(PL_HERO, 2000)}" alt="" decoding="async" /></div>
      <div class="pl-word" aria-hidden="true"><span class="pl-word-in">${[...word].map((c) => `<b>${c}</b>`).join("")}<b class="pl-dot">.</b></span><span class="pl-kind">design</span></div>
      <div class="pl-hud">
        <div class="pl-row"><span class="pl-term"><em>$</em> <span class="pl-type"></span><u></u></span><span>Design studio — Los Angeles</span></div>
        <div class="pl-row pl-row--foot">
          <span class="pl-num"><b data-pl-count>000</b><small>%</small></span>
          <span class="pl-ticker"><span class="pl-tick">${S.map((s) => `<i>${s.short}</i>`).join("")}<i>Ready to unveil</i></span></span>
          <span class="pl-line"><i data-pl-bar></i></span>
        </div>
      </div>`;
    const ring = $(".pl-ring", pl), outers = $$(".pl-p", pl), inners = $$(".pl-pi", pl), hero = $(".pl-hero", pl);
    const letters = $$(".pl-word b", pl), count = $("[data-pl-count]", pl), bar = $("[data-pl-bar]", pl), type = $(".pl-type", pl), tick = $(".pl-tick", pl);
    const cmd = "ltl render --studio design", c = { v: 0 }, t = { n: 0 };
    G.set(inners, { width: w, height: h, x: -w / 2, y: (i) => -h / 2 + (i - (n - 1) / 2) * rise, z: R, autoAlpha: 0, scaleY: 0.2, transformOrigin: "50% 100%" });
    G.set(outers, { rotationY: (i) => (360 / n) * i });
    G.set(ring, { z: -2600, rotationY: -220, rotationX: 22 });
    G.set(hero, { clipPath: "inset(50% 50% 50% 50%)" });
    G.set($("img", hero), { scale: 1.45 });
    G.set(letters, { yPercent: 70, rotationX: -95, z: -120, autoAlpha: 0, transformPerspective: 900, transformOrigin: "50% 100% -40px" });
    let called = false;
    // boot work (ScrollTrigger refresh, image decode) can stall the thread; with lag smoothing off for
    // Lenis the intro would jump ahead, so smooth lag during the opening and restore it after
    G.ticker.lagSmoothing(250, 33);
    const go = () => { if (!called) { called = true; G.ticker.lagSmoothing(0); finish(); } };
    const SPIN = 2.5, end = 0.2 + SPIN;
    const tl = G.timeline({ paused: true, defaults: { ease: "expo.out" } });
    tl.to(t, { n: cmd.length, duration: 0.7, ease: "none", onUpdate: () => (type.textContent = cmd.slice(0, Math.round(t.n))) }, 0.1)
      // camera flies in while the helix turns and levels out
      .to(ring, { z: -260, duration: SPIN, ease: "power3.out" }, 0.1)
      .to(ring, { rotationY: 200, duration: SPIN + 0.3, ease: "power2.inOut" }, 0.1)
      .to(ring, { rotationX: -8, duration: SPIN, ease: "power2.inOut" }, 0.1)
      .to(inners, { autoAlpha: 1, scaleY: 1, duration: 0.9, stagger: { each: 0.07, from: "center" } }, 0.2)
      .to(letters, { yPercent: 0, rotationX: 0, z: 0, autoAlpha: 1, duration: 1.2, stagger: 0.045 }, 0.45)
      .to(c, { v: 100, duration: SPIN - 0.1, ease: "power1.inOut", onUpdate: () => { count.textContent = pad(c.v, 3); bar.style.transform = `scaleX(${c.v / 100})`; } }, 0.25);
    S.forEach((_, i) => tl.to(tick, { yPercent: -(100 / (S.length + 1)) * (i + 1), duration: 0.4, ease: "power3.inOut" }, 0.5 + i * ((SPIN - 0.6) / S.length)));
    tl.add(() => pl.classList.add("is-done"), end - 0.1)
      // burst: every panel flies outward past the camera
      .to(inners, { z: R * 4.2, y: (i) => (i - (n - 1) / 2) * rise * 6, rotationX: (i) => (i % 2 ? 1 : -1) * 40, autoAlpha: 0, duration: 1.05, ease: "power3.in", stagger: { each: 0.025, from: "random" } }, end)
      .to(ring, { rotationY: "+=70", duration: 1.1, ease: "power2.in" }, end)
      // the boutique opens from a slit to full-bleed
      .to(hero, { clipPath: "inset(49% 18% 49% 18%)", duration: 0.45, ease: "power3.out" }, end + 0.35)
      .to(hero, { clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "expo.inOut" }, end + 0.7)
      .to($("img", hero), { scale: 1, duration: 1.6, ease: "expo.out" }, end + 0.7)
      .to(letters, { rotationX: 95, yPercent: -60, z: 160, autoAlpha: 0, duration: 0.75, stagger: 0.03, ease: "power3.in" }, end + 0.95)
      .to($(".pl-hud", pl), { autoAlpha: 0, duration: 0.4 }, end + 1.0)
      .add(go, end + 1.6)
      // curtain lift with a curved hem
      .to(pl, { yPercent: -100, duration: 1.25, ease: "expo.inOut" }, end + 1.6)
      .to(pl, { borderBottomLeftRadius: "50% 22vh", borderBottomRightRadius: "50% 22vh", duration: 0.6, ease: "power2.in" }, end + 1.6)
      .to(pl, { borderBottomLeftRadius: "50% 0vh", borderBottomRightRadius: "50% 0vh", duration: 0.65, ease: "power2.out" }, end + 2.2)
      .add(() => pl.remove());
    requestAnimationFrame(() => requestAnimationFrame(() => tl.play()));
    // skip on click / key, and a background-tab safety net
    const skip = () => { if (tl.time() < end) tl.seek(end); };
    pl.addEventListener("click", skip);
    addEventListener("keydown", skip, { once: true });
    setTimeout(() => { if (!called) tl.progress(1); }, 10000);
  }
