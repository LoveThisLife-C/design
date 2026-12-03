  /* ================= HERO: glass design stack (motion · type · colour · grid) ================= */
  function engine() {
    const el = $("#eng");
    if (!el) return;
    const swatches = ["#0f0f10", "#d0112b", "#e9b44c", "#7cc6a4", "#29b2fe", "#f4f1ea"];
    const clips = [[[0, 30, "#a06cd5"], [44, 26, "#a06cd5"]], [[0, 22, "#2f6fde"], [22, 34, "#2f6fde"], [56, 24, "#2f6fde"], [80, 20, "#2f6fde"]], [[0, 100, "#1f9d6b"]]];
    const layers = [
      ["04", "Motion", "00:00:12:08", `<div class="l-mo"><div class="l-mo-view"><img src="/images/work-g3.jpg" alt="" /><em>Spring '27</em></div><div class="l-mo-tracks">${clips.map((row) => `<p>${row.map(([l, w, c]) => `<i style="left:${l}%;width:calc(${w}% - 3px);background:${c}"></i>`).join("")}</p>`).join("")}<u></u></div></div>`],
      ["03", "Type", "Inter Tight", `<div class="l-type"><b>Aa</b><div><span style="font-size:22px;font-weight:800">Display</span><span style="font-size:15px;font-weight:700">Heading</span><span style="font-size:11px">Body — the quick brown fox</span></div></div>`],
      ["02", "Colour", "#d0112b", `<div class="l-col">${swatches.map((c, i) => `<i style="background:${c};--d:${i * 0.3}s"></i>`).join("")}</div>`],
      ["01", "Grid", "12 col", `<div class="l-grid">${Array.from({ length: 12 }, () => "<i></i>").join("")}<img src="/images/work-b1.jpg" alt="" /></div>`],
    ];
    const pillars = [[22, 30], [70, 24], [48, 62], [80, 74], [28, 80], [60, 44]];
    el.innerHTML = `
      <div class="eng-tilt"><div class="eng-scene" id="eng-scene">
        ${layers.map(([n, name, metric, body], i) => `<div class="eng-layer" style="--i:${3 - i}" data-name="${name}"><div class="eng-plate"><span class="eng-tag"><b>${n}</b> ${name}</span>${body}</div></div>`).join("")}
        ${pillars.map(([x, y], i) => `<div class="eng-pillar" style="left:${x}%;top:${y}%;--d:${i * 0.55}s"><i></i></div>`).join("")}
      </div></div>
      <ul class="eng-legend">${layers.map(([n, name, metric]) => `<li><span>${n} — ${name}</span><b data-metric>${metric}</b></li>`).join("")}</ul>
      <div class="eng-term"><div class="eng-term-top"><i></i><i></i><i></i><span>ltl — export</span></div><pre id="eng-code"></pre></div>`;

    const code = $("#eng-code");
    const lines = [
      ["$ ltl export --brand kiln", "cmd"],
      ["✓ logo        24 lockups · svg/png", "ok"],
      ["✓ book        cover + interior · PDF/X", "ok"],
      ["✓ epub        validated · 0 errors", "ok"],
      ["✓ reel        4K · 24 fps · graded", "ok"],
      ["→ delivered  kiln.studio/brand", "live"],
    ];
    if (reduced) code.innerHTML = lines.map(([t, k]) => `<span class="${k}">${t}</span>`).join("\n");
    else {
      let li = 0, ci = 0, out = "";
      const step = () => {
        if (li >= lines.length) { setTimeout(() => { li = 0; ci = 0; out = ""; step(); }, 2600); return; }
        const [t, k] = lines[li];
        ci++;
        code.innerHTML = out + `<span class="${k}">${t.slice(0, ci)}</span><u></u>`;
        if (ci >= t.length) { out += `<span class="${k}">${t}</span>\n`; li++; ci = 0; setTimeout(step, li === 1 ? 500 : 260); }
        else setTimeout(step, li === 0 ? 55 : 14);
      };
      setTimeout(step, 2200);
    }

    // live-ish metrics: running timecode, cycling typefaces and swatches
    const metrics = $$("[data-metric]", el);
    const faces = ["Inter Tight", "Playfair", "Bebas Neue", "Space Grotesk"];
    let f = 12 * 24 + 8, k = 0;
    if (!reduced) setInterval(() => {
      f += 6; k++;
      const s = Math.floor(f / 24), fr = f % 24;
      metrics[0].textContent = `00:00:${pad(s % 60)}:${pad(fr)}`;
      if (k % 4 === 0) metrics[1].textContent = faces[(k / 4) % faces.length];
      if (k % 3 === 0) metrics[2].textContent = swatches[1 + ((k / 3) % 5)];
    }, 250);

    const scene = $("#eng-scene"), tilt = $(".eng-tilt", el);
    $$(".eng-layer", el).forEach((l, i) => {
      l.addEventListener("pointerenter", () => { l.classList.add("is-hot"); $$(".eng-legend li", el)[i].classList.add("is-hot"); });
      l.addEventListener("pointerleave", () => { l.classList.remove("is-hot"); $$(".eng-legend li", el)[i].classList.remove("is-hot"); });
    });
    if (!motion) return;
    if (finePointer) {
      const rx = G.quickTo(tilt, "rotationX", { duration: 1.4, ease: "power3" });
      const ry = G.quickTo(tilt, "rotationY", { duration: 1.4, ease: "power3" });
      window.addEventListener("pointermove", (e) => { ry((e.clientX / innerWidth - 0.5) * 16); rx(-(e.clientY / innerHeight - 0.5) * 10); }, { passive: true });
    }
    const hero = el.closest(".hero");
    G.to(scene, { "--gap": 1.9, "--turn": "-80deg", ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 1 } });
    G.to(el, { yPercent: -18, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
  }
