/* Homepage behaviour. No dependencies. */
(function () {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Engine modules. Status mirrors nova/modules.py (the API serves the same list). */
  const MODULES = [
    ["BRAIN", "فهم الوصف", "مرمّز بايتات UTF-8 ومشفّر نصوص Transformer صغير. يعمل بالعربية دون قاموس.", "experimental", "nova/foundation/text.py", "big"],
    ["VISION", "ترميز الإطارات", "مشفّر تلقائي ثلاثي الأبعاد يضغط الفيديو إلى كمون ويفكّه.", "experimental", "nova/foundation/vae.py", "b-narrow"],
    ["MOTION", "الحركة والزمن", "انتباه زمني داخل كل كتلة يربط الرقعة نفسها عبر الإطارات.", "experimental", "nova/foundation/blocks.py", "b-narrow"],
    ["CINEMA", "لغة السينما", "نوع اللقطة وحركة الكاميرا كمتجهات شرطية تُدمج مع الزمن.", "experimental", "nova/foundation/conditioning.py", "b-narrow"],
    ["IDENTITY", "ثبات الشخصيات", "مكان محجوز لمعرّف الشخصية فقط. لا توجد طريقة ثبات بعد.", "planned", "مخطط", "b-narrow"],
    ["AUDIO", "الصوت", "الصوت والمزامنة. لا يوجد كود بعد.", "planned", "مخطط", "b-narrow"],
    ["UPSCALE", "رفع الدقة", "تحسين الدقة ومعدل الإطارات. لا يوجد كود بعد.", "planned", "مخطط", "b-narrow"],
    ["RENDERER", "الإخراج", "تجميع الإطارات إلى MP4 عبر FFmpeg. يعمل على أي إطارات.", "implemented", "nova/data/ffmpeg_utils.py", "b-narrow"],
  ];
  const ST = { implemented: ["ok", "مُنفَّذ"], experimental: ["yellow", "تجريبي"], planned: ["dim", "مخطط"] };
  const bento = document.getElementById("bento");
  MODULES.forEach((m, i) => {
    const [cls, label] = ST[m[3]];
    const el = document.createElement("article");
    el.className = `glass hover bcard rv ${m[5] === "big" ? "big" : "b-narrow"}`;
    el.dataset.status = m[3];
    el.style.setProperty("--d", (i % 3) * 0.08 + "s");
    el.innerHTML = `<div class="top"><span class="idx mono">0${i + 1}</span><span class="chip ${cls}"><i></i>${label}</span></div>
      <h3>NOVA <em>${m[0]}</em></h3><p><b>${m[1]}.</b> ${m[2]}</p><span class="path mono">${m[4]}</span>`;
    bento.appendChild(el);
  });

  /* Illustrative cards (CSS art only) */
  const WORKS = [
    ["مطاردة نيون", "مدينة ممطرة، سيارات تعبر تحت لافتات زرقاء", "radial-gradient(60% 55% at 70% 85%,#0a7bffcc 0%,transparent 70%),radial-gradient(40% 40% at 20% 20%,#14c2ff55,transparent 70%),linear-gradient(200deg,#062a52 0%,#04050a 75%)", ""],
    ["صحراء عند الفجر", "كثبان تتوهج بأول ضوء", "radial-gradient(70% 60% at 50% 100%,#ffe600 0%,rgba(255,140,0,.55) 32%,transparent 72%),linear-gradient(180deg,#04050a,#0a1230 70%)", ""],
    ["محطة فضاء", "ممر معدني بإضاءة باردة", "conic-gradient(from 210deg at 30% 60%,#04050a,#0b4a88,#14c2ff66,#04050a)", ""],
    ["بحر ليلي", "أمواج سوداء وانعكاس قمر أصفر", "radial-gradient(14% 26% at 50% 34%,#fff7b0 0%,#ffe600aa 45%,transparent 100%),repeating-linear-gradient(0deg,#050a1c 0 14px,#0a1633 14px 28px)", "wide"],
    ["بورتريه سينمائي", "ضوء جانبي أزرق على وجه في الظل", "radial-gradient(45% 60% at 28% 40%,#14c2ff88,transparent 70%),linear-gradient(120deg,#04050a 40%,#141c30)", ""],
  ];
  const works = document.getElementById("works");
  WORKS.forEach((w, i) => {
    const el = document.createElement("article");
    el.className = `glass hover work rv ${w[3]}`;
    el.style.setProperty("--d", i * 0.07 + "s");
    el.innerHTML = `<div class="art" style="background:${w[2]}"></div><span class="chip tag dim">رسم توضيحي</span>
      <div class="meta"><h4>${w[0]}</h4><span class="prompt">مثال لوصف نصي: «${w[1]}»</span></div>`;
    works.appendChild(el);
  });

  /* Reveal on scroll */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.08 });
  const observe = () => document.querySelectorAll(".rv:not(.in)").forEach((n) => io.observe(n));
  observe();
  if (reduce || !("IntersectionObserver" in window)) document.querySelectorAll(".rv").forEach((n) => n.classList.add("in"));

  /* Cursor-follow glow on glass cards */
  document.addEventListener("pointermove", (e) => {
    const c = e.target.closest && e.target.closest(".hover");
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", e.clientX - r.left + "px");
    c.style.setProperty("--my", e.clientY - r.top + "px");
  });

  /* Showcase: a stylised diffusion denoising loop drawn procedurally.
     It illustrates the idea. It is not output from any model. */
  const cv = document.getElementById("latent");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  const img = ctx.createImageData(W, H), d = img.data;
  const hash = (n) => { n = Math.sin(n * 127.1) * 43758.5453; return n - Math.floor(n); };
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function scene(x, y, t) {            // x,y in 0..1 -> r,g,b 0..1
    const hy = 0.66;
    let r = 0.012, g = 0.02, b = 0.06;
    const sky = smooth(0, hy, y);
    b += sky * 0.30; g += sky * 0.10; r += sky * 0.02;
    const dx = (x - 0.5) * 1.7, dy = y - 0.40 + 0.04 * Math.sin(t * 0.6);
    const dist = Math.sqrt(dx * dx + dy * dy);
    const glow = Math.exp(-dist * 5.2);
    r += glow * 0.25; g += glow * 0.75; b += glow * 1.0;
    const core = smooth(0.1, 0.0, dist);
    r += core * 1.0; g += core * 0.95; b += core * 0.35;
    if (y > hy) {                        // water/floor with reflection
      const k = (y - hy) / (1 - hy);
      const refl = Math.exp(-Math.abs(dx) * 7) * (0.55 - k * 0.45) * (0.8 + 0.2 * Math.sin(y * 90 + t * 3));
      r = 0.01 + refl * 0.9; g = 0.015 + refl * 0.7; b = 0.04 + refl * 0.6 + 0.08 * (1 - k);
    }
    const col = Math.floor(x * 46), h = 0.04 + hash(col) * 0.17 * (0.45 + 1.1 * Math.abs(x - 0.5));     // skyline
    if (y < hy && y > hy - h) {
      const lit = hash(col * 7 + Math.floor(y * 90)) > 0.86 && ((x * 46) % 1) > 0.25 && ((x * 46) % 1) < 0.7;
      r = 0.01; g = 0.014; b = 0.03;
      if (lit) { r = 1; g = 0.88; b = 0.1; }
    }
    return [r, g, b];
  }

  const LOOP = 11, T_NOISE = 1.5, T_CLEAN = 7.5;
  const tcEl = document.getElementById("tc"), pctEl = document.getElementById("pct"), scrub = document.getElementById("scrub");
  function draw(time) {
    const t = time % LOOP;
    // noise level: full noise -> clean -> hold -> quick re-noise
    let n = t < T_NOISE ? 1 : t < T_CLEAN ? 1 - smooth(T_NOISE, T_CLEAN, t) : t < 10 ? 0 : smooth(10, LOOP, t);
    n = Math.max(0, n);
    const grid = Math.max(1, Math.round(1 + n * 5));       // coarse blocks while noisy
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const bx = Math.floor(x / grid), by = Math.floor(y / grid);
        const [r, g, b] = scene(x / W, y / H, time);
        const nz = hash(bx * 13.7 + by * 71.3 + Math.floor(time * 24) * 5.1);
        const nz2 = hash(bx * 3.1 + by * 9.7 + Math.floor(time * 24) * 2.3);
        const nz3 = hash(bx * 5.9 + by * 1.3 + Math.floor(time * 24) * 8.9);
        const m = Math.pow(n, 1.4);
        const i = (y * W + x) * 4;
        d[i] = Math.min(255, (r * (1 - m) + (nz * 0.55) * m) * 255);
        d[i + 1] = Math.min(255, (g * (1 - m) + (nz2 * 0.6) * m) * 255);
        d[i + 2] = Math.min(255, (b * (1 - m) + (nz3 * 0.8) * m) * 255);
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const f = Math.floor(t * 24);
    tcEl.textContent = `00:00:${String(Math.floor(t)).padStart(2, "0")}:${String(f % 24).padStart(2, "0")}`;
    pctEl.textContent = Math.round((1 - n) * 100) + "%";
    scrub.style.width = (t / LOOP) * 100 + "%";
  }
  if (reduce) { draw(T_CLEAN + 0.2); return; }
  let last = 0;
  const loop = (ms) => {
    if (ms - last > 66) { draw(ms / 1000); last = ms; }  // ~15 fps is enough for this effect
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
