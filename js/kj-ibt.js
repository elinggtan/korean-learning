/* =====================================================================
   kj-ibt.js — TOPIK II IBT 练习模式（和 PBT 分开）
   官方依据：题数 / 时间 / 总分 / 等级线见 KJ_TOPIK_CONFIG.IBT。
   官方页面没有写每题分值和换算方法，所以这里只给正确题数，不换算 600 分，也不判等级。
   状态：kj_topik_v1.ibt = { active, history }；剩余时间按结束时刻计算，刷新后继续走。
   ===================================================================== */
(function () {
  const C = KJ_TOPIK_CONFIG.IBT;
  const TYPE = { next: "接话", action: "接下来的行动", match: "内容一致", main: "中心思想", purpose: "目的", topic: "主题", attitude: "态度 / 心情", detail: "细节", inference: "推断", "blank-grammar": "语法填空", synonym: "同义表达", order: "排序", blank: "填空" };
  const SEC = id => C.sections.find(x => x.id === id);
  const S = () => { const s = readJSON(STORAGE_TOPIK, {}); s.ibt = s.ibt || { active: null, history: [] }; return s; };
  const W = s => writeJSON(STORAGE_TOPIK, s);
  /* 固定打散：同一题每次载入的选项顺序都一样，恢复考试时不会错位 */
  function seeded(arr, seed) { const a = arr.slice(); let x = 0; for (const ch of seed) x = (x * 31 + ch.charCodeAt(0)) >>> 0; for (let i = a.length - 1; i > 0; i--) { x = (x * 1103515245 + 12345) >>> 0; const j = (x >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const PAPERS = window.KJ_IBT_PAPERS = (window.KJ_IBT_RAW || []).map(p => {
    const mk = (groups, sec) => { let n = 0; return groups.map(([mat, zh, qs], gi) => ({ gi, mat, zh, qs: qs.map(([type, stem, opts, ex]) => { n++; const o = seeded(opts, p.id + sec + n); return { n, type, stem, opts: o, ans: o.indexOf(opts[0]), ex }; }) })); };
    return { id: p.id, title: p.title, listening: mk(p.L, "listening"), reading: mk(p.R, "reading"), writing: p.W };
  });
  const paper = id => PAPERS.find(p => p.id === id);
  const flat = (p, sec) => p[sec].flatMap(g => g.qs.map(q => ({ g, q })));
  const spoken = g => g.mat.map(l => l.replace(/^[남여]:\s*/, ""));
  const plain = g => (Array.isArray(g.mat) ? g.mat.join("\n") : g.mat);
  const toEx = (p, sec, { g, q }) => { const base = { id: `${p.id}-${sec}-${q.n}`, options: q.opts, answer: q.opts[q.ans], explanation: `${q.ex}\n大意：${g.zh}` }; return sec === "listening" ? Object.assign(base, { type: "listening-choice", audioText: spoken(g).join(" "), promptZh: `IBT 听力 ${q.n}. ${q.stem}` }) : Object.assign(base, { type: "multiple-choice", prompt: plain(g), promptZh: `IBT 阅读 ${q.n}. ${q.stem}` }); };
  const src = window.KJ_EXTRA_EXERCISE_SOURCES, prev = src["zone-topik"];
  src["zone-topik"] = () => prev().concat(PAPERS.flatMap(p => ["listening", "reading"].flatMap(sec => flat(p, sec).map(x => toEx(p, sec, x)))));

  kjRegisterRoute("kj-ibt", params => {
    params = params || {}; stop();
    const a = S().ibt.active;
    if (params.tab === "exam" && a) return exam();
    if (params.tab === "result") return result(params.id);
    if (params.tab === "check" && paper(params.paper)) return check(params);
    return home();
  });
  let ticker = null; const stop = () => { clearInterval(ticker); ticker = null; if (window.speechSynthesis) speechSynthesis.cancel(); };

  function home() {
    const body = kjScreen("kj-ibt", "TOPIK II IBT", "机考练习（原创非官方题）", "TOPIK 备考中心", () => kjOpen("kj-topik", { tab: "home", resume: false }));
    kjSavePos("kj-ibt");
    const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", "官方公布的结构"));
    C.sections.forEach(s => c.appendChild(kjEl("div", "", `${s.label}：${s.count} 题，${s.minutes} 分钟`)));
    c.appendChild(kjEl("div", "", "合计 63 题，125 分钟，满分 600"));
    c.appendChild(kjEl("div", "kj-sub", "等级线：" + C.verified.II.levels.map(([l, lo, hi]) => `${l} 级 ${lo}–${hi}`).join(" · ")));
    c.appendChild(kjEl("div", "kj-note", C.checkedNote)); body.appendChild(c);
    const a = S().ibt.active;
    if (a) body.appendChild(kjBtn("⏯ 继续没交卷的 IBT 练习（时间一直在走）", "kj-btn", () => kjOpen("kj-ibt", { tab: "exam" })));
    PAPERS.forEach(p => { const k = kjEl("div", "kj-card"); k.appendChild(kjEl("div", "kj-h2", p.title)); k.appendChild(kjEl("div", "kj-sub", "原创非官方。题型分布和难度排列由本站安排。听力是合成语音。")); const r = kjEl("div", "kj-row"); r.appendChild(kjBtn("完整练习 125 分钟", "kj-btn", () => kjOpen("kj-ibt", { tab: "check", paper: p.id, mode: "full" }))); C.sections.forEach(s => r.appendChild(kjBtn(`只做${s.label.split(" ")[0]} ${s.minutes} 分钟`, "kj-btn kj-btn-ghost", () => kjOpen("kj-ibt", { tab: "check", paper: p.id, mode: s.id })))); k.appendChild(r); body.appendChild(k); });
    const h = S().ibt.history; const hc = kjEl("div", "kj-card"); hc.appendChild(kjEl("div", "kj-h2", "练习记录")); if (!h.length) hc.appendChild(kjEl("div", "kj-sub", "还没有交卷记录。"));
    h.slice(-15).reverse().forEach(x => hc.appendChild(kjBtn(`${x.date} · ${x.title} · ${line(x)}`, "kj-link", () => kjOpen("kj-ibt", { tab: "result", id: x.id })))); body.appendChild(hc);
  }
  const line = h => h.sections.map(s => (s === "writing" ? "写作待自评" : `${SEC(s).label.split(" ")[0]} ${h.score[s]}/${SEC(s).count}`)).join(" · ");

  /* 开考前：试声音、试韩文输入 */
  function check(pr) {
    const p = paper(pr.paper), secs = pr.mode === "full" ? C.sections.map(s => s.id) : [pr.mode];
    const body = kjScreen("kj-ibt", "시험 준비", "开始前的检查", "IBT 首页", () => kjOpen("kj-ibt"));
    if (secs.includes("listening")) { const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", "声音")); const d = kjEl("div", "", "点一下，确认听得到韩语。"); d.appendChild(makeSpeakButton("안녕하세요. 소리가 잘 들리십니까?")); c.appendChild(d); if (!pickKoreanVoice()) c.appendChild(kjEl("div", "kj-wrong-sent", "这台设备没有韩语语音。考试里可以改看原文，但那就不算听力练习了。")); body.appendChild(c); }
    if (secs.includes("writing")) { const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", "韩文输入")); c.appendChild(kjEl("div", "", "请用键盘输入：저는 한국어를 공부합니다.")); const i = document.createElement("input"); i.className = "kj-input"; i.lang = "ko"; const o = kjEl("div", "kj-sub", ""); i.addEventListener("input", () => { o.textContent = i.value.trim().replace(/\.$/, "") === "저는 한국어를 공부합니다" ? "✓ 输入正常" : /[ㄱ-ㅎ가-힣]/.test(i.value) ? "正在输入韩文……" : i.value ? "现在不是韩文键盘。Windows 可以按右 Alt 切换。" : ""; }); c.appendChild(i); c.appendChild(o); body.appendChild(c); }
    const n = kjEl("div", "kj-note"); setRichText(n, "开始后：\n· 每科单独计时，时间到自动交这一科。\n· 交了这一科就不能回去改。\n· 每段听力只能播放一次。这是本站的规则，官方页面没有写播放次数。\n· 刷新或离开后可以继续，但时间不会停。"); body.appendChild(n);
    body.appendChild(kjBtn("开始计时", "check-btn", () => {
      const s = S(); if (s.ibt.active && !confirm("还有一场没交卷的 IBT 练习。开始新的会放弃那一场。确定吗？")) return;
      s.ibt.active = { id: "ibt-" + Date.now(), paper: p.id, mode: pr.mode, sections: secs, idx: 0, pos: 0, ans: {}, flag: {}, plays: {}, writing: {}, endsAt: null, startedAt: Date.now(), auto: [] }; W(s); kjOpen("kj-ibt", { tab: "exam" });
    }));
  }

  function exam() {
    stop(); const s0 = S(), a = s0.ibt.active; if (!a) return kjOpen("kj-ibt");
    const p = paper(a.paper); if (!p) { s0.ibt.active = null; W(s0); return kjOpen("kj-ibt"); }
    const secId = a.sections[a.idx], sec = SEC(secId);
    if (!a.endsAt) { a.endsAt = Date.now() + sec.minutes * 60000; W(s0); }
    if (Date.now() >= a.endsAt) return finish(a.id, a.idx, true);
    const save = () => { const s = S(); if (!s.ibt.active || s.ibt.active.id !== a.id || s.ibt.active.idx !== a.idx) return false; s.ibt.active = a; W(s); return true; };
    const body = kjScreen("kj-ibt", sec.label, `${p.title}（${a.idx + 1}/${a.sections.length}）`, "暂离（时间照走）", () => kjOpen("kj-ibt"));
    KJ_EXAM_MODE = true; kjSavePos("kj-ibt", { tab: "exam" });
    const bar = kjEl("div", "kj-ibt-bar"); const timer = kjEl("div", "kj-timer"); timer.setAttribute("role", "timer"); bar.appendChild(timer); body.appendChild(bar);
    const main = kjEl("div", "kj-ibt-main"); body.appendChild(main);
    const scr = document.getElementById("screen-kj-ibt"), myIdx = a.idx;
    const tick = () => {
      const left = Math.max(0, a.endsAt - Date.now());
      timer.textContent = `${String(Math.floor(left / 60000)).padStart(2, "0")}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")}`; timer.classList.toggle("is-low", left < 300000);
      if (!scr.classList.contains("is-active")) { stop(); return; }
      if (left <= 0) finish(a.id, myIdx, true);
    };
    const units = secId === "writing" ? p.writing : p[secId]; a.pos = Math.min(a.pos || 0, units.length - 1);
    const answered = i => (secId === "writing" ? Object.keys(a.writing).some(k => k.startsWith(units[i].n + "-") && a.writing[k].trim()) : units[i].qs.every(q => a.ans[`${secId}-${q.n}`] != null));
    const nav = kjEl("div", "kj-ibt-nav"); body.appendChild(nav);
    function drawNav() { nav.innerHTML = ""; units.forEach((u, i) => { const lab = secId === "writing" ? String(u.n) : u.qs.map(q => q.n).join("·"); const b = kjBtn(lab, "kj-ibt-dot" + (i === a.pos ? " is-cur" : "") + (answered(i) ? " is-done" : "") + (a.flag[secId + i] ? " is-flag" : ""), () => go(i)); b.setAttribute("aria-label", `第 ${lab} 题，${answered(i) ? "已答" : "未答"}${a.flag[secId + i] ? "，已标记" : ""}`); nav.appendChild(b); }); }
    function go(i) { if (window.speechSynthesis) speechSynthesis.cancel(); a.pos = i; save(); draw(); window.scrollTo(0, 0); }
    function draw() {
      main.innerHTML = ""; const u = units[a.pos]; const c = kjEl("div", "kj-card"); main.appendChild(c);
      if (secId === "writing") writing(c, u, a, save, drawNav);
      else {
        if (secId === "listening") {
          const k = "g" + u.gi, b = kjBtn(a.plays[k] ? "已经播放过" : "▶ 播放（一次）", "kj-btn", () => { if (a.plays[k]) return; a.plays[k] = 1; if (!save()) return; b.disabled = true; b.textContent = "播放中……"; play(spoken(u), () => { b.textContent = "播放完了"; }); }); b.disabled = !!a.plays[k]; c.appendChild(b);
          if (!pickKoreanVoice()) c.appendChild(kjBtn("没有韩语语音：改看原文", "kj-link", e => { a.textFallback = true; save(); e.currentTarget.replaceWith(kjEl("div", "kj-ko kj-pre", plain(u))); }));
        } else c.appendChild(kjEl("div", "kj-ko kj-passage kj-pre", plain(u)));
        u.qs.forEach(q => {
          const key = `${secId}-${q.n}`; const box = kjEl("div", "exercise-box"); box.appendChild(kjEl("div", "exercise-prompt", `${q.n}. ${q.stem}`)); const o = kjEl("div", "mc-options");
          q.opts.forEach((t, i) => { const b = kjBtn(`${"①②③④"[i]} ${t}`, "mc-option" + (a.ans[key] === i ? " is-picked" : ""), () => { a.ans[key] = i; if (!save()) return; [...o.children].forEach(x => { x.classList.remove("is-picked"); x.setAttribute("aria-pressed", "false"); }); b.classList.add("is-picked"); b.setAttribute("aria-pressed", "true"); drawNav(); }); b.setAttribute("aria-pressed", String(a.ans[key] === i)); o.appendChild(b); });
          box.appendChild(o); c.appendChild(box);
        });
      }
      const r = kjEl("div", "kj-row kj-ibt-foot");
      const pv = kjBtn("← 上一题", "kj-btn kj-btn-ghost", () => go(a.pos - 1)); pv.disabled = !a.pos; r.appendChild(pv);
      const fl = kjBtn(a.flag[secId + a.pos] ? "取消标记" : "标记，回头再看", "kj-link", () => { const k = secId + a.pos; if (a.flag[k]) delete a.flag[k]; else a.flag[k] = 1; save(); fl.textContent = a.flag[k] ? "取消标记" : "标记，回头再看"; drawNav(); }); r.appendChild(fl);
      if (a.pos < units.length - 1) r.appendChild(kjBtn("下一题 →", "kj-btn", () => go(a.pos + 1)));
      else r.appendChild(kjBtn(a.idx + 1 < a.sections.length ? "交这一科" : "交卷", "check-btn", ask));
      main.appendChild(r); drawNav();
    }
    function ask() { const left = units.filter((_, i) => !answered(i)).length; if (confirm((left ? `还有 ${left} 组没答完。` : "") + "交了就不能回来改。确定吗？")) finish(a.id, myIdx, false); }
    body.appendChild(kjBtn(a.idx + 1 < a.sections.length ? "提前交这一科" : "提前交卷", "kj-link", ask));
    draw(); tick(); ticker = setInterval(tick, 500);
  }
  function play(lines, done) {
    if (!window.speechSynthesis) return done(); speechSynthesis.cancel(); let i = 0;
    const next = () => { if (i >= lines.length) return done(); const u = new SpeechSynthesisUtterance(lines[i++]); u.lang = "ko-KR"; u.rate = 0.95; const v = pickKoreanVoice(); if (v) u.voice = v; u.onend = () => setTimeout(next, 450); u.onerror = done; speechSynthesis.speak(u); }; next();
  }
  const count = t => [...String(t || "").replace(/\r?\n/g, "")].length;
  function writing(c, w, a, save, nav) {
    c.appendChild(kjEl("div", "kj-h2", `${w.n}. ${w.title}`)); c.appendChild(kjEl("div", "kj-ko kj-passage kj-pre", w.prompt));
    const store = (k, v) => { a.writing[k] = v; save(); nav(); };
    if (w.kind === "blank") ["㉠", "㉡"].forEach((m, i) => { const l = document.createElement("label"); l.className = "kj-au-field"; l.appendChild(kjEl("span", "", m)); const inp = document.createElement("input"); inp.className = "kj-input"; inp.lang = "ko"; inp.autocomplete = "off"; inp.value = a.writing[`${w.n}-${i}`] || ""; inp.addEventListener("input", () => store(`${w.n}-${i}`, inp.value)); l.appendChild(inp); c.appendChild(l); });
    else { const ta = document.createElement("textarea"); ta.className = "kj-textarea"; ta.rows = w.kind === "essay" ? 14 : 7; ta.lang = "ko"; ta.spellcheck = false; ta.value = a.writing[w.n + "-0"] || ""; const o = kjEl("div", "kj-sub"); const up = () => { o.textContent = `${count(ta.value)} 字（含空格）　要求 ${w.range[0]}–${w.range[1]}`; }; ta.addEventListener("input", () => { store(w.n + "-0", ta.value); up(); }); up(); c.appendChild(ta); c.appendChild(o); }
  }
  /* 只有当前这一场、这一科能交；重复触发不会多交一科 */
  function finish(id, idx, auto) {
    stop(); const s = S(), a = s.ibt.active; if (!a || a.id !== id || a.idx !== idx) return;
    if (auto) a.auto.push(a.sections[idx]);
    if (idx + 1 < a.sections.length) { a.idx++; a.pos = 0; a.endsAt = null; W(s); if (auto) showToast("时间到，这一科已自动交。"); return exam(); }
    const p = paper(a.paper), score = {}, wrong = [], types = {};
    a.sections.filter(x => x !== "writing").forEach(sec => { score[sec] = 0; flat(p, sec).forEach(({ q }) => { const got = a.ans[`${sec}-${q.n}`], ok = got === q.ans; const t = types[sec + ":" + q.type] = types[sec + ":" + q.type] || [0, 0]; t[1]++; if (ok) { score[sec]++; t[0]++; } else wrong.push({ sec, n: q.n, got: got == null ? null : got }); }); });
    s.ibt.history.push({ id: a.id, date: kjToday(), paper: p.id, title: p.title, mode: a.mode, sections: a.sections, score, wrong, types, writing: a.writing, auto: a.auto, textFallback: !!a.textFallback, minutes: Math.round((Date.now() - a.startedAt) / 60000) });
    s.ibt.active = null; W(s); KJ_EXAM_MODE = false;
    a.sections.filter(x => x !== "writing").forEach(sec => flat(p, sec).forEach(x => recordAnswerResult("zone-topik", `zone-topik::${p.id}::${p.id}-${sec}-${x.q.n}`, sec === "listening" ? "listening-choice" : "multiple-choice", a.ans[`${sec}-${x.q.n}`] === x.q.ans)));
    if (auto) showToast("时间到，已自动交卷。"); kjOpen("kj-ibt", { tab: "result", id });
  }
  function result(id) {
    const h = S().ibt.history.find(x => x.id === id), p = h && paper(h.paper); if (!p) return kjOpen("kj-ibt");
    const body = kjScreen("kj-ibt", "결과", `${h.title} · ${h.date}`, "IBT 首页", () => kjOpen("kj-ibt")); kjSavePos("kj-ibt", { tab: "result", id });
    const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", line(h))); c.appendChild(kjEl("div", "kj-sub", "只显示正确题数。官方页面没有写每题分值和换算方法，所以不换算 600 分，也不判等级。"));
    if (h.auto.length) c.appendChild(kjEl("div", "kj-note", "时间到自动交的科目：" + h.auto.map(x => SEC(x).label).join("、"))); if (h.textFallback) c.appendChild(kjEl("div", "kj-note", "听力有部分改看了原文，听力结果不能代表听力水平。"));
    Object.entries(h.types).forEach(([k, [ok, n]]) => { const [sec, t] = k.split(":"); c.appendChild(kjEl("div", "kj-sub", `${sec === "listening" ? "听力" : "阅读"} · ${TYPE[t]}：${ok}/${n}`)); }); body.appendChild(c);
    h.sections.filter(x => x !== "writing").forEach(sec => { body.appendChild(kjEl("div", "kj-h2", SEC(sec).label + " 逐题解析")); p[sec].forEach(g => { const d = document.createElement("details"); d.className = "kj-card"; const bad = g.qs.filter(q => h.wrong.some(w => w.sec === sec && w.n === q.n)); d.appendChild(Object.assign(document.createElement("summary"), { textContent: `${g.qs.map(q => q.n).join("、")}　${bad.length ? "❌ 错 " + bad.map(q => q.n).join("、") : "✓"}` }));
      const m = kjEl("div", "kj-ko kj-pre", plain(g)); if (sec === "listening") m.appendChild(makeSpeakButton(spoken(g).join(" "))); d.appendChild(m); d.appendChild(kjEl("div", "kj-sub", g.zh));
      g.qs.forEach(q => { const w = h.wrong.find(x => x.sec === sec && x.n === q.n); d.appendChild(kjEl("div", "exercise-prompt", `${q.n}. ${q.stem}`)); d.appendChild(kjEl("div", "", `${w ? "你选：" + (w.got == null ? "没答" : q.opts[w.got]) + "\n" : ""}正确：${q.opts[q.ans]}`)); d.appendChild(kjEl("div", "kj-note", q.ex)); }); body.appendChild(d); }); });
    if (h.sections.includes("writing")) { body.appendChild(kjEl("div", "kj-h2", "写作：你的答案和参考")); p.writing.forEach(w => { const c2 = kjEl("div", "kj-card"); c2.appendChild(kjEl("div", "kj-ko kj-pre", w.prompt)); const mine = w.kind === "blank" ? `㉠ ${h.writing[w.n + "-0"] || "（空）"}\n㉡ ${h.writing[w.n + "-1"] || "（空）"}` : h.writing[w.n + "-0"] || "（空）"; c2.appendChild(kjEl("div", "kj-sub", "你的答案" + (w.range ? `（${count(h.writing[w.n + "-0"])} 字）` : ""))); const m = document.createElement("div"); m.className = "kj-ko kj-pre"; m.textContent = mine; c2.appendChild(m); w.models.forEach(([l, t, y]) => { c2.appendChild(kjEl("div", "kj-sub", l)); c2.appendChild(kjEl("div", "kj-ko kj-pre", t)); c2.appendChild(kjEl("div", "kj-note", y)); }); c2.appendChild(kjEl("div", "kj-sub", "自己核对：① 每个问题都回答了吗 ② 段落顺序清楚吗 ③ 全文是 -다 体吗（补句题跟着原文语体）④ 字数够吗")); body.appendChild(c2); }); }
  }
})();
