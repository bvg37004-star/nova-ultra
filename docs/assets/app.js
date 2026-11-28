/* NOVA ULTRA inner pages. One small module per page, keyed by <body data-page>. No fake data: offline = visible empty state. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const qs = new URLSearchParams(location.search);
  const ORIGIN = location.protocol.startsWith("http") ? location.origin : "http://localhost:8000";
  const normApi = (u) => { u = String(u || "").trim().replace(/\/+$/, ""); if (!u) return ""; if (!/^https?:\/\//.test(u)) u = "https://" + u; return /\/api\/v1$/.test(u) ? u : u + "/api/v1"; };
  const API = () => normApi(qs.get("api")) || normApi(ls.get("nova.api", null)) || ORIGIN + "/api/v1";
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const api = async (p, o) => { const r = await fetch(API() + p, o && { headers: { "content-type": "application/json" }, ...o }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || r.status); return r.json(); };
  if (qs.get("api")) ls.set("nova.api", normApi(qs.get("api")));
  const root = () => API().replace(/\/api\/v1$/, "");
  const fmtB = (n) => n == null ? "—" : n > 2 ** 30 ? (n / 2 ** 30).toFixed(1) + " GB" : n > 2 ** 20 ? (n / 2 ** 20).toFixed(1) + " MB" : (n / 1024).toFixed(0) + " KB";
  const empty = (t, s) => `<div class="empty-box"><b>${t}</b><span>${s || ""}</span></div>`;
  const page = document.body.dataset.page;
  const ST = { implemented: ["ok", "مُنفَّذ"], experimental: ["yellow", "تجريبي"], planned: ["dim", "مخطط"] };
  const ROLE = { brain: "فهم الوصف: مرمّز ومشفّر نصوص", vision: "ترميز الإطارات والكمون", motion: "الاتساق الزمني بين الإطارات", cinema: "اللقطة وحركة الكاميرا", identity: "ثبات الشخصيات", audio: "الصوت والمزامنة", upscale: "رفع الدقة ومعدل الإطارات", renderer: "تجميع الإطارات إلى MP4" };
  const modRow = (m) => { const [c, l] = ST[m.status]; return `<div class="mod"><div class="d"><b>${esc(m.name)}</b><small>${esc(ROLE[m.key] || m.role)}</small></div><span class="chip ${c}"><i></i>${l}</span></div>`; };

  $("#menuBtn") && ($("#menuBtn").onclick = () => $("#side").classList.toggle("open"));
  let health = null;
  async function loadHealth() {
    const chip = $("#apiChip"); if (chip && !chip.dataset.bound) { chip.dataset.bound = 1; chip.style.cursor = "pointer"; chip.onclick = () => { const u = prompt("الصق عنوان السيرفر (https://xxxx.trycloudflare.com)", ""); if (u) { ls.set("nova.api", normApi(u)); location.reload(); } }; }
    try { health = await api("/engine/health"); if (chip) { chip.className = "chip ok"; chip.lastElementChild.textContent = "الواجهة متصلة"; } }
    catch (e) { health = null; if (chip) { chip.className = "chip"; chip.lastElementChild.textContent = "الواجهة البرمجية غير متصلة"; } }
    return health;
  }

  const SHOTS = [["wide", "واسعة"], ["medium", "متوسطة"], ["close_up", "قريبة"], ["extreme_close_up", "قريبة جدًا"], ["aerial", "جوية"], ["over_shoulder", "فوق الكتف"]];
  const MOVES = [["static", "ثابتة"], ["pan_left", "بانوراما يسار"], ["pan_right", "بانوراما يمين"], ["tilt_up", "إمالة أعلى"], ["tilt_down", "إمالة أسفل"], ["dolly_in", "اقتراب"], ["dolly_out", "ابتعاد"], ["orbit", "دوران"]];
  const opts = (arr, v) => arr.map(([k, t]) => `<option value="${k}"${k === v ? " selected" : ""}>${t}</option>`).join("");

  // ---- characters: local "bible" + locked descriptor ----
  const FIELDS = [["role", "الدور"], ["head", "الرأس والوجه (المصدر الأساسي للهوية)"], ["body", "الجسم والبنية"], ["outfit", "الملابس"], ["props", "الأدوات الثابتة"], ["palette", "لوحة الألوان"], ["style", "الأسلوب والإضاءة"], ["never", "لا يتغير أبدًا"]];
  const chars = () => ls.get("nova.chars2", []);
  const descriptor = (c) => `[${c.name}] ` + FIELDS.filter(([k]) => c[k]).map(([k]) => c[k]).join(", ");
  window.NOVA = { chars, descriptor, ls, api, esc, root };

  const pages = {
    async create() {
      const st = { tier: "spark" }; let player;
      const kp = () => { const done = st.jobs ? st.jobs.filter((j) => j.status === "completed").length : 0;
        const K = [["المشاريع", st.projects ? st.projects.length : "—", "cool"], ["المهام المنتهية", health ? done : "—", ""], ["المحرك", health ? health.engine.engine : "—", "hot"], ["نماذج مدرَّبة", 0, ""]];
        $("#kpis").innerHTML = K.map(([t, v, c]) => `<div class="glass kpi ${c}"><span>${t}</span><b>${esc(v)}</b></div>`).join(""); };
      const refresh = async () => { await loadHealth(); try { const [p, j] = await Promise.all([api("/projects"), api("/jobs")]); st.projects = p.projects; st.jobs = j.jobs;
        $("#project").innerHTML = '<option value="">بدون مشروع</option>' + p.projects.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join(""); } catch (e) {} kp();
        if (health) $("#modsMini").innerHTML = health.modules.map(modRow).join(""); else $("#modsMini").innerHTML = empty("الواجهة البرمجية غير متصلة", "شغّل: make api"); };
      const play = (urls) => { clearInterval(player); const img = $("#frame"); let i = 0; $("#empty").hidden = true; img.hidden = false; $("#badge").hidden = false;
        $("#strip").innerHTML = urls.map((u, k) => `<img src="${u}" alt="إطار ${k + 1}" data-k="${k}">`).join("");
        const set = (k) => { i = k; img.src = urls[k]; $$("#strip img").forEach((x, n) => x.classList.toggle("on", n === k)); };
        $("#strip").onclick = (e) => { const t = e.target.closest("img"); if (t) { clearInterval(player); set(+t.dataset.k); } };
        set(0); player = setInterval(() => set((i + 1) % urls.length), 160); };
      $("#tier").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; st.tier = b.dataset.v; $$("#tier button").forEach((x) => x.classList.toggle("on", x === b));
        const max = { spark: 8, pro: 12, ultra: 16 }[st.tier]; $("#frames").max = max; if (+$("#frames").value > max) $("#frames").value = max; $("#framesVal").textContent = $("#frames").value; };
      $("#frames").oninput = () => ($("#framesVal").textContent = $("#frames").value);
      $("#shot").innerHTML = '<option value="">تلقائي</option>' + opts(SHOTS); $("#move").innerHTML = '<option value="">تلقائي</option>' + opts(MOVES);
      const cs = chars(); $("#charSel").innerHTML = '<option value="">بدون شخصية</option>' + cs.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join("");
      $("#genForm").onsubmit = async (e) => { e.preventDefault(); const go = $("#go"), chip = $("#jobChip"); go.disabled = true;
        const c = $("#charSel").value !== "" ? cs[+$("#charSel").value] : null; const prompt = (c ? descriptor(c) + ". " : "") + $("#prompt").value;
        try { const job = await api("/jobs", { method: "POST", body: JSON.stringify({ prompt, tier: st.tier, frames: +$("#frames").value, seed: +$("#seed").value || 0, project_id: $("#project").value || null, shot: $("#shot").value || null, camera_move: $("#move").value || null }) });
          let j = job; for (let n = 0; n < 200 && !["completed", "failed"].includes(j.status); n++) { chip.className = "chip blue"; chip.innerHTML = `<i></i> ${esc(j.stage || j.status)}`; $("#bar").style.width = j.progress * 100 + "%"; await new Promise((r) => setTimeout(r, 400)); j = await api("/jobs/" + job.id); }
          $("#bar").style.width = "100%"; if (j.status === "failed") throw new Error(j.error);
          chip.className = "chip yellow"; chip.innerHTML = `<i></i> منتهية · ${esc(j.result.kind)}`; const f = await api(`/jobs/${j.id}/frames`); play(f.frames.map((x) => root() + x.url)); refresh();
        } catch (err) { chip.className = "chip dim"; chip.innerHTML = `<i></i> خطأ: ${esc(err.message)}`; } go.disabled = false; };
      await refresh();
      const last = st.jobs && st.jobs.find((j) => j.status === "completed");
      if (last) { const f = await api(`/jobs/${last.id}/frames`); $("#jobChip").className = "chip yellow"; $("#jobChip").innerHTML = `<i></i> آخر مهمة · ${esc(last.result.kind)}`; $("#bar").style.width = "100%"; play(f.frames.map((x) => root() + x.url)); }
    },
    async projects() {
      const draw = async () => { await loadHealth(); try { const p = (await api("/projects")).projects;
        $("#projList").innerHTML = p.length ? p.map((x) => `<div class="item"><div><b>${esc(x.name)}</b><small class="mono">${esc(x.id)} · ${new Date(x.created_at * 1000).toLocaleDateString("ar-EG")}</small></div><a class="chip blue" href="library.html?project=${esc(x.id)}">${x.job_count} مهمة</a></div>`).join("") : empty("لا توجد مشاريع بعد", "أنشئ أول مشروع من النموذج أعلاه");
        } catch (e) { $("#projList").innerHTML = empty("الواجهة البرمجية غير متصلة", "المشاريع تُحفظ في SQLite عبر الخادم. شغّل: make api"); } };
      $("#projForm").onsubmit = async (e) => { e.preventDefault(); try { await api("/projects", { method: "POST", body: JSON.stringify({ name: $("#projName").value }) }); $("#projName").value = ""; } catch (x) { $("#projList").innerHTML = empty("تعذّر الإنشاء", esc(x.message)); return; } draw(); };
      draw();
    },
    async library() {
      await loadHealth(); const pid = qs.get("project");
      try { const jobs = (await api("/jobs" + (pid ? "?project_id=" + encodeURIComponent(pid) : ""))).jobs.filter((j) => j.status === "completed");
        $("#libGrid").innerHTML = jobs.length ? jobs.map((j) => `<figure data-id="${j.id}"><img loading="lazy" alt="" src="${API()}/jobs/${j.id}/frames/1.png"><figcaption>${esc(j.prompt.slice(0, 60))}<br><span class="badge exp">${esc(j.result.kind)}</span> <span class="badge planned">${j.result.frame_count} إطارات</span></figcaption></figure>`).join("") : empty("لا توجد مهام منتهية", "أنشئ مهمة من صفحة إنشاء فيديو");
      } catch (e) { $("#libGrid").innerHTML = empty("الواجهة البرمجية غير متصلة", "شغّل: make api"); return; }
      $("#libGrid").onclick = async (e) => { const f = e.target.closest("figure"); if (!f) return; const fr = (await api(`/jobs/${f.dataset.id}/frames`)).frames; let i = 0; const v = $("#viewer"); const img = $("img", v); const set = () => (img.src = root() + fr[i].url); v.hidden = false; set(); v.onclick = (ev) => { if (ev.target.closest("button")) { v.hidden = true; return; } i = (i + 1) % fr.length; set(); }; };
    },
    async engine() {
      await loadHealth(); const h = health;
      if (!h) { $("#engBody").innerHTML = empty("الواجهة البرمجية غير متصلة", "شغّل: make api. لا تُعرض هنا أي حالة غير مقروءة من الخادم."); return; }
      $("#engChip").className = "chip " + (h.engine.ready ? "ok" : "yellow"); $("#engChip").innerHTML = `<i></i> المحرك: <span class="latin">${esc(h.engine.engine)}</span>`;
      $("#deps").innerHTML = [["PyTorch", h.dependencies.torch], ["FFmpeg", h.dependencies.ffmpeg]].map(([n, ok]) => `<span class="chip ${ok ? "ok" : "dim"}"><i></i><span class="latin">${n}</span> ${ok ? "متوفر" : "غير متوفر"}</span>`).join("") + `<span class="chip yellow"><i></i>نوع المخرجات: <span class="latin">${esc(h.engine.kind)}</span></span>`;
      $("#modsFull").innerHTML = h.modules.map(modRow).join(""); $("#honesty").textContent = "لم يُدرَّب أي نموذج NOVA على بيانات حقيقية. (" + h.engine.note + ")";
    },
    async models() { await loadHealth(); if (health) $("#activeEng").innerHTML = `المحرك النشط على الخادم الآن: <b class="latin">${esc(health.engine.engine)}</b> (${esc(health.engine.kind)}). ${esc(health.engine.note)}`; else $("#activeEng").textContent = "الواجهة غير متصلة، لا يمكن قراءة المحرك النشط."; },
    async admin() {
      await loadHealth(); let o; try { o = await api("/admin/overview"); } catch (e) { $$(".live-slot").forEach((x) => (x.innerHTML = empty("الواجهة البرمجية غير متصلة", "تُقرأ هذه القيم من /api/v1/admin/overview"))); return; }
      const g = o.gpu, m = o.memory;
      $("#gpu").innerHTML = g.available ? `<div class="big">${esc(g.name)}</div><p>الذاكرة الحرة ${fmtB(g.memory_free)} من ${fmtB(g.memory_total)}</p>` : `<div class="big" style="font-size:22px;color:var(--text-dim)">لا يوجد GPU</div><p>${esc(g.reason)}. المراقبة الحية للاستخدام عبر الزمن غير مبنية.</p>`;
      $("#mem").innerHTML = m ? `<div class="big">${fmtB(m.total - m.available)}</div><p>مستخدمة من ${fmtB(m.total)} · ${o.cpu_count} نواة CPU</p><div class="meter"><b style="width:${((m.total - m.available) / m.total * 100).toFixed(0)}%"></b></div>` : empty("غير متاح", "تعذّرت قراءة /proc/meminfo");
      const by = o.jobs.by_status, st = o.storage;
      $("#queue").innerHTML = o.jobs.total ? `<div class="big">${o.jobs.total}</div><p>${Object.entries(by).map(([k, v]) => `${esc(k)}: ${v}`).join(" · ")}${o.jobs.avg_seconds != null ? ` · متوسط الزمن ${o.jobs.avg_seconds}ث` : ""}</p>` : empty("لا مهام بعد", "المهام تعمل في خيوط داخل الخادم، لا يوجد طابور Redis");
      $("#stor").innerHTML = `<div class="big">${fmtB(st.outputs_bytes)}</div><p>مخرجات المهام · القرص الحر ${fmtB(st.disk_free)} من ${fmtB(st.disk_total)}</p><div class="meter"><b style="width:${Math.max(1, (1 - st.disk_free / st.disk_total) * 100).toFixed(0)}%"></b></div>`;
      $("#errs").innerHTML = o.errors.length ? o.errors.map((e) => `<div class="item"><div><b class="mono">${esc(e.job_id)}</b><small class="mono">${esc(e.error)}</small></div></div>`).join("") : empty("لا أخطاء مسجّلة", "تُعرض هنا المهام الفاشلة فقط");
      $("#ckpt").innerHTML = o.checkpoints.length ? o.checkpoints.map((c) => `<div class="item"><div><b class="mono">${esc(c.path)}</b><small>${fmtB(c.bytes)}</small></div><span class="badge exp">نقطة حفظ</span></div>`).join("") : empty("لا توجد أوزان محفوظة على هذا الخادم", "مجلد runs/ فارغ أو غير موجود");
      $("#notbuilt").innerHTML = o.not_built.map((x) => `<span class="badge planned">${esc(x)}: غير مبني</span>`).join(" ");
    },
    characters() {
      const draw = () => { const cs = chars(); $("#chars").innerHTML = cs.length ? cs.map((c, i) => `<article class="cardchar"><div class="card-h"><h3>${esc(c.name)}</h3><button class="btn btn-ghost btn-sm xs" data-del="${i}" type="button">حذف</button></div>
        <div class="sw">${(c.swatches || []).map((s) => `<i style="background:${esc(s)}"></i>`).join("")}</div><p class="note">${esc(c.role || "")}</p>
        <span class="badge manual">الوصف الثابت: يُحقن في كل لقطة</span><pre>${esc(descriptor(c))}</pre></article>`).join("") : empty("لا توجد شخصيات", "أنشئ أول مرجع شخصية من النموذج. هذا هو أساس الثبات بين اللقطات.");
        $$("[data-del]").forEach((b) => (b.onclick = () => { const a = chars(); a.splice(+b.dataset.del, 1); ls.set("nova.chars2", a); draw(); })); };
      $("#charFields").innerHTML = FIELDS.map(([k, t]) => `<label class="fld"><span>${t}</span><${k === "head" || k === "never" ? "textarea rows=2" : "input"} name="${k}" ${k === "never" ? 'placeholder="مثال: شكل الرأس واللون والندبة على اليد"' : ""}>${k === "head" || k === "never" ? "</textarea>" : ""}</label>`).join("");
      const PAL = ["#14c2ff", "#ffe600", "#ff6a3d", "#2ee6a6", "#a56bff", "#f6f8fc", "#141824", "#ff4d8d"]; let sel = new Set();
      $("#pal").innerHTML = PAL.map((c) => `<button type="button" class="btn-sw" data-c="${c}" style="width:34px;height:34px;border-radius:50%;background:${c};border:2px solid #fff3" aria-label="${c}"></button>`).join("");
      $("#pal").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; sel.has(b.dataset.c) ? sel.delete(b.dataset.c) : sel.add(b.dataset.c); b.style.borderColor = sel.has(b.dataset.c) ? "#ffe600" : "#fff3"; };
      $("#charForm").onsubmit = (e) => { e.preventDefault(); const f = new FormData(e.target), c = { name: f.get("name").trim(), swatches: [...sel] }; FIELDS.forEach(([k]) => (c[k] = (f.get(k) || "").trim())); const a = chars(); a.push(c); ls.set("nova.chars2", a); e.target.reset(); sel = new Set(); $$("#pal button").forEach((b) => (b.style.borderColor = "#fff3")); draw(); };
      $("#tpl").onclick = () => { const f = $("#charForm"); const v = { name: "المانجو", role: "بطل القصة", head: "رأس على شكل حبة مانجو برتقالية ذهبية لامعة، عينان دائريتان كبيرتان، ورقة خضراء صغيرة فوق الرأس", body: "جسم بشري ممتلئ قليلًا بطول متوسط", outfit: "سترة زرقاء داكنة وسروال رمادي", props: "حقيبة جلدية بنية", palette: "برتقالي ذهبي، أزرق داكن", style: "رسوم ثلاثية الأبعاد، إضاءة سينمائية دافئة", never: "لون الرأس وشكل الورقة والسترة الزرقاء" }; Object.entries(v).forEach(([k, x]) => f.elements[k] && (f.elements[k].value = x)); };
      draw(); loadHealth();
    },
    studio() {
      const S = ls.get("nova.film", { idea: "", scenes: "", script: "", chars: [], places: "", shots: [], titles: {} });
      const save = () => ls.set("nova.film", S);
      const STEPS = [
        ["فهم القصة", "manual", "اكتب الفكرة والحبكة بجملتين أو ثلاث. لا يوجد نموذج لغوي يحلّل القصة (NOVA BRAIN غير مُدرَّب)، فالتحليل يدوي منك.", () => `<label class="fld"><span>فكرة الفيلم</span><textarea id="f_idea" rows="5">${esc(S.idea)}</textarea></label>`, () => (S.idea = $("#f_idea").value), () => !!S.idea],
        ["تقسيم المشاهد", "manual", "اكتب كل مشهد في سطر. التقسيم يدوي.", () => `<label class="fld"><span>مشهد في كل سطر</span><textarea id="f_sc" rows="7">${esc(S.scenes)}</textarea></label>`, () => (S.scenes = $("#f_sc").value), () => !!S.scenes],
        ["إعداد السيناريو", "manual", "السيناريو والحوار نص حر. لا يُولَّد تلقائيًا.", () => `<label class="fld"><span>السيناريو</span><textarea id="f_sp" rows="9">${esc(S.script)}</textarea></label>`, () => (S.script = $("#f_sp").value), () => !!S.script],
        ["وصف الشخصيات", "ok", "اختر الشخصيات من صفحة إدارة الشخصيات. كل شخصية لها بطاقة هوية ثابتة.", () => { const cs = chars(); return cs.length ? cs.map((c, i) => `<label class="item"><span><b>${esc(c.name)}</b><small>${esc(c.role || "")}</small></span><input type="checkbox" data-c="${i}" style="width:auto" ${S.chars.includes(i) ? "checked" : ""}></label>`).join("") : empty("لا توجد شخصيات", `<a class="link" href="characters.html">أنشئ شخصية أولًا</a>`); }, () => (S.chars = $$("[data-c]:checked").map((x) => +x.dataset.c)), () => S.chars.length > 0],
        ["المرجع البصري لكل شخصية", "exp", "الوصف الثابت لكل شخصية يُضاف حرفيًا في بداية وصف كل لقطة. هذا ثبات عبر النص فقط. ثبات الهوية داخل النموذج (NOVA IDENTITY) مخطط ولم يُبنَ.", () => { const cs = chars(); const sel = S.chars.map((i) => cs[i]).filter(Boolean); return sel.length ? sel.map((c) => `<div class="cardchar"><h3>${esc(c.name)}</h3><div class="sw">${(c.swatches || []).map((s) => `<i style="background:${esc(s)}"></i>`).join("")}</div><pre>${esc(descriptor(c))}</pre></div>`).join("") : empty("اختر شخصيات في الخطوة 4", ""); }, () => {}, () => S.chars.length > 0],
        ["تحديد المواقع", "manual", "موقع في كل سطر. يُضاف اسم الموقع إلى وصف اللقطات.", () => `<label class="fld"><span>المواقع</span><textarea id="f_pl" rows="5">${esc(S.places)}</textarea></label>`, () => (S.places = $("#f_pl").value), () => !!S.places],
        ["قائمة اللقطات", "ok", "أضف اللقطات. لكل لقطة وصف ونوع لقطة وشخصيات تظهر فيها. النوع يُرسل فعلًا للمحرك كشرط.", () => shotsUI(false), () => readShots(), () => S.shots.length > 0],
        ["حركة الكاميرا", "ok", "اختر حركة لكل لقطة. تُرسل فعلًا كشرط، لكن النموذج غير مُدرَّب فلا أثر بصري حقيقي.", () => shotsUI(true), () => readShots(), () => S.shots.some((s) => s.move)],
        ["توليد المشاهد", "exp", "يرسل مهمة حقيقية إلى الواجهة البرمجية لكل لقطة. الإطارات المرجعة إجرائية تجريبية وليست فيديو مولَّدًا.", () => genUI(), () => {}, () => S.shots.some((s) => s.job)],
        ["ترتيب المشاهد", "ok", "حرّك اللقطات بالأسهم. الترتيب محفوظ في المتصفح.", () => orderUI(), () => {}, () => S.shots.length > 1],
        ["إضافة الصوت", "planned", "NOVA AUDIO مخطط ولا يوجد كود له. هذه الخطوة معطّلة عمدًا.", () => empty("لا يوجد محرك صوت", "لن نعرض شريطًا صوتيًا وهميًا."), () => {}, () => false],
        ["تجميع الفيلم", "exp", "تشغيل متتابع لإطارات اللقطات المولَّدة بالترتيب داخل الصفحة. لا يوجد تصدير MP4 من الواجهة البرمجية بعد (وحدة RENDERER تعمل من سطر الأوامر).", () => finalUI(), () => {}, () => false],
      ];
      let cur = ls.get("nova.film.step", 0);
      const BADGE = { manual: ["manual", "يدوي"], ok: ["ok", "مُنفَّذ"], exp: ["exp", "تجريبي"], planned: ["planned", "مخطط"] };
      function shotsUI(camera) {
        const cs = chars(); return `<div class="stack">${S.shots.map((s, i) => `<div class="shotrow" data-i="${i}"><span class="mono">#${i + 1}</span>${camera ? `<span>${esc(s.desc.slice(0, 80))}</span><select data-k="move">${'<option value="">—</option>' + opts(MOVES, s.move)}</select>` : `<input data-k="desc" value="${esc(s.desc)}" placeholder="وصف اللقطة"><select data-k="shot">${opts(SHOTS, s.shot)}</select>`}${camera ? "" : '<button type="button" class="btn btn-ghost xs" data-rm="' + i + '">حذف</button>'}</div>`).join("") || empty("لا لقطات بعد", "")}${camera ? "" : '<button type="button" class="btn btn-ghost btn-sm" id="addShot">+ لقطة</button>'}</div>`; }
      function readShots() { $$(".shotrow").forEach((r) => { const s = S.shots[+r.dataset.i]; $$("[data-k]", r).forEach((el) => (s[el.dataset.k] = el.value)); }); }
      function descFor(s) { const cs = chars(); return S.chars.map((i) => cs[i]).filter(Boolean).map(descriptor).join("; ") + (S.chars.length ? ". " : "") + s.desc; }
      function genUI() { return `<div class="stack">${S.shots.map((s, i) => `<div class="shotrow"><span class="mono">#${i + 1}</span><span>${esc(s.desc.slice(0, 90))}</span><span class="badge ${s.job ? "exp" : "planned"}">${s.job ? "مولَّدة (تجريبي)" : "لم تُولَّد"}</span><button type="button" class="btn btn-primary xs" data-gen="${i}">${s.job ? "أعد التوليد" : "ولّد"}</button><div class="thumbs">${(s.frames || []).slice(0, 8).map((u) => `<img src="${root() + u}" alt="">`).join("")}</div></div>`).join("") || empty("أضف لقطات في الخطوة 7", "")}<p class="note" id="genMsg"></p></div>`; }
      function orderUI() { return `<div class="stack">${S.shots.map((s, i) => `<div class="shotrow" style="grid-template-columns:50px 1fr auto auto"><span class="mono">#${i + 1}</span><span>${esc(s.desc.slice(0, 90))}</span><button class="btn btn-ghost xs" type="button" data-up="${i}">↑</button><button class="btn btn-ghost xs" type="button" data-dn="${i}">↓</button></div>`).join("") || empty("لا لقطات", "")}</div>`; }
      let ptimer;
      function finalUI() { const fr = S.shots.flatMap((s) => (s.frames || []).map((u) => root() + u)); return fr.length ? `<div class="screen"><img id="finImg" alt=""><span class="badge exp" style="position:absolute;bottom:10px;z-index:4">إطارات تجريبية متتابعة · ليس فيلمًا مولَّدًا</span></div><p class="note">${fr.length} إطارًا من ${S.shots.filter((s) => s.job).length} لقطة بالترتيب.</p>` : empty("لا توجد إطارات بعد", "ولّد لقطات في الخطوة 9"); }
      function render() {
        clearInterval(ptimer); const [name, b, hint, body, , ] = STEPS[cur]; const [bc, bt] = BADGE[b];
        $("#stepsNav").innerHTML = STEPS.map((s, i) => `<button type="button" data-s="${i}" class="${i === cur ? "on" : ""} ${s[5]() ? "done" : ""}"><span class="n">${i + 1}</span><span>${s[0]}</span><span class="badge ${BADGE[s[1]][0]}">${BADGE[s[1]][1]}</span></button>`).join("");
        $("#stepBody").innerHTML = `<div class="card-h"><h3>${cur + 1}. ${name}</h3><span class="badge ${bc}">${bt}</span></div><p class="note">${hint}</p>${body()}<div class="step-foot"><button type="button" class="btn btn-ghost btn-sm" id="prev" ${cur === 0 ? "disabled" : ""}>السابق</button><button type="button" class="btn btn-primary btn-sm" id="next" ${cur === STEPS.length - 1 ? "disabled" : ""}>التالي</button></div>`;
        $$("#stepsNav button").forEach((x) => (x.onclick = () => go(+x.dataset.s))); $("#prev").onclick = () => go(cur - 1); $("#next").onclick = () => go(cur + 1);
        const add = $("#addShot"); if (add) add.onclick = () => { readShots(); S.shots.push({ desc: "", shot: "medium", move: "" }); save(); render(); };
        $$("[data-rm]").forEach((x) => (x.onclick = () => { readShots(); S.shots.splice(+x.dataset.rm, 1); save(); render(); }));
        $$("[data-up]").forEach((x) => (x.onclick = () => { const i = +x.dataset.up; if (i > 0) { [S.shots[i - 1], S.shots[i]] = [S.shots[i], S.shots[i - 1]]; save(); render(); } }));
        $$("[data-dn]").forEach((x) => (x.onclick = () => { const i = +x.dataset.dn; if (i < S.shots.length - 1) { [S.shots[i + 1], S.shots[i]] = [S.shots[i], S.shots[i + 1]]; save(); render(); } }));
        $$("[data-gen]").forEach((x) => (x.onclick = async () => { const s = S.shots[+x.dataset.gen]; x.disabled = true; $("#genMsg").textContent = "جارٍ إرسال المهمة...";
          try { const job = await api("/jobs", { method: "POST", body: JSON.stringify({ prompt: descFor(s), tier: "spark", frames: 8, seed: +x.dataset.gen + 1, shot: s.shot || null, camera_move: s.move || null }) }); let j = job;
            for (let n = 0; n < 150 && !["completed", "failed"].includes(j.status); n++) { await new Promise((r) => setTimeout(r, 400)); j = await api("/jobs/" + job.id); } if (j.status === "failed") throw new Error(j.error);
            s.job = job.id; s.frames = (await api(`/jobs/${job.id}/frames`)).frames.map((f) => f.url); save(); render(); } catch (e) { $("#genMsg").textContent = "تعذّر التوليد: " + e.message + (health ? "" : " (الواجهة البرمجية غير متصلة)"); x.disabled = false; } }));
        const fi = $("#finImg"); if (fi) { const fr = S.shots.flatMap((s) => (s.frames || []).map((u) => root() + u)); let k = 0; const t = () => (fi.src = fr[k++ % fr.length]); t(); ptimer = setInterval(t, 180); }
        ls.set("nova.film.step", cur);
      }
      function go(n) { STEPS[cur][4](); save(); cur = Math.max(0, Math.min(STEPS.length - 1, n)); render(); }
      $("#resetFilm").onclick = () => { if (!$("#resetFilm").dataset.arm) { $("#resetFilm").dataset.arm = 1; $("#resetFilm").textContent = "اضغط مرة أخرى للتأكيد"; return; } localStorage.removeItem("nova.film"); localStorage.removeItem("nova.film.step"); location.reload(); };
      loadHealth(); render();
    },
    settings() {
      $("#apiUrl").value = API(); $("#dispName").value = ls.get("nova.name", "");
      $("#saveSet").onclick = () => { ls.set("nova.api", normApi($("#apiUrl").value)); ls.set("nova.name", $("#dispName").value); $("#saved").hidden = false; };
      $("#exportBtn").onclick = () => { $("#exportOut").value = JSON.stringify({ characters: chars(), film: ls.get("nova.film", null) }, null, 2); $("#exportOut").hidden = false; };
      $("#wipe").onclick = () => { if (!$("#wipe").dataset.arm) { $("#wipe").dataset.arm = 1; $("#wipe").textContent = "اضغط مرة أخرى لمسح كل البيانات المحلية"; return; } ["nova.chars2", "nova.film", "nova.film.step", "nova.name", "nova.api"].forEach((k) => localStorage.removeItem(k)); $("#wipe").textContent = "تم المسح"; };
      loadHealth();
    },
    auth() {
      const msg = (el, t) => { el.hidden = false; el.textContent = t; };
      $$("form[data-auth]").forEach((f) => (f.onsubmit = (e) => { e.preventDefault(); msg($("[data-msg]", f), "لا يوجد خادم مصادقة بعد. لم يُرسَل شيء ولم يُحفظ شيء. هذه الشاشة تصميم وتحقق محلي فقط."); }));
      const pw = $("#suPw"); pw.oninput = () => { const v = pw.value; const sc = [v.length >= 10, /[a-z]/.test(v) && /[A-Z]/.test(v), /\d/.test(v), /[^A-Za-z0-9]/.test(v)].filter(Boolean).length; $$("#pwm i").forEach((i, n) => i.classList.toggle("on", n < sc)); $("#pwt").textContent = ["", "ضعيفة", "مقبولة", "جيدة", "قوية"][sc]; };
      $$("[data-show]").forEach((b) => (b.onclick = () => { const i = $("#" + b.dataset.show); i.type = i.type === "password" ? "text" : "password"; b.textContent = i.type === "password" ? "إظهار" : "إخفاء"; }));
      loadHealth();
    },
  };
  (pages[page] || loadHealth)();
})();
