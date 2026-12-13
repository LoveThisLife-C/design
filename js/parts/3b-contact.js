  /* ================= CONTACT: Freelancer credential card, seal and badges ================= */
  // official Freelancer.com badge artwork, exactly as shown on her profile
  const BADGE_ICON = {
    preferred: `<img src="/images/fl-preferred.svg" alt="" />`,
    verified: `<img src="/images/fl-verified.svg" alt="" />`,
    shareholder: `<img src="/images/fl-shareholder.svg" alt="" />`,
  };
  function contactPage() {
    const FL = SITE.freelancer;
    const root$ = $("#fl-root");
    if (!FL || !root$) return;
    const stars = (r) => `<span class="fl-stars" style="--r:${(r / 5) * 100}%" aria-label="${r} out of 5"><i>★★★★★</i><b>★★★★★</b></span>`;
    // the front face is drawn twice: a dim "ghost" print, and a vivid print seen only through a
    // Freelancer-logo-shaped window that follows the pointer (and drifts on its own when idle)
    const frontInfo = `
            <div class="fl-row"><span class="fl-logo"><img src="/images/fl-logo.svg" alt="" />freelancer</span><span class="fl-pref">${BADGE_ICON.preferred}Preferred</span></div>
            <div class="fl-id"><span class="label">Verified freelancer</span><b>${FL.name}</b><span class="fl-user">@${FL.username}</span><em>“${FL.tagline}”</em></div>
            <div class="fl-row fl-bottom"><span>${stars(FL.rating)} <b class="fl-rate">${FL.rating.toFixed(1)}</b> · Top ${FL.top}%</span><span>${FL.location}</span></div>`;
    root$.innerHTML = `
      <div class="fl-card-wrap" id="fl-card-wrap">
        <i class="fl-cast" aria-hidden="true"><i></i></i>
        <i class="fl-ground" aria-hidden="true"><i></i></i>
        <div class="fl-card" id="fl-card" tabindex="0" aria-label="Freelancer profile card — click to flip">
          <div class="fl-face fl-front">
            <i class="fl-mark" aria-hidden="true"></i>
            <div class="fl-layer fl-ghost">${frontInfo}</div>
            <i class="fl-lsh" aria-hidden="true"><i></i></i>
            <div class="fl-layer fl-reveal" aria-hidden="true">${frontInfo}</div>
            <i class="fl-glare"></i>
          </div>
          <div class="fl-face fl-back">
            <i class="fl-foil"></i>
            <span class="label">Track record · Freelancer.com</span>
            <ul class="fl-checks">${["Identity verified", "Payment verified", "Phone verified", "Email verified", "Preferred Freelancer SLA", "Foundation Shareholder"].map((t) => `<li>${t}</li>`).join("")}</ul>
            <div class="fl-row fl-bottom"><span>Top ${FL.top}% on Freelancer</span><span>${FL.onTime}% on time</span></div>
          </div>
        </div>
        <span class="fl-hint">${finePointer ? "Move to reveal · click to flip" : "Tap to flip"}</span>
      </div>
      <div class="fl-copy">
        <span class="label">(i) — Hire on Freelancer</span>
        <h2 class="h2" data-words>A <em>preferred</em> freelancer, verified twice over.</h2>
        <p class="fl-lead">Christina works through Freelancer.com, so every project is covered by milestone payments, a written scope and a public track record. Start there, or send a brief below.</p>
        <ul class="fl-badges">${FL.badges.map((b) => `<li class="fl-badge fl-badge--${b.key}"><span class="fl-badge-ico">${BADGE_ICON[b.key]}</span><span><b>${b.name}</b><small>${b.note}</small></span></li>`).join("")}</ul>
        <div class="fl-stats">${[[FL.rating, "", "Rating", 1, "", 0], [FL.top, "%", "Of all freelancers", 0, "Top ", 100], [FL.onTime, "%", "On time", 0, "", 0], [FL.onBudget, "%", "On budget", 0, "", 0]].map(([n, u, l, d, pre, from]) => `<div><strong>${pre ? `<i class="fl-pre">${pre}</i>` : ""}<b data-fl-count="${n}" data-from="${from}" data-dec="${d}">${(motion ? from : n).toFixed(d)}</b>${u}</strong><span>${l}</span></div>`).join("")}</div>
        <div class="fl-cta">
          <a class="btn" data-magnetic href="${FL.url}" target="_blank" rel="noopener"><span>View profile on Freelancer <span class="ico">↗</span></span></a>
          <a class="btn btn-ghost" data-magnetic href="#contact-form"><span>Write a brief</span></a>
        </div>
        <small class="fl-asof">Figures as listed on Freelancer.com · ${FL.asOf}</small>
      </div>`;
    // skills listed on the profile — a two-way marquee
    const mq = $("#fl-skills");
    if (mq) {
      const half = Math.ceil(FL.skills.length / 2);
      const row = (arr, rev) => `<div class="fl-mq-row ${rev ? "is-rev" : ""}"><div>${[...arr, ...arr].map((s) => `<span>${s}</span>`).join("")}</div></div>`;
      mq.innerHTML = row(FL.skills.slice(0, half)) + row(FL.skills.slice(half), true);
    }
    // seal: rotating ring of credentials
    const seal = $("#fl-seal");
    if (seal) seal.innerHTML = `<svg viewBox="0 0 200 200"><defs><path id="fl-ring" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"/></defs><text><textPath href="#fl-ring">Preferred ✦ Verified ✦ Top ${FL.top}% ✦ ${FL.rating.toFixed(1)} ★ ✦ </textPath></text></svg><a class="fl-seal-core" href="${FL.url}" target="_blank" rel="noopener" aria-label="Open Freelancer profile">${BADGE_ICON.preferred}<span>${FL.rating.toFixed(1)}<i>★</i></span></a>`;

    reviews(FL);
    recap(FL);

    const card = $("#fl-card"), wrap = $("#fl-card-wrap");
    const flip = () => card.classList.toggle("is-flipped");
    card.addEventListener("click", flip);
    card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
    // logo window: L = window centre in card fractions; drives the mask, its shadow and the cast logo
    const L = { x: 0.62, y: 0.5 }, cast = $(".fl-cast", wrap);
    const paint = () => {
      const w = card.offsetWidth, h = card.offsetHeight, s = w * 0.66;
      card.style.setProperty("--ls", `${s}px`);
      card.style.setProperty("--lx", `${L.x * w - s / 2}px`);
      card.style.setProperty("--ly", `${L.y * h - s / 2}px`);
      card.style.setProperty("--mx", `${L.x * 100}%`); card.style.setProperty("--my", `${L.y * 100}%`); card.style.setProperty("--ang", `${L.x * 220 + L.y * 120}deg`);
      if (motion) G.set(cast, { x: -(L.x - 0.5) * 110, y: -(L.y - 0.5) * 60 + 20, z: -160, rotation: (L.x - 0.5) * -12 });
    };
    paint();
    window.addEventListener("resize", paint);
    if (!motion) return;
    const idle = G.timeline({ repeat: -1, defaults: { duration: 2.6, ease: "sine.inOut" }, onUpdate: paint })
      .to(L, { x: 0.3, y: 0.35 }).to(L, { x: 0.55, y: 0.7 }).to(L, { x: 0.78, y: 0.3 }).to(L, { x: 0.62, y: 0.5 });
    {
      const rx = G.quickTo(wrap, "rotationX", { duration: 0.9, ease: "power3" }), ry = G.quickTo(wrap, "rotationY", { duration: 0.9, ease: "power3" });
      const lx = G.quickTo(L, "x", { duration: 0.5, ease: "power3", onUpdate: paint }), ly = G.quickTo(L, "y", { duration: 0.5, ease: "power3", onUpdate: paint });
      const mouse = (e) => e.pointerType === "mouse" || e.pointerType === "pen";
      wrap.addEventListener("pointerenter", (e) => { if (mouse(e)) idle.pause(); });
      wrap.addEventListener("pointermove", (e) => {
        if (!mouse(e)) return;
        idle.pause();
        const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        ry((x - 0.5) * 18); rx(-(y - 0.5) * 12);
        lx(G.utils.clamp(-0.1, 1.1, card.classList.contains("is-flipped") ? 1 - x : x)); ly(G.utils.clamp(-0.1, 1.1, y));
      });
      wrap.addEventListener("pointerleave", (e) => { if (!mouse(e)) return; rx(0); ry(0); G.delayedCall(1.2, () => { if (!wrap.matches(":hover")) G.to(L, { x: 0.62, y: 0.5, duration: 1.2, ease: "power2.inOut", onUpdate: paint, onComplete: () => idle.restart() }); }); });
    }
    G.fromTo(wrap, { rotationY: -70, rotationX: 24, y: 120, autoAlpha: 0 }, { rotationY: 0, rotationX: 0, y: 0, autoAlpha: 1, duration: 1.8, ease: "expo.out", delay: 0.3, scrollTrigger: { trigger: root$, start: "top 85%", once: true } });
    G.fromTo($$(".fl-badge", root$), { x: 60, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 1.2, stagger: 0.12, ease: "expo.out", clearProps: "transform", scrollTrigger: { trigger: $(".fl-badges", root$), start: "top 92%", once: true } });
    $$("[data-fl-count]", root$).forEach((b) => {
      const o = { v: +b.dataset.from || 0 }, n = +b.dataset.flCount, d = +b.dataset.dec;
      G.to(o, { v: n, duration: 2.2, ease: "power3.out", onUpdate: () => (b.textContent = o.v.toFixed(d)), scrollTrigger: { trigger: b, start: "top 90%", once: true } });
    });
    G.fromTo($$(".fl-stars b", root$), { clipPath: "inset(0 100% 0 0)" }, { clipPath: `inset(0 ${100 - (FL.rating / 5) * 100}% 0 0)`, duration: 2, ease: "power2.out", delay: 0.9 });
    if (seal) G.to(seal, { rotation: 200, ease: "none", scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 1 } });
  }

  /* ---- Freelancer Recap: both sides of her card, fanned like a fresh pull — tilt for foil, click to swap ---- */
  function recap(FL) {
    const host = $("#fl-recap"), R = FL.recap;
    if (!host || !R) return;
    const sides = [
      ["front", `Front of Christina's Freelancer Recap ${R.year} card: ${R.title}, ${R.wins} wins, ${R.countries} countries`],
      ["back", `Back of the card: ${R.wins} won, ${R.countries} countries, top skill ${R.topSkill}, fastest bid ${R.fastest.toLowerCase()}, ${R.milestones} milestones paid, profile note “${R.note}”`],
    ];
    host.innerHTML = `
      <div class="rc-copy">
        <span class="label">(iii) — Freelancer Recap ${R.year}</span>
        <h2 class="h2" data-words>Only ${R.rarity} freelancers <em>earned this card.</em></h2>
        <p class="rc-lead">Freelancer.com's ${R.year} Recap named Christina <b>“${R.title}”</b> — the card for a year of five-star work.</p>
        <dl class="rc-stats">${[[R.wins, "Wins"], [R.countries, "Countries"], [R.milestones, "Milestones paid"]].map(([n, l]) => `<div><dt>${l}</dt><dd data-rc-count="${n}">${motion ? 0 : n}</dd></div>`).join("")}</dl>
        <ul class="rc-facts"><li><span>Top skill</span><b>${R.topSkill}</b></li><li><span>Fastest bid</span><b>${R.fastest}</b></li></ul>
        <blockquote class="rc-note"><span class="label">Profile note</span><p>“${R.note}”</p></blockquote>
        <small class="fl-asof">From Christina's Freelancer Recap ${R.year} · stats ${R.period}</small>
      </div>
      <div class="rc-stage" id="rc-stage" tabindex="0" role="button" aria-label="Freelancer Recap card — press to show the other side">
        <i class="rc-glow" aria-hidden="true"></i>
        <div class="rc-tilt">${sides.map(([k, alt]) => `<figure class="rc-card rc-card--${k}"><img src="${R[k]}" alt="${alt}" width="518" height="726" loading="lazy" /><i class="rc-holo" aria-hidden="true"></i><i class="rc-shine" aria-hidden="true"></i></figure>`).join("")}</div>
        <span class="rc-hint">${finePointer ? "Tilt to catch the foil · click to swap sides" : "Tap to swap sides"}</span>
      </div>`;
    const stage = $("#rc-stage"), tilt = $(".rc-tilt", host), cards = $$(".rc-card", host);
    let order = [0, 1], busy = false;
    const under = () => (window.innerWidth < 900 ? "20%" : "30%");
    const poses = () => [{ x: "0%", y: 0, rotation: -3, scale: 1, zIndex: 2 }, { x: under(), y: -16, rotation: 7, scale: 0.93, zIndex: 1 }];
    const place = (instant) => order.forEach((c, k) => (instant || !motion ? G.set(cards[c], poses()[k]) : G.to(cards[c], { ...poses()[k], duration: 0.9, ease: "expo.out" })));
    const swap = () => {
      if (busy) return;
      const top = cards[order[0]];
      order = [order[1], order[0]];
      if (!motion) return place(true);
      busy = true;
      G.timeline({ onComplete: () => (busy = false) })
        .to(top, { x: "-58%", y: 30, rotation: -16, duration: 0.38, ease: "power2.in" })
        .add(() => { G.set(top, { zIndex: 0 }); place(); });
    };
    place(true);
    window.addEventListener("resize", () => place(true));
    stage.addEventListener("click", swap);
    stage.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); swap(); } });
    // foil position (CSS vars) — follows a mouse, drifts on its own otherwise
    const F = { x: 30, y: 25 };
    const foil = () => { stage.style.setProperty("--px", `${F.x}%`); stage.style.setProperty("--py", `${F.y}%`); };
    foil();
    if (!motion) return;
    const drift = G.timeline({ repeat: -1, yoyo: true, defaults: { duration: 3.2, ease: "sine.inOut" }, onUpdate: foil }).to(F, { x: 75, y: 70 }).to(F, { x: 40, y: 85 });
    if (finePointer) {
      const rx = G.quickTo(tilt, "rotationX", { duration: 0.8, ease: "power3" }), ry = G.quickTo(tilt, "rotationY", { duration: 0.8, ease: "power3" });
      stage.addEventListener("pointermove", (e) => {
        drift.pause();
        const r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        ry((x - 0.5) * 22); rx(-(y - 0.5) * 16);
        F.x = x * 100; F.y = y * 100; foil();
      });
      stage.addEventListener("pointerleave", () => { rx(0); ry(0); drift.resume(); });
    }
    G.fromTo(cards, { y: 260, rotation: (i) => (i ? 24 : -18), autoAlpha: 0 }, { y: (i) => poses()[i].y, rotation: (i) => poses()[i].rotation, autoAlpha: 1, duration: 1.6, stagger: 0.14, ease: "expo.out", scrollTrigger: { trigger: stage, start: "top 85%", once: true } });
    $$("[data-rc-count]", host).forEach((d) => {
      const o = { v: 0 }, n = +d.dataset.rcCount;
      G.to(o, { v: n, duration: 2, ease: "power3.out", onUpdate: () => (d.textContent = Math.round(o.v)), scrollTrigger: { trigger: d, start: "top 92%", once: true } });
    });
  }

  /* ---- Client reviews: a fanned deck of editorial quote cards ---- */
  function reviews(FL) {
    const host = $("#fl-reviews"), T = FL.testimonials || [];
    if (!host || !T.length) return;
    const pad = (n) => String(n).padStart(2, "0");
    const initials = (w) => w.replace(/[^A-Za-z ]/g, "").trim().split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase();
    host.innerHTML = `
      <div class="rv-head">
        <span class="label">(ii) — Client reviews</span>
        <h2 class="h2" data-words>Five stars, <em>in their words.</em></h2>
        <div class="rv-score"><b>${FL.rating.toFixed(1)}</b><span><i>★★★★★</i><small>Rated in the top ${FL.top}% of freelancers on Freelancer.com</small></span></div>
        <div class="rv-nav">
          <button class="rv-btn" type="button" data-rv="-1" aria-label="Previous review">←</button>
          <span class="rv-count"><b>01</b> / ${pad(T.length)}</span>
          <button class="rv-btn" type="button" data-rv="1" aria-label="Next review">→</button>
        </div>
        <a class="rv-all" href="${FL.url}" target="_blank" rel="noopener">Read her reviews on Freelancer ↗</a>
      </div>
      <div class="rv-deck" id="rv-deck" tabindex="0" aria-roledescription="carousel" aria-label="Client reviews — click, swipe or use arrow keys">
        ${T.map((t, i) => `<figure class="rv-card rv-c${i % 4}" data-len="${t.quote.length > 300 ? "xl" : t.quote.length > 150 ? "l" : "s"}">
          <span class="rv-mark" aria-hidden="true">“</span>
          <div class="rv-top"><span class="rv-stars" aria-label="5 stars">★★★★★</span><span class="rv-tag">${t.stack}</span></div>
          <blockquote>${t.quote}</blockquote>
          <figcaption><span class="rv-av" aria-hidden="true">${initials(t.who)}</span><span class="rv-who"><b>${t.who}</b><small>${t.where} · ${t.date}</small></span><em>${t.project}</em></figcaption>
        </figure>`).join("")}
      </div>`;
    const cards = $$(".rv-card", host), n = cards.length, deck = $("#rv-deck"), count = $(".rv-count b", host);
    let cur = 0, busy = false, timer = null, stopped = false;
    const pose = (k) => ({ x: k * 26, y: k * -22, rotation: k * 3.2, scale: 1 - k * 0.045, autoAlpha: k > 3 ? 0 : 1, zIndex: n - k });
    const place = (instant) => cards.forEach((c, i) => {
      const k = (i - cur + n) % n;
      c.setAttribute("aria-hidden", k ? "true" : "false");
      if (instant || !motion) G.set(c, pose(k)); else G.to(c, { ...pose(k), duration: 0.9, ease: "expo.out" });
    });
    const go = (d) => {
      if (busy) return;
      const leaving = cards[cur];
      cur = (cur + d + n) % n;
      count.textContent = pad(cur + 1);
      if (!motion) return place(true);
      busy = true;
      const off = { x: -Math.min(520, window.innerWidth * 0.4), y: 70, rotation: -16, autoAlpha: 0 };
      if (d > 0) {
        G.to(leaving, { ...off, duration: 0.5, ease: "power3.in", onComplete: () => { G.set(leaving, { zIndex: 0 }); place(); busy = false; } });
      } else {
        G.set(cards[cur], { ...off, zIndex: n + 1 });
        place(); setTimeout(() => (busy = false), 450);
      }
    };
    const stop = () => { stopped = true; clearInterval(timer); };
    place(true);
    $$(".rv-btn", host).forEach((b) => b.addEventListener("click", () => { go(+b.dataset.rv); stop(); }));
    deck.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); stop(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); stop(); }
    });
    let sx = null, swiped = false;
    deck.addEventListener("pointerdown", (e) => { sx = e.clientX; swiped = false; });
    deck.addEventListener("pointerup", (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 40) { swiped = true; go(e.clientX < sx ? 1 : -1); stop(); } sx = null; });
    deck.addEventListener("click", () => { if (!swiped) { go(1); stop(); } });
    if (!motion) return;
    // autoplay while on screen, until someone interacts
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting && !stopped) timer = setInterval(() => go(1), 5200); }, { threshold: 0.4 }).observe(deck);
      deck.addEventListener("pointerenter", () => clearInterval(timer));
    }
    G.fromTo(cards, { y: 180, rotation: 14, autoAlpha: 0 }, { y: (i) => pose(i).y, rotation: (i) => pose(i).rotation, autoAlpha: (i) => pose(i).autoAlpha, duration: 1.4, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: deck, start: "top 85%", once: true } });
    const sc = $(".rv-score b", host), o = { v: 0 };
    sc.textContent = "0.0";
    G.to(o, { v: FL.rating, duration: 1.8, ease: "power3.out", onUpdate: () => (sc.textContent = o.v.toFixed(1)), scrollTrigger: { trigger: host, start: "top 80%", once: true } });
  }
