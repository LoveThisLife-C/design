  /* ================= HOME: 3D lookbook — pages flip on scroll ================= */
  function showcase() {
    const sec = $("#showcase"), book = $("#lb-book");
    if (!sec || !book) return;
    const U = window.UNSPLASH;
    const pg = (src, n, t, sub) => `<div class="lb-photo"><img src="${src}" alt="" loading="lazy" /><div class="lb-photo-cap"><span>Plate ${n}</span><b>${t}</b><small>${sub}</small></div><span class="lb-folio">${n}</span></div>`;
    const F = (id) => U(id, 1200);
    const leaves = [
      [`<div class="lb-cover"><img src="${U("1434389677669-e08b4cac3105", 1400)}" alt="" /><div class="lb-cover-mast"><span>lovethislife design</span><b>The <em>Design Book</em></b><small>Vol. 27 — Art direction, edited like a collection.</small></div><span class="lb-cover-bar">Colour · Form · Light · Texture · Story</span></div>`,
        pg(F("1543163521-1bf539c55dd2"), "01", "The colour", "Print against cyan — one bold colour, one clean set.")],
      [pg(F("1551028719-00167b16eac5"), "02", "The contrast", "Black leather on white linen. Monochrome, all texture."), pg(F("1560343090-f0409e92791a"), "03", "The set", "Paper planes and soft peach — a still life with a grid.")],
      [pg(F("1515562141207-7a88fb7ce338"), "04", "The detail", "Pearls on velvet, lit low so every curve reads."), pg(F("1511499767150-a48a237f0083"), "05", "The reflection", "A single frame on marble, mirrored and quiet.")],
      [pg(F("1566150905458-1bf1fc113f0d"), "06", "The palette", "Blush, butter and mint — a palette worth a whole brand."), pg(F("1567401893414-76b7b1e5a7a5"), "07", "The collection", "The rail as a layout — rhythm, repetition, colour.")],
    ];
    const N = leaves.length;
    book.innerHTML = `
      <div class="lb-base"><div class="lb-end"><span class="label">Fin.</span><b>Your book,<br><em>next chapter.</em></b><p>Every page you just turned was designed in this studio. Let's design yours.</p><a class="btn" href="/contact/"><span>Start a project <span class="ico">→</span></span></a></div></div>
      ${leaves.map(([f, b], i) => `<div class="lb-leaf" data-i="${i}"><div class="lb-face lb-face--front">${f}<i class="lb-shade"></i></div><div class="lb-face lb-face--back">${b}<i class="lb-shade"></i></div></div>`).join("")}
      <div class="lb-spine"></div>`;
    // moodboard scraps floating around the book (real products)
    const scraps = [["1523275335684-37898b6baf30", "Minimal", "-8"], ["1505740420928-5e560c06d30e", "Colour pop", "6"], ["1434389677669-e08b4cac3105", "Texture", "-4"], ["1515562141207-7a88fb7ce338", "Detail", "9"]];
    $("#lb-scraps").innerHTML = scraps.map(([id, t, r], i) => `<figure class="lb-scrap lb-scrap--${i}" style="--r:${r}deg"><img src="${U(id, 500)}" alt="" loading="lazy" /><figcaption>${t}</figcaption></figure>`).join("");

    const caps = [
      ["Vol. 27", "Open the design book.", "A fashion edit, art-directed in the studio — turn the pages."],
      ["01 — Colour", "One bold colour.", "Colour is the first decision and the loudest one."],
      ["02 — Form", "Contrast & set.", "Black on white, objects on a grid — form before decoration."],
      ["03 — Light", "Detail & reflection.", "Light that makes texture and shine readable."],
      ["04 — Story", "Palette to collection.", "A palette becomes a system; a system becomes a collection."],
    ];
    $("#sc-caps").innerHTML = caps.map(([k, h, p], i) => `<div class="sc-cap" data-i="${i}"><span class="label">${k}</span><h3>${h}</h3><p>${p}</p></div>`).join("");
    $("#sc-steps").innerHTML = caps.slice(1).map(([k]) => `<div class="sc-step"><b style="font-weight:500">${k}</b><span><i></i></span></div>`).join("");

    const leafEls = $$(".lb-leaf", book), capEls = $$(".sc-cap", sec), stepEls = $$(".sc-step", sec);
    const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
    let lastCap = -1;
    const render = (p) => {
      const T = p * (N + 0.7) - 0.25; // flip k happens for T in [k, k+1]
      let opened = 0;
      leafEls.forEach((el, i) => {
        const u = ease(G ? G.utils.clamp(0, 1, (T - i) / 0.78) : Math.min(1, Math.max(0, (T - i) / 0.78)));
        const rot = -180 * u;
        const lift = Math.sin(u * Math.PI);
        const z = u > 0.5 ? i + 1 : N - i + 1;
        el.style.transform = `translateZ(${z * 0.6 + lift * 40}px) rotateY(${rot}deg)`;
        el.style.setProperty("--sh", lift.toFixed(3));
        el.style.setProperty("--curl", (lift * (u < 0.5 ? 1 : -1)).toFixed(3));
        if (i === 0) opened = u;
      });
      // closed book sits centred; opening slides it so the spread is centred
      book.style.setProperty("--open", opened.toFixed(3));
      const c = G ? G.utils.clamp(0, N, Math.round(T + 0.1)) : 0;
      if (c !== lastCap) { lastCap = c; capEls.forEach((e, i) => e.classList.toggle("is-on", i === c)); }
      stepEls.forEach((el, r) => { const f = Math.min(1, Math.max(0, T - r)); $("i", el).style.transform = `scaleX(${f})`; el.classList.toggle("is-on", f > 0 && f < 1.0001 && Math.round(T + 0.1) === r + 1); });
      sec.style.setProperty("--p", p.toFixed(4));
    };

    if (!motion) {
      // static: show the first spread open
      render(1.25 / (N + 0.7));
      sec.classList.add("is-static");
      return;
    }
    render(0);
    if (finePointer) {
      const tilt = $(".lb-tilt", sec);
      const rx = G.quickTo(tilt, "rotationX", { duration: 1.2, ease: "power3" });
      const ry = G.quickTo(tilt, "rotationY", { duration: 1.2, ease: "power3" });
      window.addEventListener("pointermove", (e) => { ry((e.clientX / innerWidth - 0.5) * 10); rx(-(e.clientY / innerHeight - 0.5) * 6); }, { passive: true });
    }
    ST.create({ trigger: $(".sc-pin", sec), start: "top top", end: "+=420%", pin: true, scrub: 1, anticipatePin: 1, onUpdate: (s) => render(s.progress) });
  }

  /* ================= HOME: the rotunda — an arched gallery that turns with scroll ================= */
  function corridor() {
    const sec = $("#work"), ring = $("#rt-ring");
    if (!sec || !ring) return;
    const items = STACKS.flatMap((s) => (s.products || []).slice(0, 3).map((p) => ({ ...p, stack: s })));
    const N = items.length;

    $("#wk-list").innerHTML = items.map((p, i) => `
      <article class="wk-item"><figure><img src="${p.still || p.look || p.src}" alt="" loading="lazy" /><img class="wk-item-ui" src="${p.src}" alt="${p.alt}" loading="lazy" /></figure>
      <div><span class="label">${pad(i + 1)} — ${p.stack.short} · ${p.device}</span><h3>${accent(p.title)}</h3><p>${p.solution}</p><a class="link-u" href="/${p.stack.slug}/">View stack →</a></div></article>`).join("");

    $("#wk-plaques").innerHTML = items.map((p, i) => `
      <div class="wk-plaque" data-i="${i}">
        <span class="label">${pad(i + 1)} — ${p.stack.short} · ${(p.built || []).join(" · ") || p.device}</span>
        <h3>${accent(p.title)}</h3>
        <p>${p.solution}</p>
        <a class="link-u" href="/${p.stack.slug}/">View stack →</a>
      </div>`).join("");

    const use3d = motion && !isMobile();
    sec.classList.toggle("is-3d", use3d);
    if (!use3d) return;

    const STEP = 360 / N;
    ring.innerHTML = items.map((p, i) => `
      <a class="rt-panel" href="/${p.stack.slug}/" style="--a:${i * STEP}deg" data-i="${i}" aria-label="${p.title}">
        <div class="rt-front">
          <div class="rt-arch"><img src="${p.still || p.look || p.src}" alt="" loading="lazy" /></div>
          <div class="rt-ui"><img src="${p.src}" alt="" loading="lazy" /></div>
          <span class="rt-no">${pad(i + 1)}</span>
        </div>
        <div class="rt-back"><b>${p.stack.short}</b><span>${pad(i + 1)}</span></div>
      </a>`).join("");

    const panels = $$(".rt-panel", ring), plaques = $$(".wk-plaque", sec);
    const countEl = $("#wk-count"), prog = $("#wk-progress"), intro = $("#wk-intro"), word = $(".rt-word", sec);
    const layout = () => {
      const w = Math.min(innerWidth * 0.19, innerHeight * 0.37, 340);
      const R = (w * N) / (2 * Math.PI) * 1.32;
      ring.style.setProperty("--w", `${w}px`);
      ring.style.setProperty("--R", `${R}px`);
    };
    layout();
    const hold = (f) => { const u = G.utils.clamp(0, 1, (f - 0.2) / 0.6); return u * u * (3 - 2 * u); };
    let last = -2;
    const render = (p) => {
      const s = -0.6 + p * (N - 1 + 1.1);
      let g;
      if (s < 0 || s > N - 1) g = s; else { const k = Math.floor(s); g = k + hold(s - k); }
      const rot = -g * STEP;
      ring.style.transform = `translateZ(calc(var(--R) * -1.12)) rotateX(-9deg) rotateY(${rot}deg)`;
      panels.forEach((el, i) => {
        let d = Math.abs(((i - g) % N + N + N / 2) % N - N / 2);
        el.style.setProperty("--near", Math.max(0, 1 - d / 1.6).toFixed(3));
      });
      const a = Math.round(G.utils.clamp(0, N - 1, g));
      const active = Math.abs(g - a) < 0.3 && s > -0.3 ? a : -1;
      if (active !== last) {
        last = active;
        plaques.forEach((pl, i) => pl.classList.toggle("is-active", i === active));
        panels.forEach((pl, i) => pl.classList.toggle("is-active", i === active));
        countEl.innerHTML = `<b>${pad(active >= 0 ? active + 1 : 0)}</b> / ${pad(N)}`;
      }
      intro.style.opacity = G.utils.clamp(0, 1, (-s - 0.1) / 0.4);
      word.style.transform = `translateX(${-p * 40}%)`;
      prog.style.transform = `scaleX(${p})`;
    };
    render(0);
    if (finePointer) {
      const tilt = $(".rt-tilt", sec);
      const ry = G.quickTo(tilt, "rotationY", { duration: 1.4, ease: "power3" });
      const rx = G.quickTo(tilt, "rotationX", { duration: 1.4, ease: "power3" });
      window.addEventListener("pointermove", (e) => { ry((e.clientX / innerWidth - 0.5) * 8); rx(-(e.clientY / innerHeight - 0.5) * 6); }, { passive: true });
    }
    ST.create({
      trigger: $("#wk-pin"), start: "top top", end: () => `+=${innerHeight * (N * 0.55 + 1)}`,
      pin: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: (self) => render(self.progress),
      onRefresh: (self) => { layout(); render(self.progress); },
    });
  }
