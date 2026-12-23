/* =====================================================================
   kj-audio-lab.js — 真人听力：本机音频库
   · 音频和录音存在 IndexedDB（kj-audio），不进 localStorage，不上传。
   · 每段绑定等级 / 课程 / 来源 / 许可 / 声音类型；分段、AB 循环、语速、听写、跟读录音、练习记录。
   · 清除浏览器网站数据会删掉这里的音频；学习备份 JSON 不含音频文件。
   ===================================================================== */
(function () {
  /* 自动测试用另一个库名，不碰使用者的音频 */
  const DB = (location.hostname === "localhost" && sessionStorage.getItem("kjTestDb")) || "kj-audio";
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((ok, no) => {
      if (!window.indexedDB) return no(new Error("no-idb"));
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore("clips", { keyPath: "id" }); d.createObjectStore("files", { keyPath: "id" }); const s = d.createObjectStore("recs", { keyPath: "id" }); s.createIndex("clip", "clip"); };
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error("blocked"));
    });
    dbp.catch(() => { dbp = null; });
    return dbp;
  }
  /* 等事务真正提交才算存好；空间不足会走 onabort */
  const tx = (stores, mode, fn) => open().then(d => new Promise((ok, no) => { const t = d.transaction(stores, mode); let out; const q = fn(t); if (q) q.onsuccess = () => { out = q.result; }; t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error || new Error("abort")); }));
  const A = window.kjAudioDB = {
    clips: () => tx(["clips"], "readonly", t => t.objectStore("clips").getAll()),
    clip: id => tx(["clips"], "readonly", t => t.objectStore("clips").get(id)),
    file: id => tx(["files"], "readonly", t => t.objectStore("files").get(id)),
    add: (meta, blob) => tx(["clips", "files"], "readwrite", t => { t.objectStore("files").put({ id: meta.id, blob }); t.objectStore("clips").put(meta); }),
    save: meta => tx(["clips"], "readwrite", t => { t.objectStore("clips").put(meta); }),
    del: id => tx(["clips", "files", "recs"], "readwrite", t => { t.objectStore("clips").delete(id); t.objectStore("files").delete(id); const q = t.objectStore("recs").index("clip").getAllKeys(id); q.onsuccess = () => q.result.forEach(k => t.objectStore("recs").delete(k)); }),
    recs: id => tx(["recs"], "readonly", t => t.objectStore("recs").index("clip").getAll(id)),
    addRec: r => tx(["recs"], "readwrite", t => { t.objectStore("recs").put(r); }),
    delRec: id => tx(["recs"], "readwrite", t => { t.objectStore("recs").delete(id); })
  };
  ["add", "save", "del"].forEach(k => { const f = A[k]; A[k] = (...a) => f(...a).then(r => { if (window.kjSound) kjSound.dirty(); return r; }); });
  const VOICE = { unknown: "还没确认", human: "真人录音", tts: "合成语音" };
  const LIC = { unknown: "没填", own: "自己录的", licensed: "有许可（如公共许可、CC）", personal: "自己购买 / 仅个人学习" };
  const okFile = f => /\.(mp3|wav|m4a)$/i.test(f.name) || /^audio\/(mpeg|mp3|wav|x-wav|wave|mp4|x-m4a|m4a)$/.test(f.type);
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let url = null, live = 0;
  const dropUrl = () => { if (url) { URL.revokeObjectURL(url); url = null; } };
  const lessons = () => Object.values(LESSONS);
  const lessonName = id => { const l = LESSONS[id]; return l ? `${id} · ${l.titleZh || l.titleKo || ""}` : ""; };
  function select(pairs, val, on) { const s = document.createElement("select"); s.className = "kj-input"; pairs.forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; s.appendChild(o); }); s.value = val || pairs[0][0]; s.addEventListener("change", () => on(s.value)); return s; }
  function field(label, el) { const w = document.createElement("label"); w.className = "kj-au-field"; w.appendChild(kjEl("span", "kj-sub", label)); w.appendChild(el); return w; }
  function text(val, ph, on) { const i = document.createElement("input"); i.className = "kj-input"; i.value = val || ""; i.placeholder = ph; i.addEventListener("change", () => on(i.value.trim())); return i; }

  /* 五类分开数；只有「有许可 + 真人 + 站内自带」算第一类，用户导入的单独算 */
  window.kjAudioCounts = clips => {
    const links = KJ_AUDIO_LINKS.filter(l => l.status === "ok");
    const human = clips.filter(c => c.voice === "human").length;
    return { licensed: 0, links: links.length, linkTasks: links.reduce((n, l) => n + l.units.length, 0), imported: clips.length, importedHuman: human, tts: KJ_LISTEN_TRACKS.length };
  };

  /* 세종한국어 1A 官方文件名：SJ_S_1A_课号_段号.mp3。课号 00 = 目录里的「입문 한글을 배워요」，只定等级，不绑课 */
  window.kjSejongFile = name => {
    const m = /^SJ_S_1A_(\d{2})_(\d+)\.mp3$/i.exec(name), L = KJ_AUDIO_LINKS.find(l => l.id === "sj1a"); if (!m || !L) return null;
    const n = +m[1], u = L.units[n - 1]; if (n && !u) return null;
    return { src: L.id, licence: "licensed", lesson: u && LESSONS[u[1]] ? u[1] : "", level: u ? kjClipLevel(u[1]) : "A0", title: (n ? `1A 第 ${n} 课 ${u[0]}` : "1A 入门 한글을 배워요（学韩文字母）") + ` · 第 ${+m[2]} 段` };
  };

  /* 세종한국어 1 官方文件名：…TRACK nn.mp3，太普通，所以还要字节数对得上。
     曲目表按官方电子书页面上的 Track 标记核对：1–19 预备篇；20–69 第 1–10 课各 5 段；70–71 第 11 课；72–73 第 12 课 */
  window.kjSejong1File = (name, size) => {
    const m = /TRACK\s*(\d{2})\.mp3$/i.exec(name), L = KJ_AUDIO_LINKS.find(l => l.id === "sj1"); if (!m || !L) return null;
    const t = +m[1]; if (!L.tracks[t - 1] || L.tracks[t - 1] !== size) return null;
    const n = t < 20 ? 0 : t < 70 ? Math.floor((t - 20) / 5) + 1 : t < 72 ? 11 : 12, k = t < 70 ? (t - 20) % 5 : (t - 70) % 2, u = L.units[n - 1];
    const part = t < 70 ? ["对话 1", "对话 2", "听力 1", "听力 2", "听力 3"][k] : "听力 " + (k + 1);
    return { src: L.id, licence: "licensed", lesson: u && LESSONS[u[1]] ? u[1] : "", level: u ? kjClipLevel(u[1]) : "A0", title: (n ? `旧版 1 第 ${n} 课 ${u[0]} · ${part}` : "旧版 1 预备篇 예비편") + ` · Track ${m[1]}` };
  };

  kjRegisterRoute("kj-audio", p => { p = p || {}; live++; dropUrl(); return p.clip ? clipPage(p.clip, p.from) : home(p); });
  function fail(body, e) {
    const m = e && e.name === "QuotaExceededError" ? "浏览器的存储空间不够，没有存进去。删掉几段再试。" : e && e.message === "no-idb" ? "这个浏览器不支持本机音频库。" : "本机音频库打不开。无痕模式或禁用网站数据时会这样；换成普通窗口再试。";
    body.appendChild(kjEl("div", "kj-wrong-sent", m));
  }

  function home(p) {
    const my = live, body = kjScreen("kj-audio", "실제 음성 듣기", "真人听力：官方资源 + 自己的音频", "听力实验室", () => kjOpen("kj-listening"));
    kjSavePos("kj-audio");
    const n = kjEl("div", "zone-intro");
    setRichText(n, "站内自带的听力都是**合成语音**。真人材料要从官方页面取得，或导入你自己有权使用的音频。\n\n音频只存在这台设备的浏览器里，不上传。**清除网站数据会一起删掉**，学习备份也不含音频，请保留原文件。");
    body.appendChild(n);
    body.appendChild(kjBtn("🗺 免费听力安排：每一级先听什么", "kj-btn", () => kjOpen("kj-audio-plan"))); body.appendChild(kjBtn("📚 教材音频管理：下载清单、批量修改、完整备份", "check-btn", () => kjOpen("kj-audio-books"))); body.appendChild(kjBtn("🔊 声音设置与发音检查", "kj-btn kj-btn-ghost", () => kjOpen("kj-sound")));
    const cnt = kjEl("div", "kj-card"); body.appendChild(cnt);
    const lesson = p.lesson || "";
    body.appendChild(kjAudioImportCard(() => list(), { lesson, src: p.src || "" }));
    const lib = kjEl("div", ""); body.appendChild(lib);
    async function list() {
      let clips; try { clips = await A.clips(); } catch (e) { if (live === my) fail(lib, e); return; }
      if (live !== my) return;
      const c = window.kjAudioCounts(clips); cnt.innerHTML = ""; cnt.appendChild(kjEl("div", "kj-h2", "现在有多少（分开计算）"));
      [["站内自带、已获许可的真人音频", c.licensed], ["核实过的官方页面（附逐课任务）", `${c.links} 个页面，${c.linkTasks} 个任务`], ["你导入的音频", `${c.imported} 段，其中标记为真人 ${c.importedHuman} 段`], ["站内合成语音（不算真人）", `${c.tts} 段`]].forEach(([a, b]) => { const r = kjEl("div", "kj-au-count"); r.appendChild(kjEl("span", "", a)); r.appendChild(kjEl("b", "", String(b))); cnt.appendChild(r); });
      lib.innerHTML = ""; lib.appendChild(kjEl("div", "kj-h2", "我的音频"));
      if (!clips.length) lib.appendChild(kjEl("div", "review-empty-box", "还没有。先从下面的官方页面下载，再在上面导入。"));
      const by = {}; clips.sort((x, y) => x.name.localeCompare(y.name, undefined, { numeric: true })).forEach(k => (by[k.level || "未绑定"] = by[k.level || "未绑定"] || []).push(k));
      Object.keys(by).sort().forEach(L => { lib.appendChild(kjEl("div", "kj-sub", L)); by[L].forEach(k => { const r = kjBtn("", "kj-lesson-row", () => kjOpen("kj-audio", { clip: k.id })); r.appendChild(kjEl("span", "", k.title || k.name)); r.appendChild(kjEl("span", "kj-sub", k.lesson ? lessonName(k.lesson) : "")); r.appendChild(kjEl("span", "kj-pill", k.log.length ? `练过 ${k.log.length} 次` : VOICE[k.voice])); lib.appendChild(r); }); });
    }
    list();
    body.appendChild(kjEl("div", "kj-h2", "官方资源"));
    KJ_AUDIO_LINKS.forEach(l => {
      const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", l.title)); c.appendChild(kjEl("div", "kj-sub", `${l.level} · ${l.org} · ${l.status === "ok" ? "✅ 2026-12-22 打开核对过" : "⚠️ 内容没能核实"}`));
      c.appendChild(kjEl("div", "", l.how)); c.appendChild(kjEl("div", "kj-sub", "许可：" + l.licence)); c.appendChild(kjEl("div", "kj-sub", "声音：" + l.voice));
      const a = document.createElement("a"); a.href = l.url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.className = "kj-link"; a.textContent = "打开官方页面 ↗（需要联网）"; c.appendChild(a);
      if (l.units.length) { const d = document.createElement("details"); d.appendChild(Object.assign(document.createElement("summary"), { textContent: `逐课任务（${l.units.length}）` }));
        l.units.forEach(([ko, id, task]) => { const r = kjEl("div", "kj-au-unit"); r.appendChild(kjEl("span", "kj-ko", ko)); r.appendChild(kjEl("span", "", task)); const b = kjEl("span", "kj-row"); if (LESSONS[id]) b.appendChild(kjBtn("对应课：" + (LESSONS[id].titleZh || id), "kj-link", () => showLessonScreen(id))); b.appendChild(kjBtn("导入这一课的音频", "kj-link", () => { kjOpen("kj-audio", { lesson: id, src: l.id }); window.scrollTo(0, 0); })); r.appendChild(b); d.appendChild(r); }); c.appendChild(d); }
      body.appendChild(c);
    });
  }
  window.kjClipLevel = id => { const m = /^(a0|a1|a2|b1|b2|c1|c2)\b/i.exec(id); return m ? m[1].toUpperCase() : /^h/.test(id) ? "A2" : "B1"; };

  async function clipPage(id, from) {
    const back = LESSONS[from] ? from : null, my = live, body = kjScreen("kj-audio", "듣기 연습", "精听一段音频", back ? LESSONS[back].titleZh : "真人听力", () => back ? showLessonScreen(back) : kjOpen("kj-audio"));
    kjSavePos("kj-audio", { clip: id, from: back || undefined });
    let c, f; try { c = await A.clip(id); f = await A.file(id); } catch (e) { if (live === my) fail(body, e); return; }
    if (live !== my) return;
    if (!c || !f) { body.appendChild(kjEl("div", "review-empty-box", "这段音频不在了，可能网站数据被清除过。请用原文件重新导入。")); return; }
    const save = () => A.save(c).then(() => window.kjSound && kjSound.rebuild()).catch(e => fail(body, e));
    const note = (kind, x) => { c.log.push(Object.assign({ at: kjToday(), kind }, x || {})); c.log = c.log.slice(-200); save(); };
    body.appendChild(kjEl("div", "kj-h2", c.title || c.name)); if (c.title) body.appendChild(kjEl("div", "kj-sub", c.name));
    /* 播放器 */
    const card = kjEl("div", "kj-card kj-au-player"); body.appendChild(card);
    const au = document.createElement("audio"); au.controls = true; au.preload = "metadata"; url = URL.createObjectURL(f.blob); au.src = url; card.appendChild(au);
    au.addEventListener("error", () => { if (live === my) info.textContent = "这个浏览器播放不了这个文件。换成 MP3 再导入。"; });
    const info = kjEl("div", "kj-sub", ""); let a = null, b = null, loop = false, counted = false;
    const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
    const show = () => { info.textContent = a == null ? "没有选段：从头播放整段" : b == null ? `A = ${fmt(a)}，播到句尾再按「设 B」` : `${loop ? "🔁 循环" : "播放"} ${fmt(a)} – ${fmt(b)}`; };
    au.addEventListener("play", () => { if (!counted) { counted = true; note("听"); } });
    au.addEventListener("timeupdate", () => { if (live !== my) { au.pause(); return; } if (b != null && au.currentTime >= b) { if (loop) au.currentTime = a; else { au.pause(); au.currentTime = a; } } });
    const r1 = kjEl("div", "kj-row"); card.appendChild(r1);
    [0.5, 0.75, 0.9, 1, 1.25].forEach(r => { const x = kjBtn(r + "×", "scene-tab" + (r === 1 ? " is-active" : ""), () => { au.playbackRate = r; r1.querySelectorAll(".scene-tab").forEach(y => y.classList.remove("is-active")); x.classList.add("is-active"); }); r1.appendChild(x); });
    const r2 = kjEl("div", "kj-row"); card.appendChild(r2);
    r2.appendChild(kjBtn("退 3 秒", "scene-tab", () => { au.currentTime = Math.max(0, au.currentTime - 3); }));
    r2.appendChild(kjBtn("设 A", "scene-tab", () => { a = au.currentTime; b = null; loop = false; show(); }));
    r2.appendChild(kjBtn("设 B 并循环", "scene-tab", () => { if (a == null || au.currentTime <= a + 0.2) { showToast("先设 A，B 要在 A 后面"); return; } b = au.currentTime; loop = true; au.currentTime = a; au.play(); show(); }));
    r2.appendChild(kjBtn("存成一句", "scene-tab", () => { if (b == null) { showToast("先设好 A 和 B"); return; } c.segs.push({ a, b, text: "" }); c.segs.sort((x, y) => x.a - y.a); save(); segs(); }));
    r2.appendChild(kjBtn("取消选段", "scene-tab", () => { a = b = null; loop = false; show(); }));
    card.appendChild(info); show();
    /* 分段 */
    const sg = kjEl("div", "kj-card"); body.appendChild(sg);
    function segs() {
      sg.innerHTML = ""; sg.appendChild(kjEl("div", "kj-h2", "分段与听写"));
      sg.appendChild(kjEl("div", "kj-sub", "每句先听写，再填官方原文对照。没有原文时只存听写，不判对错。"));
      if (!c.segs.length) sg.appendChild(kjEl("div", "review-empty-box", "还没有分段。用「设 A」「设 B」选一句，再按「存成一句」。"));
      c.segs.forEach((s, i) => {
        const w = kjEl("div", "kj-au-seg"); const h = kjEl("div", "kj-row"); h.appendChild(kjBtn(`▶ ${i + 1}. ${fmt(s.a)} – ${fmt(s.b)}`, "kj-btn kj-btn-ghost", () => { a = s.a; b = s.b; loop = false; au.currentTime = a; au.play(); show(); }));
        h.appendChild(kjBtn("循环", "scene-tab", () => { a = s.a; b = s.b; loop = true; au.currentTime = a; au.play(); show(); }));
        h.appendChild(kjBtn("删掉这句", "kj-link", () => { c.segs.splice(i, 1); save(); segs(); })); w.appendChild(h);
        w.appendChild(kjSimTextArea("听写", s.dict, v => { s.dict = v; save(); }, 1)); w.appendChild(kjSimTextArea("官方原文（可不填；句号、问号照原文写）", s.text, v => { if (v !== s.text && s.use) { s.use = s.checked = s.toneOk = false; w.querySelectorAll("input[type=checkbox]").forEach(x => { x.checked = false; }); showToast("原文改过了，请重新核对后再勾选。"); } s.text = v; save(); }, 1));
        const out = kjEl("div", "kj-ko kj-diff"); w.appendChild(kjBtn("对照", "check-btn", () => {
          out.innerHTML = ""; if (!(s.text || "").trim()) { showToast("没有原文，没法对照。"); return; }
          const d = window.kjDiffSyl(s.text, s.dict || ""); d.parts.forEach(([k, ch]) => out.appendChild(kjEl("span", "kj-d-" + k, ch))); out.appendChild(kjEl("div", "kj-sub", `音节吻合 ${d.score}%（只比较文字，不评发音）`)); note("听写", { seg: i + 1, score: d.score });
        })); w.appendChild(out);
        const use = document.createElement("label"), cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !!s.use; use.className = "kj-sub"; use.appendChild(cb); use.appendChild(document.createTextNode(" 我核对过：这段录音和上面的原文逐字相同。站内遇到同一句时用它播放"));
        cb.addEventListener("change", () => { if (cb.checked && !(s.text || "").trim()) { cb.checked = false; showToast("先填原文，再勾选。"); return; } if (cb.checked && window.kjSound && !kjSound.segOK(s)) { cb.checked = false; showToast("这一段比这句话长太多，里面应该还有别的句子。先把 A、B 缩到只剩这一句。"); return; } s.use = cb.checked; s.checked = cb.checked; save(); }); w.appendChild(use);
        const more = document.createElement("details"); more.appendChild(Object.assign(document.createElement("summary"), { textContent: "语气和其他绑定" }));
        more.appendChild(field("语气", select([["", "按原文的标点"], ["s", "陈述（句尾往下）"], ["q", "疑问（句尾往上）"], ["e", "感叹 / 请求"]], s.tone || "", v => { s.tone = v; s.toneOk = false; tk.checked = false; save(); })));
        const tl = document.createElement("label"), tk = document.createElement("input"); tk.type = "checkbox"; tk.checked = !!s.toneOk; tl.className = "kj-sub"; tl.appendChild(tk); tl.appendChild(document.createTextNode(" 我听过：句尾的升降很清楚，可以用来考听语调")); tk.addEventListener("change", () => { s.toneOk = tk.checked; save(); }); more.appendChild(tl);
        more.appendChild(kjSimTextArea("也用于这些写法（一行一句，语气要相同）", (s.also || []).join("\n"), v => { const l = v.split("\n").map(x => x.trim()).filter(Boolean), me = s.tone || kjSound.parse(s.text).tone, bad = l.filter(x => { const p = kjSound.parse(x); return !kjSound.sameTone(p.tone, me, p.body); }); s.also = l.filter(x => !bad.includes(x)); if (bad.length) showToast("语气不同，没有绑定：" + bad.join("、")); save(); }, 2));
        w.appendChild(more); sg.appendChild(w);
      });
    }
    segs();
    /* 跟读 */
    const rc = kjEl("div", "kj-card"); body.appendChild(rc); rc.appendChild(kjEl("div", "kj-h2", "跟读录音")); rc.appendChild(kjEl("div", "kj-sub", "录音存在本机。没有发音评分：先放原句，再放自己的，自己听差别。"));
    const rl = kjEl("div", ""); let mr = null, stream = null, rurls = [];
    const canRec = !!(navigator.mediaDevices && window.MediaRecorder);
    if (canRec) { const btn = kjBtn("🎙 开始录音", "kj-btn", async () => {
      if (mr && mr.state === "recording") { mr.stop(); return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { rc.appendChild(kjEl("div", "kj-note", "用不了麦克风。请在浏览器地址栏允许麦克风。")); return; }
      au.pause(); const ch = []; mr = new MediaRecorder(stream); mr.ondataavailable = e => { if (e.data.size) ch.push(e.data); };
      const cap = setTimeout(() => { if (mr && mr.state === "recording") mr.stop(); }, 180000);
      mr.onstop = async () => { clearTimeout(cap); stream.getTracks().forEach(t => t.stop()); btn.firstChild.textContent = "🎙 开始录音"; if (!ch.length) return; try { await A.addRec({ id: uid("r"), clip: id, at: kjToday(), blob: new Blob(ch, { type: mr.mimeType }) }); note("跟读"); if (live === my) recs(); } catch (e) { fail(rc, e); } };
      mr.start(); btn.firstChild.textContent = "⏹ 停止（最长 3 分钟）";
    }); rc.appendChild(btn); } else rc.appendChild(kjEl("div", "kj-note", "这个浏览器不能录音。可以跟读三遍，再听一遍原句。"));
    rc.appendChild(rl);
    async function recs() { const rs = await A.recs(id).catch(() => []); if (live !== my) return; rurls.forEach(u => URL.revokeObjectURL(u)); rurls = []; rl.innerHTML = ""; rs.reverse().forEach(r => { const w = kjEl("div", "kj-row"); const p = document.createElement("audio"); p.controls = true; const u = URL.createObjectURL(r.blob); rurls.push(u); p.src = u; w.appendChild(kjEl("span", "kj-sub", r.at)); w.appendChild(p); w.appendChild(kjBtn("删除", "kj-link", async () => { await A.delRec(r.id); recs(); })); rl.appendChild(w); }); }
    recs();
    /* 资料 */
    const mt = kjEl("div", "kj-card"); body.appendChild(mt); mt.appendChild(kjEl("div", "kj-h2", "来源和绑定"));
    const LV = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];
    const lvSel = select([["", "没填"]].concat(LV.map(x => [x, x])), c.level, v => { c.level = v; save(); });
    mt.appendChild(field("课程", select([["", "不绑定"]].concat(lessons().map(l => [l.id, lessonName(l.id)])), c.lesson, v => { c.lesson = v; if (v) { c.level = kjClipLevel(v); lvSel.value = c.level; } save(); })));
    mt.appendChild(field("等级", lvSel));
    mt.appendChild(field("声音", select(Object.entries(VOICE), c.voice, v => { c.voice = v; save(); })));
    mt.appendChild(field("许可", select(Object.entries(LIC), c.licence, v => { c.licence = v; save(); })));
    const L = KJ_AUDIO_LINKS.find(l => l.id === c.src); mt.appendChild(field("来源说明", text(c.srcNote || (L ? L.title : ""), "书名、网站或自己录的", v => { c.srcNote = v; save(); })));
    const lg = document.createElement("details"); lg.appendChild(Object.assign(document.createElement("summary"), { textContent: `练习记录（${c.log.length}）` })); c.log.slice(-30).reverse().forEach(x => lg.appendChild(kjEl("div", "kj-sub", `${x.at} · ${x.kind}${x.seg ? ` 第 ${x.seg} 句` : ""}${x.score != null ? ` ${x.score}%` : ""}`))); mt.appendChild(lg);
    mt.appendChild(kjBtn("删除这段音频和它的录音", "kj-link", async () => { if (!confirm(`删除「${c.name}」和它的跟读录音？删掉后只能用原文件重新导入。`)) return; try { await A.del(id); kjOpen("kj-audio"); } catch (e) { fail(body, e); } }));
  }
})();
