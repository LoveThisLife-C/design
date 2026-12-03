
  /* ================= HOME: hero ================= */
  function heroSetup() {
    const hero = $(".hero");
    if (!hero) return () => {};
    lazyVideo($("#hero-video"), ED.heroVideo);
    const lines = $$(".hero-line", hero);
    const chars = lines.flatMap((l) => splitChars(l));
    if (!motion) return () => {};
    G.set(chars, { yPercent: 110, rotationX: -95, transformOrigin: "50% 100% -0.3em", transformPerspective: 900 });
    G.set($$(".hero-fade", hero), { autoAlpha: 0, y: 20 });
    G.set($(".hero-rule", hero), { scaleX: 0 });

    const st = { trigger: hero, start: "top top", end: "bottom top", scrub: true };
    G.to($(".hero-line--1", hero), { xPercent: -4, ease: "none", scrollTrigger: st });
    G.to($(".hero-line--2", hero), { xPercent: 5, ease: "none", scrollTrigger: st });
    G.to($(".hero-line--3", hero), { xPercent: -2, ease: "none", scrollTrigger: st });
    G.to($(".hero-title", hero), { yPercent: 22, autoAlpha: 0.2, ease: "none", scrollTrigger: st });
    G.to($(".hero-video video", hero), { scale: 1.25, yPercent: 12, ease: "none", scrollTrigger: st });

    // returned: play intro after the preloader
    return () =>
      G.timeline({ delay: 0.1 })
        .to(chars, { yPercent: 0, rotationX: 0, duration: 1.8, stagger: { each: 0.035 }, ease: "expo.out" })
        .to($(".hero-rule", hero), { scaleX: 1, duration: 1.6, ease: "expo.inOut" }, 0.3)
        .to($$(".hero-fade", hero), { autoAlpha: 1, y: 0, duration: 1.4, stagger: 0.08, ease: "expo.out" }, 0.6);
  }

  /* ---- velocity marquee ---- */
  function marquee() {
    const mq = $("#mq"), track = $("#mq-track");
    if (!mq || !track) return;
    const words = ["UX", "UI", "App Design", "Game Design", "Book Covers", "ePub", "KDP", "Branding", "Illustration", "Packaging", "Video Editing", "Motion", "Colour"];
    const row = (h) => `<div class="mq-row" ${h ? 'aria-hidden="true"' : ""}>${words.map((w, i) => `<span class="mq-word ${i % 2 ? "mq-word--it" : ""}">${w}<i>✦</i></span>`).join("")}</div>`;
    track.innerHTML = row() + row(1);
    if (!motion) return;
    let x = 0, dir = -1, boost = 0, active = false;
    ST.create({
      trigger: mq, start: "top bottom", end: "bottom top",
      onToggle: (s) => (active = s.isActive),
      onUpdate: (s) => { dir = s.direction === 1 ? -1 : 1; boost = Math.min(Math.abs(s.getVelocity()) / 220, 12); },
    });
    G.ticker.add((t, dt) => {
      if (!active) return;
      boost *= 0.92;
      x += dir * (0.012 + 0.02 * boost) * (dt / 16.67);
      if (x <= -50) x += 50;
      if (x > 0) x -= 50;
      G.set(track, { xPercent: x });
    });
    G.from(mq, { rotate: -2.5, yPercent: 30, ease: "none", scrollTrigger: { trigger: mq, start: "top bottom", end: "top 40%", scrub: true } });
  }

  function stats() {
    const el = $("#home-stats");
    if (!el) return;
    const tools = new Set(STACKS.flatMap((s) => s.tools)).size;
    const surfaces = STACKS.reduce((n, s) => n + (s.products || []).length, 0);
    const patterns = STACKS.reduce((n, s) => n + (s.experiences || []).length, 0);
    const data = [[STACKS.length, "", "Design disciplines"], [tools, "+", "Tools in rotation"], [surfaces, "", "Concept frames"], [patterns, "", "Project types"]];
    el.innerHTML = data.map(([n, sup, l]) => `<div class="stat"><strong><b data-count="${n}">${pad(motion ? 0 : n)}</b>${sup ? `<sup>${sup}</sup>` : ""}</strong><span>${l}</span></div>`).join("");
    if (!motion) return;
    $$("[data-count]", el).forEach((b) => {
      const o = { v: 0 };
      G.to(o, { v: Number(b.dataset.count), duration: 2, ease: "power3.out", onUpdate: () => (b.textContent = pad(o.v)), scrollTrigger: { trigger: el, start: "top 85%", once: true } });
    });
    G.from($$(".stat", el), { y: 40, autoAlpha: 0, duration: 1.2, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 85%", once: true } });
  }

  /* ================= HOME: stack rows + 3D follow card ================= */
  function stackRows() {
    const el = $("#home-stacks");
    if (!el) return;
    el.innerHTML = STACKS.map((s, i) => `
      <a class="row" href="/${s.slug}/" data-i="${i}">
        <span class="row-num">(${pad(i + 1)})</span>
        <span class="row-title">${accent(s.title)}</span>
        <span class="row-tag">${s.tagline}</span>
        <span class="row-meta">${s.tools.length} tools</span>
        <span class="row-arrow" aria-hidden="true">→</span>
        <img class="row-thumb" src="${s.image}" alt="" loading="lazy" />
      </a>`).join("");
    if (motion) G.from($$(".row", el), { y: 60, autoAlpha: 0, duration: 1.2, ease: "expo.out", stagger: 0.07, scrollTrigger: { trigger: el, start: "top 85%", once: true } });
    if (!motion || !finePointer) return;

    const follow = document.createElement("div");
    follow.className = "follow";
    follow.setAttribute("aria-hidden", "true");
    follow.innerHTML = `<div class="follow-card">${STACKS.map((s) => `<video muted loop playsinline preload="none" poster="${s.image}" data-src="${s.video}"></video>`).join("")}</div>`;
    document.body.appendChild(follow);
    const card = $(".follow-card", follow);
    const vids = $$("video", follow);
    const xTo = G.quickTo(follow, "x", { duration: 0.6, ease: "power3" });
    const yTo = G.quickTo(follow, "y", { duration: 0.6, ease: "power3" });
    const rTo = G.quickTo(card, "rotationY", { duration: 0.8, ease: "power3" });
    const zTo = G.quickTo(card, "rotationZ", { duration: 0.8, ease: "power3" });
    let lx = 0;
    el.addEventListener("pointermove", (e) => {
      const w = follow.offsetWidth, h = follow.offsetHeight;
      xTo(e.clientX - w / 2); yTo(e.clientY - h / 2);
      const v = e.clientX - lx; lx = e.clientX;
      rTo(G.utils.clamp(-25, 25, v * 1.2)); zTo(G.utils.clamp(-8, 8, v * 0.4));
    });
    $$(".row", el).forEach((row) =>
      row.addEventListener("pointerenter", (e) => {
        if (!follow.classList.contains("on")) { G.set(follow, { x: e.clientX - follow.offsetWidth / 2, y: e.clientY - follow.offsetHeight / 2 }); lx = e.clientX; }
        vids.forEach((v, i) => {
          const on = i === Number(row.dataset.i);
          v.classList.toggle("on", on);
          if (on) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
        });
        follow.classList.add("on");
      }),
    );
    el.addEventListener("pointerleave", () => { follow.classList.remove("on"); vids.forEach((v) => v.pause()); });
  }
