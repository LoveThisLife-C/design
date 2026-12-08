
  /* ================= HOME: showreel — video grows to full-bleed, clips per stack ================= */
  function reel() {
    const sec = $("#reel"), frame = $("#reel-frame");
    if (!sec || !frame) return;
    frame.innerHTML = STACKS.map((s, i) => `<video muted loop playsinline preload="none" poster="${s.image}" data-src="${s.video}" class="${i === 0 ? "on" : ""}"></video>`).join("");
    $("#reel-dots").innerHTML = STACKS.map((_, i) => `<i class="${i === 0 ? "on" : ""}"></i>`).join("");
    const vids = $$("video", frame), dots = $$("#reel-dots i"), name = $("#reel-name"), title = $("[data-reel-title]");
    let cur = -1;
    const show = (i) => {
      if (i === cur) return;
      cur = i;
      vids.forEach((v, k) => {
        v.classList.toggle("on", k === i);
        if (k === i) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
      });
      dots.forEach((d, k) => d.classList.toggle("on", k === i));
      name.textContent = STACKS[i].title;
    };
    if (!motion) { frame.style.clipPath = "none"; show(0); return; }
    new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (cur < 0) show(0); else vids[cur].play().catch(() => {}); } else vids.forEach((v) => v.pause()); }, { rootMargin: "200px" }).observe(sec);
    const tl = G.timeline({
      scrollTrigger: {
        trigger: $(".reel-pin", sec), start: "top top", end: `+=${(STACKS.length + 1) * 70}%`, pin: true, scrub: 1, anticipatePin: 1,
        onUpdate: (s) => { const p = G.utils.clamp(0, 0.999, (s.progress - 0.3) / 0.7); show(s.progress < 0.3 ? 0 : Math.floor(p * STACKS.length)); },
      },
    });
    tl.fromTo(frame, { clipPath: isMobile() ? "inset(25% 8% 25% 8% round 18px)" : "inset(22% 30% 22% 30% round 24px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "power2.inOut", duration: 0.3 })
      .fromTo(title, { scale: 1 }, { scale: 2.4, autoAlpha: 0, ease: "power2.in", duration: 0.25 }, 0.05)
      .to({}, { duration: 0.7 });
  }

  /* ================= HOME: places — fly through the work in depth ================= */
  function places() {
    const sec = $("#places"), el = $("#home-places");
    if (!el || !ED.places) return;
    // the 7 places, interleaved with one framed still from each stack
    const extra = STACKS.map((s) => (s.gallery || [])[0] && { slug: s.slug, src: s.gallery[0].src, alt: s.gallery[0].title, label: s.gallery[0].title });
    const items = [];
    ED.places.forEach((p, i) => { items.push(p); if (extra[i]) items.push(extra[i]); });
    const N = items.length;
    el.innerHTML = items.map((p, i) => {
      const stack = STACKS.find((s) => s.slug === p.slug);
      return `<a class="place" href="${stack ? `/${stack.slug}/` : "/contact/"}" data-i="${i}">
        <img src="${p.src}" alt="${p.alt}" loading="lazy" />
        <span class="credit">${pad(i + 1)}</span>
        <span class="cap"><span>${stack ? stack.short : "Visit us"}</span><b>${p.label}</b></span></a>`;
    }).join("");
    const use3d = motion && !isMobile();
    sec.classList.toggle("is-3d", use3d);
    const tiles = $$(".place", el), now = $("#pz-now"), count = $("#pz-count"), bar = $("#pz-bar"), title = $("#pz-title");
    const info = (i) => { const p = items[i], st = STACKS.find((s) => s.slug === p.slug); return `<span class="label">${pad(i + 1)} — ${st ? st.short : "Studio"}</span><b>${p.label}</b>`; };
    if (!use3d) { if (motion) G.from(tiles, { clipPath: "inset(100% 0 0 0)", duration: 1.6, ease: "expo.inOut", stagger: 0.06, scrollTrigger: { trigger: el, start: "top 85%", once: true } }); return; }
    // scatter positions around the centre (never dead-centre, so the path stays open)
    const spots = [[-0.27, -0.12], [0.26, 0.1], [-0.2, 0.16], [0.3, -0.14], [-0.33, 0.02], [0.18, 0.2], [-0.1, -0.2], [0.34, 0.02], [-0.28, 0.18], [0.12, -0.2], [-0.34, -0.1], [0.24, 0.16], [-0.16, 0.06]];
    const sizes = [1, 0.8, 0.9, 1.1, 0.85, 0.95, 0.8, 1, 0.9, 0.85, 1.05, 0.9, 1];
    let D = 0, P = 0, mx = 0, my = 0, lastP = 0;
    const layout = () => {
      P = innerWidth * 0.7; D = innerWidth * 0.55;
      $("#pz-stage").style.perspective = `${P}px`;
      tiles.forEach((t, i) => { const w = Math.min(innerWidth * 0.3, 470) * sizes[i % sizes.length]; t.style.width = `${w}px`; t.style.height = `${w * (i % 3 === 1 ? 1.25 : 0.78)}px`; t.style.marginLeft = `${-w / 2}px`; t.style.marginTop = `${(-w * (i % 3 === 1 ? 1.25 : 0.78)) / 2}px`; });
    };
    let last = -1;
    const render = (p) => {
      lastP = p;
      const cam = p * (N + 0.6) * D; // camera travel
      let best = -1, bestZ = -1e9;
      tiles.forEach((t, i) => {
        const [sx, sy] = spots[i % spots.length];
        const z = -(i + 1) * D + cam;
        const fadeIn = G.utils.clamp(0, 1, (z + D * 4.2) / (D * 1.6));
        const fadeOut = G.utils.clamp(0, 1, (P * 0.82 - z) / (P * 0.35));
        const o = fadeIn * fadeOut;
        const spread = 1 + Math.max(0, z / P) * 0.9; // drift outwards as it passes the camera
        t.style.transform = `translate3d(${(sx * innerWidth * spread + mx * (z / D) * 8).toFixed(1)}px, ${(sy * innerHeight * spread + my * (z / D) * 6).toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${(-sx * 18).toFixed(1)}deg)`;
        t.style.opacity = o.toFixed(3);
        t.style.visibility = o < 0.01 ? "hidden" : "visible";
        t.style.filter = z < -D * 2 ? `blur(${Math.min(6, (-z - D * 2) / D * 3).toFixed(1)}px)` : "none";
        if (z < P * 0.5 && z > bestZ) { bestZ = z; best = i; }
      });
      if (best !== last) {
        last = best;
        tiles.forEach((t, i) => t.classList.toggle("is-near", i === best));
        now.innerHTML = best >= 0 ? info(best) : "";
        count.textContent = `${pad(best + 1)} / ${pad(N)}`;
      }
      title.style.opacity = G.utils.clamp(0, 1, 1 - p * 7);
      title.style.transform = `translate(-50%, -50%) scale(${1 + p * 6})`;
      bar.style.transform = `scaleX(${p})`;
    };
    layout(); render(0);
    if (finePointer) window.addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; if (sec.getBoundingClientRect().top < 10 && sec.getBoundingClientRect().bottom > innerHeight) render(lastP); }, { passive: true });
    ST.create({
      trigger: $("#pz-pin"), start: "top top", end: () => `+=${innerHeight * (N * 0.45 + 0.6)}`, pin: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: (s) => render(s.progress), onRefresh: (s) => { layout(); render(s.progress); },
    });
  }

  /* ================= HOME: method — pinned stepper ================= */
  function method() {
    const sec = $("#method"), cards = $("#xp-cards");
    if (!sec || !cards) return;
    const steps = [
      ["i.", "Discover", "A brief, a mood board and the plain facts — audience, formats, deadlines and where the work will live.", ["Brief & references", "Mood boards", "Format plan"], STACKS[1].video],
      ["ii.", "Design", "Concepts first, then one direction refined to the pixel, page or frame — with you in the file at every step.", ["2–3 concepts", "Live Figma / proofs", "Weekly reviews"], STACKS[2].video],
      ["iii.", "Deliver", "Print-ready, upload-ready and edit-ready files — plus the templates and guidelines to keep it all consistent.", ["Final files", "Templates", "Guidelines"], STACKS[3].video],
    ];
    $("#xp-steps").innerHTML = steps.map(([, t], i) => `<div class="xp-step"><b>${pad(i + 1)} ${t}</b><span><i></i></span></div>`).join("");
    cards.innerHTML = steps.map(([r, t, p, tags, v]) => `
      <article class="xp-card">
        <div><span class="roman">${r}</span><h3>${t}</h3><p>${p}</p><ul>${tags.map((x) => `<li>${x}</li>`).join("")}</ul></div>
        <figure><video muted loop playsinline preload="none" data-src="${v}"></video></figure>
      </article>`).join("");
    $$("video", cards).forEach((v) => lazyVideo(v, v.dataset.src));
    const num = $("#xp-num");
    if (!motion) { sec.classList.add("xp--static"); return; }
    const c = $$(".xp-card", cards), bars = $$(".xp-step i", sec);
    G.set(c, { autoAlpha: 0, y: 40 });
    const o = { t: -1 };
    const tl = G.timeline({
      defaults: { ease: "power2.inOut" },
      onUpdate: () => {
        bars.forEach((b, n) => (b.style.transform = `scaleX(${G.utils.clamp(0, 1, o.t - n + 1)})`));
        num.textContent = pad(G.utils.clamp(1, 3, Math.round(o.t) + 1));
      },
      scrollTrigger: { trigger: $("#xp-pin"), start: "top top", end: `+=${(steps.length + 0.6) * 85}%`, pin: true, scrub: 1, anticipatePin: 1 },
    });
    tl.to({}, { duration: 0.15 }).to(o, { t: 0, duration: 1.2 }).to(c[0], { autoAlpha: 1, y: 0, duration: 0.45, ease: "power3.out" }, "-=0.45").to({}, { duration: 0.3 });
    for (let e = 1; e < steps.length; e++) {
      const t = tl.duration();
      tl.to(o, { t: e, duration: 1 }, t)
        .to(c[e - 1], { autoAlpha: 0, y: -40, duration: 0.35, ease: "power2.in" }, t + 0.1)
        .to(c[e], { autoAlpha: 1, y: 0, duration: 0.45, ease: "power3.out" }, t + 0.55)
        .to({}, { duration: 0.3 });
    }
  }

  /* ================= stack page ================= */
  function stackPage() {
    const root$ = $("#stack-page");
    if (!root$) return;
    const idx = STACKS.findIndex((s) => s.slug === root$.dataset.slug);
    const stack = STACKS[idx];
    if (!stack) { root$.innerHTML = `<section class="ct wrap" data-tone="light"><h1 class="ct-title">Not <em>found.</em></h1></section>`; return; }
    const next = STACKS[(idx + 1) % STACKS.length];
    document.title = `${stack.title} · lovethislife design`;
    root$.innerHTML = `
      <section class="sp-hero" data-tone="light">
        <div class="wrap">
          <div class="sp-crumbs"><a class="label" href="/#stacks">← All disciplines</a><span class="label"><b>${pad(idx + 1)}</b> / ${pad(STACKS.length)}</span></div>
          <span class="label">Discipline — ${stack.short}</span>
          <h1 class="sp-title" data-chars>${accent(stack.title)}</h1>
          <div class="sp-meta" data-stagger>
            <div><span class="label">Focus</span><span>${stack.tagline}</span></div>
            <div><span class="label">Toolkit</span><span>${stack.tools.length} tools · ${(stack.platforms || []).length} platforms</span></div>
            <div><span class="label">Surfaces</span><span>${(stack.products || []).length} concept frames</span></div>
            <div><span class="label">Lead</span><span>${SITE.leader.name} — ${SITE.leader.location}</span></div>
          </div>
        </div>
        <div class="sp-media" id="sp-media"><div class="sp-media-inner"><video muted loop playsinline poster="${stack.image}" id="sp-video"></video><span class="cap">${stack.title} — in motion</span></div></div>
      </section>
      <section class="sec" data-tone="light">
        <div class="wrap two-col">
          <span class="label">(i) — Overview</span>
          <p class="lead-xl scrub-words" data-scrub-words>${stack.description}</p>
          <div class="toolbox"><span class="label">(ii) — Tools we design with</span><div class="chips" data-stagger>${stack.tools.map((t) => `<span class="chip">${t}</span>`).join("")}</div></div>
        </div>
      </section>
      <section class="sec pf" data-tone="light" style="padding-top:0">
        <div class="wrap">
          <div class="sec-head"><span class="label">(iii) — Platforms</span><h2 class="h2" data-words>Made for where <em>it will live.</em></h2><span class="label sec-aside">${(stack.platforms || []).length} platforms · hover a tag</span></div>
          <div class="pf-rail" aria-hidden="true"><i></i></div>
          <ul class="pf-grid">${(stack.platforms || []).map((p, i) => `<li class="pf-tag" style="--i:${i};--sw:${((i * 37) % 9) - 4}deg" tabindex="0"><div class="pf-card"><div class="pf-front"><span class="pf-hole"></span><span class="pf-logo">${p.icon ? `<img src="https://cdn.simpleicons.org/${p.icon}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('b'),{textContent:'${p.name.replace(/[^A-Za-z]/g, "").slice(0, 2)}'}))" />` : `<b>${p.name.replace(/[^A-Za-z]/g, "").slice(0, 2)}</b>`}</span><strong>${p.name}</strong><small>${pad(i + 1)}</small></div><div class="pf-back"><span class="pf-hole"></span><small>${p.name}</small><p>${p.note}</p><em>In production ✦</em></div></div></li>`).join("")}</ul>
        </div>
      </section>
      <section class="sec" data-tone="light" style="padding-top:0">
        <div class="wrap">
          <div class="sec-head"><span class="label">(iv) — In product</span><h2 class="h2" data-words>Work, <em>framed.</em></h2><span class="label sec-aside">Auto-plays · hover to pause</span></div>
          ${solutionStageMarkup(stack.products || [])}
        </div>
      </section>
      ${pastMarkup(stack)}
      <section class="sec" data-tone="light">
        <div class="wrap">
          <div class="sec-head"><span class="label">(vi) — Skills</span><h2 class="h2" data-words>Depth across <em>the craft.</em></h2><span class="label sec-aside">${(stack.skills || []).length} disciplines</span></div>
          <ol class="skills" data-stagger>${(stack.skills || []).map((s) => `<li>${s}</li>`).join("")}</ol>
        </div>
      </section>
      <section class="sec" data-tone="dark">
        <div class="wrap">
          <div class="sec-head"><span class="label">(vii) — Selected experience</span><h2 class="h2" data-words>Projects we <em>know by heart.</em></h2><span class="label sec-aside">${stack.experiences.length} project types</span></div>
          <div class="exp" data-stagger>${stack.experiences.map((e, i) => `<article class="exp-item"><span>${pad(i + 1)}</span><h3>${e.title}</h3><p>${e.detail}</p></article>`).join("")}</div>
        </div>
      </section>
      <a class="next" href="/${next.slug}/" data-tone="dark">
        <video muted loop playsinline preload="none" poster="${next.image}" id="next-video"></video>
        <div class="wrap"><span class="label">Next discipline — ${pad(((idx + 1) % STACKS.length) + 1)} / ${pad(STACKS.length)}</span><span class="display" data-chars>${accent(next.title)} →</span></div>
      </a>
      <section class="sec cta" data-tone="dark">
        <div class="wrap">
          <span class="label">(viii) — Next step</span>
          <h2 class="cta-title" data-words>Want this for <em>your project?</em></h2>
          <div class="cta-row">
            <div><span class="label">Enquiries</span><a href="/contact/">Project form →</a></div>
            <div><span class="label">Discipline</span><span>${stack.title}</span></div>
            <div><span class="label">Local time</span><span><time data-clock>--:--</time> PT</span></div>
            <a class="btn" data-magnetic href="/contact/?stack=${encodeURIComponent(stack.title)}"><span>Talk with ${SITE.leader.name} <span class="ico">→</span></span></a>
          </div>
        </div>
      </section>`;
    lazyVideo($("#sp-video"), stack.video);
    lazyVideo($("#next-video"), next.video);
    $$("[data-lv]").forEach((it) => {
      const screen = $(".lv-screen", it), shot = $(".lv-shot", it), pscr = $(".lv-pscreen", it), pshot = $(".lv-pscreen img", it);
      [shot, pshot].forEach((im) => im && !im.complete && im.addEventListener("load", () => ST && ST.refresh(), { once: true }));
      if (!motion) return;
      const tl = G.timeline({ scrollTrigger: { trigger: it, start: "top 75%", end: "bottom 25%", scrub: 1, invalidateOnRefresh: true } });
      if (shot) tl.to(shot, { y: () => -Math.max(0, shot.offsetHeight - screen.clientHeight), ease: "none" }, 0);
      if (pshot) tl.to(pshot, { y: () => -Math.max(0, pshot.offsetHeight - pscr.clientHeight), ease: "none" }, 0);
      G.fromTo($(".lv-win", it), { rotationX: 14, y: 60, transformPerspective: 1600 }, { rotationX: 0, y: 0, ease: "none", scrollTrigger: { trigger: it, start: "top bottom", end: "top 35%", scrub: true } });
      const ph = $(".lv-phone", it), note = $(".lv-note", it);
      if (ph) G.fromTo(ph, { y: isMobile() ? 30 : 140, rotation: 6 }, { y: isMobile() ? 0 : -30, rotation: -2, ease: "none", scrollTrigger: { trigger: it, start: "top bottom", end: "bottom top", scrub: true } });
      if (note && !isMobile()) G.fromTo(note, { y: 80, rotation: -7 }, { y: -60, rotation: -2, ease: "none", scrollTrigger: { trigger: it, start: "top bottom", end: "bottom top", scrub: true } });
      G.from($$(".lv-info > *", it), { y: 30, opacity: 0, duration: 1, stagger: 0.07, ease: "power3.out", scrollTrigger: { trigger: it, start: "top 70%", once: true } });
    });
    $$(".lv-device--app").forEach((d) => {
      if (!motion) return;
      const [a, b, c] = $$(".lv-card", d);
      const st = { trigger: d, start: "top 85%", end: "center 45%", scrub: 1 };
      G.from(a, { x: 0, rotation: 0, y: 30, ease: "none", scrollTrigger: st });
      G.from(c, { x: 0, rotation: 0, y: 30, ease: "none", scrollTrigger: { ...st } });
      G.from(b, { y: 90, ease: "none", scrollTrigger: { ...st } });
      G.from($(".lv-store", d), { y: 40, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: d, start: "top 80%", once: true } });
    });
    $$("[data-film]").forEach((pl) => {
      const v = $("video", pl), fill = $(".lv-tl-fill", pl), tc = $(".lv-tc", pl), btn = $("[data-film-sound]", pl.closest(".lv"));
      const t2 = (n) => String(Math.floor(n)).padStart(2, "0");
      const label = (on) => { if (btn) $("span", btn).firstChild.textContent = on ? "Mute " : "Play with sound "; };
      v.addEventListener("timeupdate", () => {
        fill.style.transform = `scaleX(${v.duration ? v.currentTime / v.duration : 0})`;
        tc.textContent = `00:${t2(v.currentTime / 60)}:${t2(v.currentTime % 60)}`;
      });
      v.addEventListener("play", () => pl.classList.add("is-playing"));
      v.addEventListener("pause", () => pl.classList.remove("is-playing"));
      if (motion && "IntersectionObserver" in window) {
        new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.35 }).observe(pl);
      }
      $(".lv-screen", pl).addEventListener("click", () => (v.paused ? v.play().catch(() => {}) : v.pause()));
      if (btn) btn.addEventListener("click", () => {
        v.muted = !v.muted;
        if (!v.muted) { v.currentTime = 0; v.play().catch(() => {}); }
        label(!v.muted);
      });
    });
    $$("[data-ar]").forEach((c, i) => {
      if (!motion) return;
      G.from(c, { y: 50, opacity: 0, duration: 1.1, delay: (i % 2) * 0.08, ease: "power3.out", scrollTrigger: { trigger: c, start: "top 88%", once: true } });
    });
    $$(".pf-tag").forEach((t) => t.addEventListener("click", () => t.classList.toggle("is-flip")));
    const inner = $(".sp-media-inner");
    if (motion) G.fromTo(inner, { clipPath: "inset(10% 18% 10% 18% round 20px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: "#sp-media", start: "top 85%", end: "top top", scrub: true } });
    else inner.style.clipPath = "none";
  }

  /* Past work: live client sites (real screenshots that scroll as you do), then the rest of the record —
     client projects with their review, portfolio pieces and labelled studio concepts. */
  function pastMarkup(stack) {
    const past = stack.past || [];
    if (!past.length) return "";
    const lives = past.filter((p) => p.live || p.film || p.app), rest = past.filter((p) => !p.live && !p.film && !p.app);
    const apps = past.filter((p) => p.app).length;
    const sites = past.filter((p) => p.live).length, films = past.filter((p) => p.film).length;
    const rated = past.filter((p) => p.r);
    const avg = rated.length ? (rated.reduce((s, p) => s + p.r, 0) / rated.length).toFixed(1) : "";
    const contact = `/contact/?stack=${encodeURIComponent(stack.title)}`;
    const badge = (p) => p.kind === "client" ? `<span class="pw-badge pw-badge--client">${p.r ? `★ ${p.r.toFixed(1)} · Freelancer client` : p.app ? `Client app · ${p.app.by}` : "Client project"}</span>`
      : p.kind === "portfolio" ? `<span class="pw-badge">Portfolio piece</span>` : `<span class="pw-badge pw-badge--concept">Studio concept</span>`;
    const tags = (p) => `<ul class="pw-tags">${p.tags.map((t) => `<li>${t}</li>`).join("")}</ul>`;
    const lock = `<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M3 6V4a3 3 0 0 1 6 0v2M2 6h8v7H2z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;
    const head = [sites && `${sites} live site${sites > 1 ? "s" : ""}`, films && `${films} film${films > 1 ? "s" : ""}`, apps && `${apps} app${apps > 1 ? "s" : ""} on the App Store`, rated.length && `${rated.length} client review${rated.length > 1 ? "s" : ""} · ★ ${avg}`].filter(Boolean).join(" · ") || `${past.length} projects`;
    const liveCase = (p, i) => `
            <article class="lv${i % 2 ? " lv--r" : ""}" data-lv>
              <div class="lv-stage">
                <b class="lv-num" aria-hidden="true">${pad(i + 1)}</b>
                ${p.app ? `<div class="lv-device lv-device--app">
                  <a class="lv-store" href="${p.app.url}" target="_blank" rel="noopener" aria-label="${p.t.split(" — ")[0]} on the App Store (new tab)">
                    <img class="lv-icon" src="${p.app.icon}" alt="" loading="lazy" />
                    <span class="lv-store-t"><b>${p.t.split(" — ")[0]}</b><small>${p.app.by} · iPhone</small></span>
                    <span class="lv-store-r"><b>★ ${p.app.rating.toFixed(1)}</b><small>${p.app.count} ratings</small></span>
                    <span class="lv-get">View</span>
                  </a>
                  <div class="lv-fan">${p.app.shots.map((src, k) => `<img class="lv-card lv-card--${k}" src="${src}" alt="${k ? "" : `App Store screenshots of ${p.t.split(" — ")[0]}`}" loading="lazy" />`).join("")}</div>
                </div>` : p.film ? `<div class="lv-device lv-device--film"><div class="lv-win lv-player" data-film>
                  <span class="lv-bar"><span class="lv-dots"><i></i><i></i><i></i></span><span class="lv-url">▶ ${p.t.split(" — ")[0]} · ${p.film.fmt}</span><span class="lv-on lv-rec"><i></i>Rec</span></span>
                  <span class="lv-screen lv-screen--film"><video src="${p.film.src}" poster="${p.film.poster}" preload="none" muted loop playsinline aria-label="${p.t}"></video><span class="lv-tc">00:00:00</span><span class="lv-play" aria-hidden="true">▶</span></span>
                  <span class="lv-tl" aria-hidden="true"><i class="lv-tl-fill"></i></span>
                </div></div>` : `<div class="lv-device"><a class="lv-win" href="${p.live.url}" target="_blank" rel="noopener" aria-label="Open ${p.live.host} (live site, new tab)">
                  <span class="lv-bar"><span class="lv-dots"><i></i><i></i><i></i></span><span class="lv-url">${lock}${p.live.host}</span><span class="lv-on"><i></i>Live</span></span>
                  <span class="lv-screen"><img class="lv-shot" src="${p.live.d}" alt="The live homepage of ${p.live.host}" loading="lazy" /></span>
                </a>
                <div class="lv-phone" aria-hidden="true"><span class="lv-pscreen"><img src="${p.live.m}" alt="" loading="lazy" /></span></div></div>`}
                ${p.q ? `<figure class="lv-note"><span class="lv-stars" aria-label="${p.r.toFixed(1)} out of 5">★★★★★</span><blockquote>“${p.q}”</blockquote><figcaption>Verified client · Freelancer.com</figcaption></figure>` : ""}
              </div>
              <div class="lv-info">
                <div class="pw-meta"><span class="label">Case ${pad(i + 1)} / ${pad(lives.length)}</span>${badge(p)}</div>
                <h3>${p.t}</h3>
                <p>${p.d}</p>
                ${tags(p)}
                <div class="lv-acts">${p.app ? `<a class="btn" data-magnetic href="${p.app.url}" target="_blank" rel="noopener"><span>View on the App Store <span class="ico">↗</span></span></a>` : p.film ? `<button class="btn" type="button" data-film-sound><span>Play with sound <span class="ico">♪</span></span></button>` : `<a class="btn" data-magnetic href="${p.live.url}" target="_blank" rel="noopener"><span>Visit ${p.live.host} <span class="ico">↗</span></span></a>`}<a class="pw-link" href="${contact}">Want one like it? <span>→</span></a></div>
              </div>
            </article>`;
    const card = (p, i) => `
            <article class="ar-card ar-card--${p.kind}" data-ar>
              <div class="pw-meta"><span class="label">${pad(i + 1)}</span>${badge(p)}</div>
              <h3>${p.t}</h3>
              <p>${p.d}</p>
              ${tags(p)}
              ${p.q ? `<blockquote class="ar-q"><p>${p.q}</p><cite>${p.r ? `${"★".repeat(Math.round(p.r))} · ` : ""}Verified client · Freelancer.com</cite></blockquote>` : ""}
            </article>`;
    return `<section class="sec pw" data-tone="light" style="padding-top:0">
        <div class="wrap">
          <div class="sec-head"><span class="label">(v) — Past work</span><h2 class="h2" data-words>${lives.length ? "Live, launched," : "Delivered and"} <em>reviewed.</em></h2><span class="label sec-aside">${head}</span></div>
          ${lives.length ? `<div class="lv-list">${lives.map(liveCase).join("")}
          </div>` : ""}
          ${rest.length ? `<div class="ar">
            <div class="ar-head"><span class="label">${lives.length ? "More from the record" : "From the record"}</span><a class="pw-link" href="${contact}">Have something similar in mind? <span>→</span></a></div>
            <div class="ar-grid">${rest.map(card).join("")}
            </div>
          </div>` : ""}
          <p class="pw-note">Reviews are quoted from verified Freelancer.com clients. Live sites open in a new tab; screenshots taken from the live sites; films are the delivered cut; app screenshots and ratings are from the App Store. Studio concepts are self-initiated ideas.</p>
        </div>
      </section>`;
  }

  function solutionStageMarkup(products) {
    if (!products.length) return "";
    const first = products[0];
    const det = (p) => (p.details || []).map((d) => `<li>${d}</li>`).join("");
    const blt = (p) => (p.built || []).map((d) => `<span class="chip">${d}</span>`).join("");
    return `
      <div class="solution-stage" data-solution-stage>
        <div class="solution-stage-grid">
          <ol class="solution-list" aria-label="Solutions">${products.map((p, i) => `<li><button type="button" class="solution-item ${i ? "" : "is-active"}" data-index="${i}" aria-pressed="${!i}"><span class="solution-num">${pad(i + 1)}</span><span class="solution-item-body"><strong>${p.title}</strong><em>${(p.built || [p.device]).join(" · ")}</em></span></button></li>`).join("")}</ol>
          <div class="solution-viewport">
            <div class="solution-viewport-meta"><span><i data-solution-index>01</i> / ${pad(products.length)} — Look</span><span data-solution-device>${first.device || "product"}</span></div>
            <div class="solution-frames">${products.map((p, i) => `
              <figure class="solution-frame ${i ? "" : "is-active"}" data-frame="${i}">
                <div class="sf-look"><img src="${p.still || p.look || p.src}" alt="" ${i ? 'loading="lazy"' : ""} /></div>
                <div class="sf-screen sf-screen--${p.device || "desktop"}"><div class="sf-bar"><i></i><i></i><i></i></div><img src="${p.src}" alt="${p.alt}" ${i ? 'loading="lazy"' : ""} /></div>
                ${p.item ? `<div class="sf-tag"><span class="sf-hole"></span><img src="${p.item.src}" alt="${p.item.name}" loading="lazy" /><b>${p.item.name}</b><span>${p.item.price}</span></div>` : ""}
                <span class="sf-mark">${pad(i + 1)}</span>
              </figure>`).join("")}</div>
            <div class="solution-progress" aria-hidden="true"><i data-solution-progress></i></div>
            <div class="solution-caption">
              <div><h3 data-solution-title>${first.title}</h3><p data-solution-copy>${first.solution || ""}</p></div>
              <div><ul class="sf-details" data-solution-details>${det(first)}</ul><div class="chips sf-built" data-solution-built>${blt(first)}</div></div>
            </div>
            <div class="solution-thumbs">${products.map((p, i) => `<button type="button" class="solution-thumb ${i ? "" : "is-active"}" data-index="${i}" aria-label="${p.title}"><img src="${p.still || p.look || p.src}" alt="" loading="lazy" /></button>`).join("")}</div>
          </div>
        </div>
      </div>`;
  }

  function solutionStages() {
    const slugRoot = $("#stack-page");
    if (!slugRoot) return;
    const source = STACKS.find((s) => s.slug === slugRoot.dataset.slug)?.products || [];
    $$("[data-solution-stage]").forEach((stage) => {
      let index = 0, timer = null, raf = null, start = 0;
      const DUR = 4500;
      const $s = (k) => $(`[data-solution-${k}]`, stage);
      const frames = $(".solution-frames", stage);
      function setActive(n) {
        index = (n + source.length) % source.length;
        const item = source[index];
        $$(".solution-item", stage).forEach((el) => { const on = +el.dataset.index === index; el.classList.toggle("is-active", on); el.setAttribute("aria-pressed", String(on)); });
        $$(".solution-frame", stage).forEach((el) => el.classList.toggle("is-active", +el.dataset.frame === index));
        $$(".solution-thumb", stage).forEach((el) => el.classList.toggle("is-active", +el.dataset.index === index));
        $s("title").textContent = item.title;
        $s("copy").textContent = item.solution || "";
        $s("index").textContent = pad(index + 1);
        $s("device").textContent = item.device || "product";
        $s("details").innerHTML = (item.details || []).map((d) => `<li>${d}</li>`).join("");
        $s("built").innerHTML = (item.built || []).map((d) => `<span class="chip">${d}</span>`).join("");
        startProgress();
      }
      const tick = (now) => { const t = Math.min(1, (now - start) / DUR); $s("progress").style.transform = `scaleX(${t})`; if (t < 1) raf = requestAnimationFrame(tick); };
      function stop() { clearInterval(timer); cancelAnimationFrame(raf); }
      function startProgress() { stop(); if (reduced) return; start = performance.now(); raf = requestAnimationFrame(tick); timer = setInterval(() => setActive(index + 1), DUR); }
      stage.addEventListener("click", (e) => { const b = e.target.closest("[data-index]"); if (b) setActive(+b.dataset.index); });
      stage.addEventListener("mouseenter", stop);
      stage.addEventListener("mouseleave", startProgress);
      // 3D tilt of the frame
      if (motion && finePointer) {
        frames.addEventListener("pointermove", (e) => { const r = frames.getBoundingClientRect(); frames.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); frames.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3)); });
        frames.addEventListener("pointerleave", () => { frames.style.setProperty("--mx", 0); frames.style.setProperty("--my", 0); });
      }
      setActive(0);
    });
  }

  /* ================= contact page ================= */
  function contactForm() {
    const form = $("#contact-form");
    if (!form) return;
    const pills = $("#stack-pills");
    const preset = new URLSearchParams(location.search).get("stack");
    if (pills) {
      const opts = [...STACKS.map((s) => s.title), "Not sure yet"];
      pills.innerHTML = opts.map((o, i) => `<label><input type="radio" name="stack" value="${o}" ${(preset ? preset === o : i === opts.length - 1) ? "checked" : ""} /><span>${o}</span></label>`).join("");
    }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = new FormData(form);
      const get = (k) => String(d.get(k) || "");
      const brief = `Hi ${SITE.leader.name},\n\nProject: ${get("stack") || "General"}\n\n${get("message")}\n\n— ${get("name")}${get("company") ? `, ${get("company")}` : ""}`;
      const url = (SITE.freelancer && SITE.freelancer.url) || "https://www.freelancer.com/u/floatingfish29";
      const label = $(".btn-label", form), note = $("#form-note");
      const done = (copied) => {
        if (label) label.textContent = copied ? "Brief copied ✓ — opening Freelancer" : "Opening Freelancer…";
        if (note) note.textContent = copied ? "Your brief is on the clipboard. Paste it into a message on Christina's profile." : "Couldn't copy automatically — select your brief above, copy it, then paste it on Freelancer.";
        window.open(url, "_blank", "noopener");
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(brief).then(() => done(true), () => done(false));
      else {
        const ta = document.createElement("textarea"); ta.value = brief; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
        let ok = false; try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
        ta.remove(); done(ok);
      }
    });
  }

  /* ================= boot ================= */
  document.addEventListener("DOMContentLoaded", () => {
    renderHeader();
    renderFooter();
    clock();
    scrollProgress();
    smooth();
    // build page content first, then wire scroll animations in document order
    const heroIntro = heroSetup();
    engine();
    marquee();
    canvasStudio();
    stats();
    editSuite();
    showcase();
    stackRows();
    corridor();
    reel();
    places();
    method();
    lazyVideo($("#cta-video"), ED.ctaVideo);
    stackPage();
    solutionStages();
    contactPage();
    contactForm();
    reveals();
    magnetic();
    themes();
    clock();
    if (ST) {
      ST.sort();
      ST.refresh();
      window.addEventListener("load", () => ST.refresh());
    }
    preloader(() => heroIntro && heroIntro());
  });
})();
