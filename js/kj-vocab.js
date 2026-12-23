/* =====================================================================
   kj-vocab.js — 第二次审核 ⑥：词汇库
   · 数据：全部 233 节课 learn.vocabulary（含敬语、职场） + KJ_VOCAB_EXTRA（编者手写补充），按「第一次出现的级别」去重
   · 统计：每级新增 / 累计 / 项目目标 / 差额（如实显示差额，不用凑数）
   · 查词：搜索、按级别筛选、来源课程、例句、变化形查询
     变化形由 kj-morph.js 按人工列出的不规则词表生成，不适用的形式写明原因；反查时多个候选全部列出。
   · 练习 5 种：听写 / 中→韩回想 / 听音选义 / 造句（自评，不打分）/ 间隔复习（盒子法）
   · 进度存 kj_vocab_v1（已加入备份键）。
   ===================================================================== */
(function () {
  const STORE = "kj_vocab_v1";
  if (typeof BACKUP_STORAGE_KEYS !== "undefined" && !BACKUP_STORAGE_KEYS.includes(STORE)) BACKUP_STORAGE_KEYS.push(STORE);
  const LV = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];
  const TARGET = { A0: 150, A1: 500, A2: 1200, B1: 2200, B2: 3500, C1: 5000, C2: 6500 };
  const BOX_DAYS = [0, 1, 3, 7, 14, 30];
  const read = () => { try { return JSON.parse(localStorage.getItem(STORE) || "{}") || {}; } catch (e) { return {}; } };
  const write = (o) => { try { localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {} };
  const norm = (s) => String(s || "").replace(/[\s.?!,·]/g, "");

  /* 课程来源＝全部 LESSONS（233 节），不再只读 A0–C2 主线；敬语、职场专区按难度并入级别 */
  const ZONE_LV = { HON: "A2", BIZ: "B1" };
  function lessonLevel(l) { const p = l.id.split("-")[0].toUpperCase(); return ZONE_LV[p] || (LV.includes(p) ? p : LV.includes(String(l.level).toUpperCase()) ? String(l.level).toUpperCase() : "B1"); }
  const ord = (lv) => { const i = LV.indexOf(lv); return i < 0 ? 99 : i; };
  const strip = (z) => String(z || "").replace(/\*\*/g, "").trim();
  let DB = null, BYID = null;
  /* 词义 ID：第 1 个词义＝韩文本身（旧记录直接可用），之后为「韩文#2」「韩文#3」 */
  function sensesFor(ko, zh, pos) {
    const S = (window.KJ_VOCAB_SENSES || {})[ko]; if (!S) return [{ id: ko, n: 1 }];
    const hit = S.map((s, i) => ({ id: i ? ko + "#" + (i + 1) : ko, n: i + 1, def: s })).filter(x => new RegExp(x.def[3]).test(zh || ""));
    return hit.length ? hit : [{ id: ko, n: 1, def: S[0] }];
  }
  function buildDB() {
    if (DB) return DB;
    const map = new Map(), META = window.KJ_VOCAB_META || {}, FORMS = window.KJ_VOCAB_FORMS || {}, EX = window.KJ_VOCAB_EX || {};
    const put = (raw) => {
      let ko = strip(raw.ko).replace(/\s+/g, " "); if (ko === "덜어 내다") ko = "덜어내다"; /* 只差空格，合并 */ if (!/[\uac00-\ud7a3]/.test(ko)) return;
      sensesFor(ko, raw.zh, raw.pos).forEach(sn => {
        let e = map.get(sn.id);
        if (!e) {
          const m = META[ko] || {};
          e = { id: sn.id, ko, sense: sn.n, zh: sn.def ? sn.def[1] : strip(raw.zh), en: sn.def ? sn.def[2] : (raw.en || m.en || ""), pos: sn.def ? sn.def[0] : (m.pos || raw.pos || ""), level: raw.level, lessons: [], topics: [], glosses: [], ex: [], form: ko in FORMS, lemma: FORMS[ko] || "" };
          map.set(sn.id, e);
        }
        if (ord(raw.level) < ord(e.level)) e.level = raw.level;
        if (raw.lesson && !e.lessons.includes(raw.lesson)) e.lessons.push(raw.lesson);
        if (raw.topic && !e.topics.includes(raw.topic)) e.topics.push(raw.topic);
        const z = strip(raw.zh); if (z && z !== e.zh && !sn.def && !e.glosses.includes(z)) e.glosses.push(z);
        if (!e.rr && raw.rr) e.rr = raw.rr; if (!e.note && raw.note) e.note = raw.note; if (!e.colloc && raw.colloc) e.colloc = raw.colloc;
        (raw.ex || []).forEach(x => { if (!e.ex.some(y => y[0] === x[0])) e.ex.push(x); });
      });
    };
    Object.values(LESSONS).forEach(l => ((l.learn && l.learn.vocabulary) || []).forEach(w => {
      const x = w.example ? (typeof w.example === "string" ? [w.example, w.exampleZh || ""] : [w.example.ko, w.example.zh || ""]) : null;
      put({ ko: w.ko, zh: w.zh, rr: w.rr, note: w.note, ex: x && x[1] ? [x.concat(l.id)] : [], level: lessonLevel(l), lesson: l.id, topic: /^biz-/.test(l.id) ? "职场" : /^hon-/.test(l.id) ? "敬语" : "" }); }));
    (window.KJ_VOCAB_EXTRA || []).forEach(put);
    Object.entries(window.KJ_VOCAB_SENSES || {}).forEach(([ko, S]) => { const base = map.get(ko); if (!base) return; S.forEach((s, i) => { const id = i ? ko + "#" + (i + 1) : ko; if (!map.has(id)) map.set(id, { id, ko, sense: i + 1, zh: s[1], en: s[2], pos: s[0], level: ord(base.level) < 2 ? "A2" : base.level, lessons: [], topics: ["同形异义"], glosses: [], ex: [], form: false, lemma: "" }); }); });
    map.forEach(e => { if (!e.colloc && (window.KJ_VOCAB_COLLOC || {})[e.id]) e.colloc = window.KJ_VOCAB_COLLOC[e.id]; (EX[e.id] || []).forEach(x => { if (!e.ex.some(y => y[0] === x[0])) e.ex.push(x); }); });
    DB = [...map.values()].sort((a, b) => ord(a.level) - ord(b.level)); BYID = map;
    return DB;
  }
  window.kjVocabDB = buildDB; window.kjVocabById = (id) => { buildDB(); return BYID.get(id); };
  window.kjVocabReset = () => { DB = null; };
  /* 词汇量：只数真正的词条；活用形 / 完整句子 / 语法成分不计；同一韩文的不同词义只算 1 个词 */
  function stats() {
    const db = buildDB().filter(e => !e.form && e.sense === 1); const rows = []; let cum = 0;
    LV.forEach(lv => { const n = db.filter(e => e.level === lv).length; cum += n; rows.push({ lv, n, cum, target: TARGET[lv], gap: Math.max(0, TARGET[lv] - cum) }); });
    return { total: db.length, entries: DB.length, forms: DB.filter(e => e.form).length, extraSenses: DB.filter(e => e.sense > 1).length, rows, special: 0 };
  }
  window.kjVocabStats = stats;
  /* 内容完整度：和数量分开验收 */
  window.kjVocabQuality = function () {
    const db = buildDB().filter(e => !e.form); const c = (f) => db.filter(f).length;
    const vb = db.filter(e => /^[动形]/.test(e.pos)); const isWork = (x) => /^(biz|work)/.test(x[2] || "");
    return { total: db.length, zh: c(e => e.zh), en: c(e => e.en), pos: c(e => e.pos), pron: db.length, ex: c(e => e.ex.some(x => x[1])), ex2: vb.filter(e => e.ex.length > 1).length, lifeWork: vb.filter(e => e.ex.some(isWork) && e.ex.some(x => !isWork(x))).length, verbs: vb.length, conj: vb.filter(e => window.kjConjTable && kjConjTable(e)).length, colloc: c(e => e.colloc), lesson: c(e => e.lessons.length) };
  };

  /* ---------- 学习状态 ---------- */
  function stateOf(e, st) {
    const s = st.srs && st.srs[e.id], g = st.log && st.log[e.id];
    const weak = (g && g.n >= 2 && g.ok / g.n < 0.6) || (s && s.lapse > 0 && s.box <= 1);
    return { level: s && s.box >= 4 ? "熟练" : s || g ? "学习中" : "未学", weak: !!weak, fav: !!(st.fav && st.fav[e.id]) };
  }
  window.kjVocabState = (e) => stateOf(e, read());

  /* ---------- 页面 ---------- */
  const POS_NAME = { 名: "名词", 动: "动词", 形: "形容词", 副: "副词", 代: "代词", 数: "数词", 量: "量词 / 依存名词", 冠: "冠形词", 助: "助词", 感: "感叹词", 连: "接续副词", 表达: "固定搭配" };
  function conjEl(e) {
    const t = window.kjConjTable && kjConjTable(e); if (!t) return null;
    const w = kjEl("div", ""); w.appendChild(kjEl("div", "kj-note", "词干：" + t.stem + "-　·　" + t.note + "　·　" + (t.adj ? "形容词：不能用命令、提议、进行、意愿" : "动词")));
    let grp = "", tb;
    t.rows.forEach(r => {
      if (r.group !== grp) { grp = r.group; const d = kjEl("details", "kj-conj-group"); if (/^(现在|过去|将来)/.test(grp)) d.open = true; const sm = document.createElement("summary"); sm.textContent = grp; d.appendChild(sm); tb = document.createElement("table"); tb.className = "kj-scene-table"; const sc = kjEl("div", "kj-scene-wrap"); sc.appendChild(tb); d.appendChild(sc); w.appendChild(d); }
      const tr = document.createElement("tr"); tr.appendChild(kjEl("td", "", r.name)); const td = kjEl("td", r.ok ? "kj-ko" : "kj-sub", r.form); if (r.ok) td.appendChild(makeSpeakButton(r.form.replace(/（.*$/, ""))); tr.appendChild(td); tb.appendChild(tr);
    });
    return w;
  }
  function entryEl(e) {
    const d = kjEl("details", "kj-vocab-item");
    const sm = document.createElement("summary"); const st0 = stateOf(e, read());
    sm.appendChild(kjEl("span", "kj-ko", e.ko)); if (/#/.test(e.id)) sm.appendChild(kjEl("span", "kj-sub", " " + e.id.split("#")[1]));
    sm.appendChild(kjEl("span", "", "　" + e.zh)); sm.appendChild(kjEl("span", "kj-pill", e.level)); if (e.pos) sm.appendChild(kjEl("span", "kj-pill", e.pos)); if (st0.fav) sm.appendChild(kjEl("span", "", " ⭐")); if (st0.weak) sm.appendChild(kjEl("span", "kj-pill", "薄弱"));
    d.appendChild(sm);
    d.addEventListener("toggle", () => {
      if (!d.open || d.dataset.built) return; d.dataset.built = "1";
      const b = kjEl("div", "kj-vocab-detail"); const line = (t) => { const x = kjEl("div", ""); setRichText(x, t); b.appendChild(x); return x; };
      const top = kjEl("div", "kj-ko", e.ko); top.appendChild(makeSpeakButton(e.ko)); b.appendChild(top);
      line("发音：[" + kjPron(e.ko) + "]" + (e.rr ? "　" + e.rr : ""));
      line("中文：" + e.zh + (e.glosses.length ? "　（课程里的其他写法：" + e.glosses.join("；") + "）" : ""));
      if (e.en) line("English：" + e.en);
      line("词性：" + (POS_NAME[e.pos] || e.pos || "未标注") + "　·　原形：" + (e.lemma && e.lemma !== "語法" ? e.lemma : e.form ? "（语法成分 / 完整表达）" : e.ko) + "　·　等级：" + e.level);
      if (e.form) b.appendChild(kjEl("div", "kj-sub", "这是活用形、完整句子或语法成分，可以查，但不计入词汇量。"));
      const sib = buildDB().filter(x => x.ko === e.ko && x.id !== e.id); if (sib.length) line("⚠️ 同形异义：" + sib.map(x => x.ko + "（" + x.zh + "）").join("、"));
      if (e.colloc) line("常见搭配：" + e.colloc);
      const hon = kjHonOf(e.ko), hum = kjHumbleOf(e.ko); if (hon) line("敬语（尊敬主语）：" + hon); if (hum) line("谦让语（我对尊敬的人做）：" + hum);
      const sim = (window.KJ_VOCAB_SIMILAR || []).filter(g => g[0].includes(e.ko)); sim.forEach(g => line("相似词：" + g[0].join(" ↔ ") + "　" + g[1]));
      if (e.note) { const n = kjEl("div", "kj-note"); setRichText(n, "💡 " + e.note); b.appendChild(n); }
      if (e.ex.length) { b.appendChild(kjEl("div", "kj-sub", "例句")); e.ex.slice(0, 4).forEach(x => { const r = kjEl("div", "kj-vocab-ex"); const k = kjEl("div", "kj-ko", x[0]); k.appendChild(makeSpeakButton(x[0])); r.appendChild(k); if (x[1]) r.appendChild(kjEl("div", "kj-zh", x[1])); r.appendChild(kjEl("div", "kj-sub", (/^(biz|work)/.test(x[2] || "") ? "职场" : "生活") + (LESSONS[x[2]] ? " · 选自：" + LESSONS[x[2]].titleZh : ""))); const bd = kjBreakdownButton(x[0]); if (bd) r.appendChild(bd); b.appendChild(r); }); }
      else b.appendChild(kjEl("div", "kj-sub", "例句：暂缺（未收录，不自动编造）"));
      e.lessons.slice(0, 6).forEach(id => { if (LESSONS[id]) b.appendChild(kjBtn("🔗 " + LESSONS[id].titleZh, "kj-link", () => showLessonScreen(id))); });
      if (!e.lessons.length) b.appendChild(kjEl("div", "kj-sub", "来源：编者补充词库" + (e.topics.length ? "（" + e.topics.join("、") + "）" : "") + "，课程正文暂未出现"));
      const c = conjEl(e); if (c) { const cd = kjEl("details", ""); const cs = document.createElement("summary"); cs.textContent = "🔁 变化表（22 类）"; cd.appendChild(cs); cd.appendChild(c); b.appendChild(cd); }
      const st = read(); const row = kjEl("div", "kj-row");
      row.appendChild(kjBtn(st.srs && st.srs[e.id] ? "✅ 已在间隔复习中" : "➕ 加入间隔复习", "kj-chip", (ev) => { const s = read(); s.srs = s.srs || {}; if (!s.srs[e.id]) s.srs[e.id] = { box: 1, due: kjToday() }; write(s); ev.target.textContent = "✅ 已在间隔复习中"; }));
      row.appendChild(kjBtn(st.fav && st.fav[e.id] ? "⭐ 已收藏" : "☆ 收藏", "kj-chip", (ev) => { const s = read(); s.fav = s.fav || {}; if (s.fav[e.id]) delete s.fav[e.id]; else s.fav[e.id] = kjToday(); write(s); ev.target.textContent = s.fav[e.id] ? "⭐ 已收藏" : "☆ 收藏"; }));
      b.appendChild(row); d.appendChild(b);
    });
    return d;
  }

  const PAGE = 60;
  kjRegisterRoute("kj-vocab", function (params) {
    const body = kjScreen("kj-vocab", "어휘 사전", "词汇库 · 浏览 · 变化形 · 反查原形 · 练习", "首页", () => showDashboard());
    const s = stats(), q0 = kjVocabQuality();
    const intro = kjEl("div", "zone-intro");
    setRichText(intro, "全部 " + Object.keys(LESSONS).length + " 节课（含敬语、职场）和编者补充词库合并后**去重 " + s.total + " 个词**。另有 " + s.forms + " 条活用形 / 完整句子和 " + s.extraSenses + " 个同形异义的额外词义，可以查但不算进词汇量。目标是本项目自定的累计词汇量，**差额如实显示**。");
    body.appendChild(intro);
    const t = document.createElement("table"); t.className = "kj-scene-table";
    t.innerHTML = "<thead><tr><th>级别</th><th>本级新增</th><th>累计</th><th>项目目标（累计）</th><th>差额</th></tr></thead>";
    const tb = document.createElement("tbody");
    s.rows.forEach(r => { const tr = document.createElement("tr"); [r.lv, r.n, r.cum, r.target, r.gap ? "差 " + r.gap : "✅ 达到"].forEach(x => tr.appendChild(kjEl("td", "", String(x)))); tb.appendChild(tr); });
    t.appendChild(tb); const tw = kjEl("div", "kj-scene-wrap"); tw.appendChild(t); body.appendChild(tw);
    body.appendChild(kjEl("div", "kj-sub", "内容完整度（和数量分开看）：词性 " + q0.pos + "/" + q0.total + " · 英文 " + q0.en + "/" + q0.total + " · 带翻译例句 " + q0.ex + "/" + q0.total + " · 变化表 " + q0.conj + "/" + q0.verbs + " 个动词 / 形容词 · 同时有生活和职场例句 " + q0.lifeWork + "/" + q0.verbs + "。敬语课词汇按 A2、职场课按 B1 归级。"));

    /* 反查原形 */
    body.appendChild(kjEl("h3", "", "反查原形"));
    const rv = document.createElement("input"); rv.className = "kj-input"; rv.placeholder = "输入变化后的词，例如 들었어요、도와주세요、걸었어요"; rv.setAttribute("lang", "ko"); rv.setAttribute("aria-label", "反查原形");
    const ro = kjEl("div", "kj-vocab-rev"); body.appendChild(rv); body.appendChild(ro);
    const rev = () => {
      ro.innerHTML = ""; const w = rv.value.trim(); if (!w) return;
      const cs = kjReverse(w);
      if (!cs.length) { ro.appendChild(kjEl("div", "kj-sub", "没有找到可靠的原形（词库未收录，或输入不完整）。本页不猜测。")); return; }
      if (cs.length > 1) ro.appendChild(kjEl("div", "kj-note", "有 " + cs.length + " 个可能的原形，要看上下文决定："));
      cs.forEach(c => { const r = kjEl("div", "kj-card"); r.appendChild(kjEl("div", "", w + " → **" + c.base + "**（" + c.zh + "）" + (/^[动形]/.test(c.pos) ? "　" + (c.pos[0] === "动" ? "动词" : "形容词") : ""))); r.appendChild(kjEl("div", "kj-sub", "拆开：" + [c.base.replace(/다$/, "-")].concat(c.parts.map(p => p.t + "（" + p.zh + "）")).join(" ＋ "))); if (c.hint) r.appendChild(kjEl("div", "kj-sub", "什么时候是它：" + c.hint)); const e = c.id && BYID.get(c.id); if (e) r.appendChild(entryEl(e)); ro.appendChild(r); });
    };
    rv.addEventListener("input", (ev) => { if (!ev.isComposing) rev(); }); rv.addEventListener("compositionend", rev);

    /* 练习入口 */
    const pr = kjEl("div", "kj-row");
    let lvSel = params.lv || "A1";
    const sel = document.createElement("select"); sel.className = "kj-input"; sel.setAttribute("aria-label", "练习范围");
    LV.concat(["全部", "收藏", "薄弱"]).forEach(lv => { const o = document.createElement("option"); o.value = lv; o.textContent = lv === "全部" ? "全部级别" : lv === "收藏" || lv === "薄弱" ? "只练" + lv : lv + " 及以下"; if (lv === lvSel) o.selected = true; sel.appendChild(o); });
    sel.addEventListener("change", () => { lvSel = sel.value; });
    pr.appendChild(kjEl("span", "", "练习范围：")); pr.appendChild(sel);
    [["🎧 听写", "dict"], ["🀄 中→韩回想", "recall"], ["👂 听音选义", "pick"], ["✍️ 造句", "make"], ["🔁 间隔复习", "srs"]].forEach(([n, m]) => pr.appendChild(kjBtn(n, "kj-chip", () => kjOpen("kj-vocab-drill", { mode: m, lv: lvSel }))));
    body.appendChild(kjEl("h3", "", "练习")); body.appendChild(pr);
    const due = Object.values((read().srs) || {}).filter(c => c.due <= kjToday()).length;
    body.appendChild(kjEl("div", "kj-sub", "间隔复习：已加入 " + Object.keys(read().srs || {}).length + " 个，今天到期 " + due + " 个。听写和听音选义用的是浏览器合成语音（TTS），不是真人录音。"));

    /* 浏览 */
    body.appendChild(kjEl("h3", "", "浏览全部词汇"));
    const st = read(), F = Object.assign({ q: "", lv: "全部", tp: "全部", pos: "全部", ms: "全部" }, params.f || {});
    const q = document.createElement("input"); q.className = "kj-input"; q.placeholder = "搜索韩语、中文或英文…"; q.setAttribute("aria-label", "搜索词汇"); q.value = F.q;
    const mk = (key, label, opts) => { const x = document.createElement("select"); x.className = "kj-input"; x.setAttribute("aria-label", label); ["全部"].concat(opts).forEach(o => { const [v, n] = Array.isArray(o) ? o : [o, o]; const el = document.createElement("option"); el.value = v; el.textContent = v === "全部" ? label + "：全部" : n; if (v === F[key]) el.selected = true; x.appendChild(el); }); x.addEventListener("change", () => { F[key] = x.value; draw(); }); return x; };
    const topics = [...new Set(buildDB().flatMap(e => e.topics))].filter(Boolean);
    const row = kjEl("div", "kj-row"); row.appendChild(q);
    row.appendChild(mk("lv", "等级", LV)); row.appendChild(mk("tp", "主题", topics)); row.appendChild(mk("pos", "词性", Object.entries(POS_NAME))); row.appendChild(mk("ms", "掌握", ["未学", "学习中", "熟练", ["fav", "⭐ 收藏"], ["weak", "薄弱"]]));
    body.appendChild(row);
    const info = kjEl("div", "kj-sub"), list = kjEl("div", ""), more = kjEl("div", "kj-row"); info.setAttribute("aria-live", "polite"); [info, list, more].forEach(x => body.appendChild(x));
    let res = [], shown = 0;
    const addPage = (n) => { res.slice(shown, shown + n).forEach(e => list.appendChild(entryEl(e))); shown = Math.min(res.length, shown + n); info.textContent = "共 " + res.length + " 条，已显示 " + shown + " 条"; more.innerHTML = ""; if (shown < res.length) { more.appendChild(kjBtn("加载更多（还有 " + (res.length - shown) + " 条）", "check-btn", () => addPage(PAGE))); more.appendChild(kjBtn("加载 500 条", "kj-chip", () => addPage(500))); } };
    const draw = () => {
      const qq = q.value.trim().toLowerCase(); F.q = q.value; const cur = read(); shown = 0; list.innerHTML = "";
      res = buildDB().filter(e => (F.lv === "全部" || e.level === F.lv) && (F.tp === "全部" || e.topics.includes(F.tp)) && (F.pos === "全部" || e.pos === F.pos) && (!qq || e.ko.includes(qq) || e.zh.includes(qq) || (e.en || "").toLowerCase().includes(qq)));
      if (F.ms !== "全部") res = res.filter(e => { const x = stateOf(e, cur); return F.ms === "fav" ? x.fav : F.ms === "weak" ? x.weak : x.level === F.ms; });
      addPage(PAGE);
    };
    let tm; q.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(draw, 150); }); draw();
  });
  /* 反查：两个词连写（도와주세요 = 돕다 + 주다）也能拆 */
  const HINT = { "걷다|": "说「走路」时（길을 걸었어요）", "걸다|": "说「挂」「打（电话）」「搭话」时（전화를 걸었어요、옷을 걸었어요）", "묻다|ㄷ": "说「问」时（길을 물었어요）", "묻다|": "说「沾上 / 埋」时（옷에 커피가 묻었어요）", "듣다|": "说「听」时（음악을 들었어요）", "들다|": "说「拿、举」或「花（钱）」「生病」时（가방을 들었어요、돈이 들었어요）" };
  window.kjReverse = function (w) {
    let c = kjLemmas(w).filter(x => /^[动形]/.test(x.pos) || !x.parts.length || x.parts.length); const seen = new Set();
    {
      
      for (let i = w.length - 1; i > 0; i--) { const a = w.slice(0, i).trim(), b = w.slice(i).trim(); const A = kjAnalyse(a).filter(x => /^动/.test(x.pos) && x.parts.length === 1 && x.parts[0].t === "-아/어"); const B = kjAnalyse(b).filter(x => /^(주다|드리다|보다|버리다|놓다|두다|오다|가다|있다|내다)$/.test(x.base)); if (A.length && B.length) c = c.concat(A.map(x => Object.assign({}, x, { parts: x.parts.concat([{ t: B[0].base, zh: { 주다: "为别人做 / 请帮我……", 드리다: "为尊敬的人做", 보다: "试试", 버리다: "……掉、完", 놓다: "事先做好", 두다: "做好并保持", 오다: "……来 / 一直……到现在", 가다: "……去 / 继续……下去", 있다: "保持状态", 내다: "做出来、做到底" }[B[0].base] || "" }], B[0].parts) }))); }
    }
    return c.filter(x => { const k = x.base + x.zh; if (seen.has(k)) return false; seen.add(k); return true; }).map(x => Object.assign(x, { hint: HINT[x.base + "|" + (x.irr || "")] || HINT[x.base + "|"] || "" }));
  };

  /* ---------- 练习 ---------- */
  function pool(lv) {
    const db = buildDB().filter(e => !e.form);
    if (lv === "全部") return db.filter(e => e.zh);
    if (lv === "收藏" || lv === "薄弱") { const st = read(); return db.filter(e => { const x = stateOf(e, st); return lv === "收藏" ? x.fav : x.weak; }); }
    const max = LV.indexOf(lv);
    return db.filter(e => e.zh && LV.indexOf(e.level) >= 0 && LV.indexOf(e.level) <= max);
  }
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const plainZh = (z) => String(z || "").replace(/\*\*/g, "");
  function logResult(ko, ok) { const s = read(); s.log = s.log || {}; const r = s.log[ko] || { n: 0, ok: 0 }; r.n++; if (ok) r.ok++; r.last = kjToday(); s.log[ko] = r; write(s); }

  kjRegisterRoute("kj-vocab-drill", function (params) {
    const mode = params.mode || "recall"; const lv = params.lv || "A1";
    const NAMES = { dict: "听写", recall: "中→韩回想", pick: "听音选义", make: "造句", srs: "间隔复习" };
    const body = kjScreen("kj-vocab-drill", "어휘 연습", NAMES[mode] + "（" + (lv === "全部" ? "全部级别" : lv + " 及以下") + "）", "词汇库", () => kjOpen("kj-vocab", { lv }));
    let items;
    if (mode === "srs") {
      const s = read(); const db = new Map(buildDB().map(e => [e.id, e]));
      items = Object.keys(s.srs || {}).filter(k => s.srs[k].due <= kjToday() && db.has(k)).map(k => db.get(k));
      if (!items.length) { body.appendChild(kjEl("div", "zone-intro", "今天没有到期的卡片。在词汇库里点「➕ 加入间隔复习」，或做完其他练习后把答错的词加进来。")); return; }
    } else {
      let p = pool(lv);
      if (mode === "dict") p = p.filter(e => e.ko.length <= 8);
      items = shuffle(p).slice(0, 10);
    }
    let i = 0, right = 0; const wrong = [];
    const area = kjEl("div", ""); body.appendChild(area);
    const next = () => { i++; if (i >= items.length) finish(); else show(); };
    function finish() {
      area.innerHTML = "";
      if (mode !== "make" && mode !== "srs") area.appendChild(kjEl("div", "zone-intro", `完成：${right} / ${items.length} 正确。`));
      else area.appendChild(kjEl("div", "zone-intro", "这一组完成。"));
      if (wrong.length) {
        area.appendChild(kjEl("div", "kj-sub", "答错的词：" + wrong.map(e => e.ko + "（" + plainZh(e.zh) + "）").join("、")));
        area.appendChild(kjBtn("➕ 把答错的词加入间隔复习", "kj-chip", (ev) => { const s = read(); s.srs = s.srs || {}; wrong.forEach(e => { const o = s.srs[e.id] || {}; s.srs[e.id] = { box: 1, due: kjToday(), lapse: (o.lapse || 0) + 1 }; }); write(s); ev.target.textContent = "✅ 已加入"; }));
      }
      area.appendChild(kjBtn("再来一组", "check-btn", () => kjOpen("kj-vocab-drill", params)));
    }
    function show() {
      const e = items[i]; area.innerHTML = "";
      area.appendChild(kjEl("div", "kj-sub", `第 ${i + 1} / ${items.length} 题`));
      const box = kjEl("div", "exercise-box"); area.appendChild(box);
      const fb = kjEl("div", "kj-note");
      /* 没有韩语语音（系统未安装 / 浏览器不支持）时，听写和听音选义提供阅读模式，不让练习卡死 */
      const noVoice = () => { try { return !("speechSynthesis" in window) || !pickKoreanVoice(); } catch (x) { return true; } };
      const readFallback = (p) => { if (!noVoice()) return; const n = kjEl("div", "kj-note", "⚠️ 没有检测到韩语语音（系统未安装或浏览器不支持），听不到声音时可以改为阅读模式。");
        n.appendChild(kjBtn("显示文字（阅读模式）", "kj-link", (ev) => { ev.target.replaceWith(kjEl("span", "kj-ko", "　" + e.ko)); })); p.appendChild(n); };
      const typeCheck = (prompt) => {
        const inp = document.createElement("input"); inp.className = "kj-input"; inp.setAttribute("lang", "ko"); inp.placeholder = "输入韩语";
        const btn = kjBtn("确认", "check-btn");
        const go = () => { if (btn.disabled) return; btn.disabled = true; const ok = norm(inp.value) === norm(e.ko); if (ok) right++; else wrong.push(e); logResult(e.id, ok);
          fb.textContent = (ok ? "✅ 正确：" : "❌ 正确答案：") + e.ko + "（" + plainZh(e.zh) + "）"; fb.appendChild(makeSpeakButton(e.ko)); box.appendChild(fb); box.appendChild(kjBtn("下一题", "check-btn", next)); };
        btn.addEventListener("click", go); inp.addEventListener("keydown", ev => { if (ev.key === "Enter" && !ev.isComposing) go(); });
        box.appendChild(prompt); box.appendChild(inp); box.appendChild(btn); setTimeout(() => inp.focus(), 0);
      };
      if (mode === "dict") {
        const p = kjEl("div", "exercise-prompt", "听发音，写出韩语（可以多听几次）："); p.appendChild(makeSpeakButton(e.ko)); readFallback(p); typeCheck(p);
        setTimeout(() => { try { speak(e.ko); } catch (x) {} }, 200);
      } else if (mode === "recall") {
        const p = kjEl("div", "exercise-prompt"); setRichText(p, "写出韩语：**" + plainZh(e.zh) + "**"); typeCheck(p);
      } else if (mode === "pick") {
        const p = kjEl("div", "exercise-prompt", "听发音，选出意思："); p.appendChild(makeSpeakButton(e.ko)); readFallback(p); box.appendChild(p);
        setTimeout(() => { try { speak(e.ko); } catch (x) {} }, 200);
        const others = shuffle(pool(lv).filter(x => x.ko !== e.ko && plainZh(x.zh) !== plainZh(e.zh))).slice(0, 3);
        const opts = shuffle([e].concat(others)); let done = false;
        opts.forEach(o => box.appendChild(kjBtn(plainZh(o.zh), "option-btn", (ev) => { if (done) return; done = true; const ok = o === e; if (ok) right++; else wrong.push(e); logResult(e.id, ok);
          ev.target.classList.add(ok ? "correct" : "incorrect"); fb.textContent = (ok ? "✅ " : "❌ ") + e.ko + " = " + plainZh(e.zh); box.appendChild(fb); box.appendChild(kjBtn("下一题", "check-btn", next)); })));
      } else if (mode === "make") {
        const p = kjEl("div", "exercise-prompt"); setRichText(p, "用这个词造一个句子：**" + e.ko + "**（" + plainZh(e.zh) + "）"); p.appendChild(makeSpeakButton(e.ko)); box.appendChild(p);
        const ta = document.createElement("textarea"); ta.className = "kj-input"; ta.rows = 2; ta.setAttribute("lang", "ko"); box.appendChild(ta);
        box.appendChild(kjBtn("写好了，自己检查", "check-btn", (ev) => { ev.target.disabled = true;
          const c = kjEl("div", "kj-note"); setRichText(c, "自评清单（不打分，没有 AI 判定）：\n☐ 句子里用了「" + e.ko + "」，意思和「" + plainZh(e.zh) + "」一致\n☐ 助词（은/는、이/가、을/를）用对了\n☐ 句尾有语尾，语体前后一致（都用 해요体 或都用 합쇼体）"); box.appendChild(c);
          if (e.ex.length) box.appendChild(kjEl("div", "kj-ko", "参考例句：" + e.ex[0][0]));
          box.appendChild(kjBtn("下一个", "check-btn", next)); }));
      } else if (mode === "srs") {
        const p = kjEl("div", "exercise-prompt kj-ko", e.ko); p.appendChild(makeSpeakButton(e.ko)); box.appendChild(p);
        box.appendChild(kjBtn("查看意思", "check-btn", (ev) => { ev.target.remove();
          const z = kjEl("div", ""); setRichText(z, plainZh(e.zh)); box.appendChild(z);
          const r = kjEl("div", "review-rating-row");
          [["again", "重来"], ["good", "记得"], ["easy", "很简单"]].forEach(([k, n]) => r.appendChild(kjBtn(n, "review-rating-btn " + k, () => {
            const s = read(); const c = s.srs[e.id] || { box: 1 }; if (k === "again") c.lapse = (c.lapse || 0) + 1; else if (c.box >= 2) c.lapse = 0;
            c.box = k === "again" ? 1 : Math.min(BOX_DAYS.length - 1, c.box + (k === "easy" ? 2 : 1));
            c.due = kjAddDays(BOX_DAYS[c.box]); s.srs[e.id] = c; write(s); logResult(e.id, k !== "again"); next(); })));
          box.appendChild(r); }));
      }
    }
    if (!items.length) { area.appendChild(kjEl("div", "zone-intro", "这个范围里没有可练习的词。")); return; }
    show();
  });
})();
