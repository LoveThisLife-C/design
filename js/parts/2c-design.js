  /* ================= HOME: live design canvas (a cursor draws each artboard into place) ================= */
  function canvasStudio() {
    const el = $("#studio-canvas");
    if (!el) return;
    const scenes = [
      { file: "Kiln — Identity.fig", art: "g1", layers: ["Mark", "Wordmark", "Clear space", "Palette"], fill: "#D0112B", tool: "Frame" },
      { file: "Salt Garden — Cover.indd", art: "b1", layers: ["Title", "Arch", "Author", "Spine"], fill: "#1D2B25", tool: "Type" },
      { file: "Halo — System.fig", art: "p3", layers: ["Tokens", "Type scale", "Buttons", "Cards"], fill: "#0F0F10", tool: "Component" },
      { file: "Spring reel — Titles.aep", art: "v3", layers: ["KF 1", "KF 2", "Title", "Grade"], fill: "#E9B44C", tool: "Keyframe" },
    ];
    el.innerHTML = `
      <div class="dz-top"><span class="dz-dots"><i></i><i></i><i></i></span><b class="dz-file">${scenes[0].file}</b><span class="dz-tools">${["Move", "Frame", "Pen", "Type", "Component", "Keyframe"].map((t) => `<i data-tool="${t}">${t}</i>`).join("")}</span><span class="dz-live"><i class="pulse"></i>Live</span></div>
      <div class="dz-body">
        <aside class="dz-layers"><span class="dz-h">Layers</span><ol></ol></aside>
        <div class="dz-stage">
          <div class="dz-board"><span class="dz-board-name">Artboard — 1600 × 1000</span>${scenes.map((s, i) => `<img src="/images/work-${s.art}.jpg" alt="" data-s="${i}" loading="lazy" />`).join("")}<i class="dz-sel"><b></b><b></b><b></b><b></b><em></em></i></div>
          <div class="dz-cursor"><svg viewBox="0 0 20 20"><path d="M2 2 L16 9 L9 11 L6 18 Z"/></svg><span>Christina</span></div>
        </div>
        <aside class="dz-props"><span class="dz-h">Design</span>
          <div class="dz-grid"><label>X<b data-p="x">0</b></label><label>Y<b data-p="y">0</b></label><label>W<b data-p="w">0</b></label><label>H<b data-p="h">0</b></label></div>
          <span class="dz-h">Fill</span><div class="dz-fill"><i></i><b>${scenes[0].fill}</b></div>
          <span class="dz-h">Export</span><div class="dz-exp"><span>PNG · 2×</span><span>SVG</span><span>PDF/X</span></div>
        </aside>
      </div>`;
    const imgs = $$(".dz-board img", el), sel = $(".dz-sel", el), cur = $(".dz-cursor", el), board = $(".dz-board", el);
    const list = $(".dz-layers ol", el), file = $(".dz-file", el), fillI = $(".dz-fill i", el), fillB = $(".dz-fill b", el);
    const P = Object.fromEntries($$("[data-p]", el).map((b) => [b.dataset.p, b]));
    const tools = $$("[data-tool]", el);
    const show = (i, p = 1) => {
      const s = scenes[i];
      file.textContent = s.file;
      list.innerHTML = s.layers.map((l, k) => `<li style="--k:${k}"><i></i>${l}</li>`).join("");
      fillI.style.background = s.fill; fillB.textContent = s.fill;
      tools.forEach((t) => t.classList.toggle("on", t.dataset.tool === s.tool));
      imgs.forEach((im, k) => { im.classList.toggle("on", k === i); im.style.clipPath = k === i ? `inset(0 ${100 - p * 100}% ${100 - p * 100}% 0)` : ""; });
    };
    if (!motion) { show(0); sel.style.cssText = "left:0;top:0;width:100%;height:100%"; return; }
    let i = 0;
    const o = { p: 0 };
    const run = () => {
      const s = scenes[i], tl = G.timeline({ onComplete: () => { i = (i + 1) % scenes.length; run(); } });
      show(i, 0);
      const bw = board.offsetWidth, bh = board.offsetHeight, bx = board.offsetLeft, by = board.offsetTop;
      const lis = $$("li", list);
      G.set(lis, { autoAlpha: 0, x: -10 });
      G.set(sel, { left: 0, top: 0, width: 0, height: 0, autoAlpha: 1 });
      tl.to(cur, { x: bx - 6, y: by - 4, duration: 0.7, ease: "power3.inOut" })
        .to(o, { p: 1, duration: 1.5, ease: "power2.inOut", onUpdate: () => {
          const w = o.p * bw, h = o.p * bh;
          G.set(cur, { x: bx + w - 6, y: by + h - 4 });
          G.set(sel, { width: w, height: h });
          imgs[i].style.clipPath = `inset(0 ${100 - o.p * 100}% ${100 - o.p * 100}% 0)`;
          P.w.textContent = Math.round(o.p * 1600); P.h.textContent = Math.round(o.p * 1000);
        } }, "+=0.1")
        .add(() => { P.x.textContent = 0; P.y.textContent = 0; })
        .to(lis, { autoAlpha: 1, x: 0, duration: 0.4, stagger: 0.12, ease: "power3.out" }, "-=1.2");
      lis.forEach((li, k) => tl.add(() => { lis.forEach((x) => x.classList.toggle("on", x === li)); }, `-=${k ? 0 : 0.2}`).to({}, { duration: 0.35 }));
      tl.to(cur, { x: bx + bw * 0.55, y: by + bh * 0.45, duration: 0.8, ease: "power2.inOut" })
        .to(sel, { autoAlpha: 0, duration: 0.3 }, "+=0.6")
        .to({}, { duration: 0.8 })
        .add(() => (o.p = 0));
    };
    G.set($$("li", list), { autoAlpha: 0, x: -10 });
    ST.create({ trigger: el, start: "top 80%", once: true, onEnter: run });
  }

  /* ================= HOME: the edit suite — scroll scrubs a video timeline ================= */
  function editSuite() {
    const sec = $("#edit"), pin = $("#ed-pin");
    if (!sec || !pin) return;
    const U = window.UNSPLASH;
    const v1 = [
      ["Open — light", U("1478720568477-152d9b164e26", 1400), 9],
      ["Kiln — identity", "/images/work-g1.jpg", 13],
      ["Salt Garden — covers", "/images/work-b1.jpg", 12],
      ["Halo — system", "/images/work-p3.jpg", 12],
      ["Kiln — packaging", "/images/work-g2.jpg", 11],
      ["Vault — game UI", "/images/work-p4.jpg", 12],
      ["Little Fox — spread", "/images/work-b5.jpg", 12],
      ["End card", "/images/work-v3.jpg", 19],
    ];
    const v2 = [[0, 11, "Title — Spring '27"], [24, 12, "Lower third — Kiln"], [56, 14, "Caption — “Made slowly.”"], [86, 14, "End title"]];
    const grades = ["Neutral", "Kiln warm", "Salt cool", "Halo clean", "Kiln warm", "Neon night", "Storybook", "Signature"];
    let acc = 0;
    const clips = v1.map(([n, src, w]) => { const c = { n, src, l: acc, w }; acc += w; return c; });
    $("#ed-mon").innerHTML = clips.map((c, i) => `<img src="${c.src}" alt="" data-i="${i}" ${i ? 'loading="lazy"' : ""} />`).join("") +
      `<div class="ed-title" id="ed-title"></div><span class="ed-tc" id="ed-tc">00:00:00:00</span><span class="ed-rec"><i></i>Program</span><i class="ed-safe"></i>`;
    const ruler = Array.from({ length: 21 }, (_, i) => `<span style="left:${i * 5}%">${i % 2 || i === 20 ? "" : `00:${pad(i * 3)}`}</span>`).join("");
    const wave = (seed) => `<svg viewBox="0 0 400 40" preserveAspectRatio="none"><path d="${Array.from({ length: 200 }, (_, k) => { const a = 4 + ((k * 37 + seed) % 17) * (0.6 + 0.4 * Math.sin(k / 9)); return `M${k * 2} ${20 - a} V${20 + a}`; }).join(" ")}"/></svg>`;
    $("#ed-tl").innerHTML = `
      <div class="ed-ruler">${ruler}</div>
      <div class="ed-track"><b>V2</b><div>${v2.map(([l, w, n]) => `<i class="ed-clip ed-clip--t" style="left:${l}%;width:${w}%"><span>${n}</span></i>`).join("")}</div></div>
      <div class="ed-track ed-track--v"><b>V1</b><div>${clips.map((c, i) => `<i class="ed-clip ed-clip--v" data-i="${i}" style="left:${c.l}%;width:${c.w}%"><img src="${c.src}" alt="" loading="lazy" /><span>${c.n}</span></i>`).join("")}</div></div>
      <div class="ed-track"><b>A1</b><div><i class="ed-clip ed-clip--a" style="left:0;width:100%">${wave(3)}<span>VO — narration.wav</span></i></div></div>
      <div class="ed-track"><b>A2</b><div><i class="ed-clip ed-clip--m" style="left:0;width:100%">${wave(11)}<span>Music — spring_bed.wav</span></i></div></div>
      <i class="ed-ph" id="ed-ph"><u></u></i>`;
    const mon = $$("#ed-mon img"), vclips = $$(".ed-clip--v", sec), tclips = $$(".ed-clip--t", sec);
    const head = $("#ed-ph"), tc = $("#ed-tc"), title = $("#ed-title"), now = $("#ed-now"), bar = $("#ed-bar");
    const insp = { clip: $("[data-ed=clip]", sec), grade: $("[data-ed=grade]", sec), fx: $("[data-ed=fx]", sec) };
    const FPS = 24, TOTAL = 60 * FPS; // a 60-second cut
    let last = -1, lastT = -1;
    const render = (p) => {
      const x = p * 100;
      head.style.left = `calc(var(--pad) + 40px + (100% - 2 * var(--pad) - 40px) * ${p})`;
      bar.style.transform = `scaleX(${p})`;
      const f = Math.round(p * TOTAL), s = Math.floor(f / FPS);
      tc.textContent = `00:00:${pad(s)}:${pad(f % FPS)}`;
      const i = Math.max(0, clips.findIndex((c) => x >= c.l && x < c.l + c.w + 1e-6)), c = clips[i];
      const local = (x - c.l) / c.w;
      if (i !== last) {
        last = i;
        mon.forEach((m, k) => m.classList.toggle("on", k === i));
        vclips.forEach((v, k) => v.classList.toggle("on", k === i));
        insp.clip.textContent = c.n; insp.grade.textContent = grades[i];
        insp.fx.textContent = ["Push in", "Cross dissolve", "Slide", "Scale", "Push in", "Glitch cut", "Page turn", "Fade to black"][i];
        now.innerHTML = `<span class="label">Clip ${pad(i + 1)} / ${pad(clips.length)}</span><b>${c.n}</b>`;
      }
      // slow push-in on the active clip + a grade that drifts with the cut
      const m = mon[i];
      if (m) { m.style.transform = `scale(${1 + local * 0.05})`; m.style.filter = `saturate(${0.85 + 0.35 * Math.sin(p * Math.PI)}) contrast(${1 + 0.08 * local})`; }
      const t = tclips.findIndex((_, k) => x >= v2[k][0] && x < v2[k][0] + v2[k][1]);
      if (t !== lastT) {
        lastT = t;
        tclips.forEach((v, k) => v.classList.toggle("on", k === t));
        title.className = `ed-title ${t >= 0 ? `is-on ed-title--${t}` : ""}`;
        title.innerHTML = t >= 0 ? `<span>${["Spring <em>'27</em>", "<small>Identity</small>Kiln ceramics", "“Made slowly.”", "lovethislife<em>.design</em>"][t]}</span>` : "";
      }
    };
    render(0);
    if (!motion) return;
    ST.create({ trigger: pin, start: "top top", end: () => `+=${innerHeight * 3.2}`, pin: true, scrub: 0.6, anticipatePin: 1, onUpdate: (s) => render(s.progress) });
  }
