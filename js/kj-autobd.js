/* =====================================================================
   kj-autobd.js — 第三轮审核 01：规则分析（待核实）
   · 没有编者拆解的句子，用 kj-morph.js 给出「规则分析」，明确标注「待核实」，不计入已拆解。
   · 每个语节：能唯一匹配 → 直接列；多个候选 → 全部列出并说明要看上下文；词库没有 → 写「词库未收录」。
   · KJ_BD_REVIEWED：编者逐句看过规则分析、改掉错误候选后确认的句子，才升级为「已拆解」。
   ===================================================================== */
(function () {
  const PAT = [
    [/(고 싶)/, "-고 싶다：想……"], [/ㄹ 수 (있|없)/, "-(으)ㄹ 수 있다/없다：能 / 不能"], [/지 않/, "-지 않다：不……"], [/지 못하|지 못했/, "-지 못하다：没能……"], [/지 마/, "-지 말다：别……"], [/고 있/, "-고 있다：正在……"], [/아야 하|어야 하|해야 하|아야 돼|어야 돼|해야 돼|아야 합|어야 합|해야 합/, "-아/어야 하다：必须……"], [/면 안 [되돼됩]/, "-(으)면 안 되다：不可以……"], [/[아어해]도 [되돼됩]/, "-아/어도 되다：可以……"], [/ㄹ 것 같|ㄴ 것 같|는 것 같/, "-는 것 같다：好像……"], [/기 때문/, "-기 때문에：因为……"], [/ㄹ 거예요|ㄹ 겁니다|ㄹ 것입니다/, "-(으)ㄹ 거예요：将要 / 大概会"], [/ㄴ 적이/, "-(으)ㄴ 적이 있다：曾经……过"], [/기 전에/, "-기 전에：……之前"], [/ㄴ 후에|ㄴ 뒤에|ㄴ 다음에/, "-(으)ㄴ 후에：……之后"], [/는 동안/, "-는 동안：……期间"], [/ㄹ 때/, "-(으)ㄹ 때：……的时候"], [/기로 (하|했)/, "-기로 하다：决定……"], [/ㄴ 지 /, "-(으)ㄴ 지：……以来"], [/게 [되됐됩]/, "-게 되다：变得、结果……"], [/[아어해] (보|봤|봐|볼)/, "-아/어 보다：试试、……过"], [/[아어해] (주|줘|줬|드리|드렸|드릴)/, "-아/어 주다/드리다：为……做"], [/에 대해|에 대한/, "에 대해：关于……"], [/에 따라|에 따르/, "에 따라：根据……"], [/는 편/, "-는 편이다：算是比较……"], [/ㄹ 줄 (알|모)/, "-(으)ㄹ 줄 알다/모르다：会 / 以为"], [/면 [좋]/, "-(으)면 좋겠다：希望……"], [/기 (시작|위해|쉽|어렵|바랍)/, "-기 ～：名词化后接其他词"], [/[에를을] 비해/, "에 비해：与……相比"], [/뿐(만)? 아니라/, "뿐만 아니라：不仅……"], [/ㄹ 수밖에/, "-(으)ㄹ 수밖에 없다：只能……"], [/는 중/, "-는 중이다：正在……"], [/ㄴ 채/, "-(으)ㄴ 채：保持……状态"], [/바람에/, "-는 바람에：因为……（不好的结果）"], [/ㄹ 뻔/, "-(으)ㄹ 뻔하다：差点……"], [/[아어해] (버리|버렸)/, "-아/어 버리다：……掉了"], [/[아어해] (놓|놨)/, "-아/어 놓다：事先……好"], [/[아어해] (두|둬|뒀)/, "-아/어 두다：……好放着"]
  ];
  const J = (s) => s.normalize("NFD").replace(/\u11af /g, "\u11afㄹ ").replace(/\u11ab /g, "\u11abㄴ ").normalize("NFC").replace(/([\uac00-\ud7a3])ㄹ /g, "$1ㄹ ");
  function patterns(ko) { const n = ko.replace(/[.?!,"'“”‘’]/g, ""); const m = n.normalize("NFD").replace(/\u11af (?=\S)/g, "\u11af~ㄹ ").replace(/\u11ab (?=\S)/g, "\u11ab~ㄴ "); const t = m.normalize("NFC").replace(/~/g, ""); return PAT.filter(p => p[0].test(t) || p[0].test(n)).map(p => p[1]); }
  /* 세요 已经含有 시：显示时合成一个 -(으)세요，不写成「시 + 세요」 */
  const disp = ps => { const o = []; ps.forEach(p => { const q = o[o.length - 1]; if (q && q.t === "-(으)시-" && /^-세요?$/.test(p.t)) o[o.length - 1] = { t: "-(으)" + p.t.slice(1), zh: "请……（礼貌请求）；或尊敬做动作的人" }; else o.push(p); }); return o; };
  function pickText(a) { a = Object.assign({}, a, { parts: disp(a.parts) }); const verb = /^[动形]/.test(a.pos); const stem = a.base.replace(/다$/, ""); return (verb ? stem + "-" : a.base) + (a.parts.length ? " + " + a.parts.map(p => p.t).join(" + ") : ""); }
  const why = (a) => (a.parts.length ? disp(a.parts).map(p => p.t + "：" + p.zh).join("；") : (a.pos === "副" ? "副词，修饰后面的动作或状态" : "单独使用，没有加助词或语尾")) + (a.irr ? "；" + a.irr + " 不规则变化" : "");
  function info(ko, segs) {
    const l = segs[segs.length - 1] || {}, t = l.a || {}, n = ko.replace(/["'”’」)\s]+$/, "");
    const level = t.tag && /体|半语/.test(t.tag) ? t.tag : /(니다|니까|십시오|시다)[.?!~]*$/.test(n) ? "합쇼体" : /(요|죠)[.?!~]*$/.test(n) ? "해요体" : /다[.!]*$/.test(n) ? "书面体 -다" : "半语 / 省略句";
    /* 时态和敬语先看词形（人工改写过的语节没有 a），再看分析结果。收音编号：ㅆ 20，ㄹ 8 */
    const fin = c => { const k = c.charCodeAt(0) - 0xac00; return k >= 0 && k < 11172 ? k % 28 : -1; }, W = n.replace(/[.?!~…,]+$/, "").split(/\s+/).map(x => x.replace(/[^\uac00-\ud7a3]/g, "")), z = W[W.length - 1] || "", y = W[W.length - 2] || "", st = t.st || "";
    const isPast = x => [...x].some(c => fin(c) === 20 && !/[있겠밌]/.test(c)), geo = /^(거예요|거야|거죠|거지|거고|거니까|거라|거거든|거군|거네|거였|것이|것입|것은|것인|것으로|겁니)/.test(z), rieul = x => fin(x.slice(-1)) === 8 || /[았었했]을$/.test(x);
    const past = isPast(z) || (geo && rieul(y) && isPast(y)) || (/past/.test(st) && !geo), soft = /(모르|알)겠/.test(z), will = /겠/.test(z) || (geo && !isPast(z) && rieul(y)) || (/^같/.test(z) && /^것$/.test(y) && rieul(W[W.length - 3] || "")) || [...z].some((c, k) => fin(c) === 8 && /^(게요?|까요?|래요?|래|게)$/.test(z.slice(k + 1)));
    const tense = past && will ? "对过去的推测" : past ? "过去" : soft ? "现在（-겠- 让语气委婉）" : will ? "将来 / 推测 / 意愿" : "现在";
    const bs = x => String(x.base || ""), hon = segs.some(s => s.a ? (s.a.parts || []).some(p => /-\(으\)시-|세요|께서/.test(p.t)) || /^(계시다|드시다|주무시다|말씀하시다)$/.test(s.a.base) : /-\(으\)시-|-\(으\)세요|-\(으\)십|께서|(^| )(계시|드시|주무시|말씀하시)(다|- )/.test(bs(s))), hum = segs.some(s => s.a ? /(^|[^건엎두])드리다$|(뵙다|여쭙다|여쭤보다|모시다)$/.test(s.a.base) : /((^|[^건엎두])드리|뵙|여쭙|여쭤보|모시)(다|- )/.test(bs(s)) || /^드(리|려|렸|릴|린|립)/.test(String(s.t || "")) && !/^드리[우워웠]/.test(String(s.t || "")));
    return { level, tense, honor: hon && hum ? "尊敬主语 + 谦让" : hon ? "尊敬做动作的人（对方或第三人）" : hum ? "谦让：我对尊敬的对象做" : "没有额外抬高某人（礼貌由句尾决定）" };
  }
  /* 词库释义里给编者看的标注、自动拼出的「名词 ＋ 하다（做）」，在拆解里写成自然的意思 */
  const VZ = { 이야기하다: "说、聊天", 인사하다: "打招呼", 선물하다: "送（礼物）", 안내하다: "告知、引导", 소급하다: "追溯、补（发）", 식사하다: "用餐", 진행하다: "进行", 정산되다: "（被）结算" };
  const nice = a => VZ[a.base] || a.zh.replace(/（(动词原形|B2 已学)[^）]*）/g, "").replace(/ ＋ 되다（[^）]*）/, "（被……、变得……）").replace(/ ＋ 하다（做）/, "");
  window.kjSentenceInfo = info;
  window.kjPickKey = a => a.id + ">" + a.parts.map(x => x.t).join("+") + "|" + a.pos;
  /* picks: 每个语节选第几个候选（默认 0）；返回可直接渲染的拆解数据 */
  window.kjAutoBreakdown = function (ko, zh, picks, over, raw) {
    const toks = ko.split(/\s+/).filter(t => /[\uac00-\ud7a3A-Za-z0-9]/.test(t)); let miss = 0, amb = 0;
    const segs = toks.map((t, i) => {
      if (over && over[i]) { const [base, z, w] = over[i]; return { t, base, zh: z, why: w }; }
      const c = kjAnalyse(t); if (!c.length) { if (/^[^\uac00-\ud7a3]+$/.test(t)) return { t, base: "—", zh: t, why: "数字 / 外文" }; miss++; return { t, base: "—", zh: "（词库未收录）", why: "规则引擎没有可靠结果，不猜测", miss: true }; }
      const uniq = []; c.forEach(a => { if (!uniq.some(u => u.base === a.base && u.pos === a.pos && u.zh === a.zh && pickText(u) === pickText(a))) uniq.push(a); });
      /* 编者确认的选择按「词义 ID > 词形」登记；词库以后变大，候选顺序变了也不会错位 */
      let p = picks && picks[i] !== undefined ? picks[i] : null;
      if (typeof p === "string") { const k = uniq.findIndex(a => kjPickKey(a) === p); p = k < 0 ? null : k; }
      if (p === null && uniq.length > 1) { amb++; return { t, base: uniq.map(a => a.base).filter((x, k, r) => r.indexOf(x) === k).join(" / "), zh: uniq.map((a, k) => (k + 1) + ") " + a.zh).join("　"), why: "有 " + uniq.length + " 种可能，看上下文决定：" + uniq.map((a, k) => (k + 1) + ") " + pickText(a) + " — " + why(a)).join("　"), amb: uniq.length, a: uniq[0], all: uniq }; }
      const a = uniq[p || 0] || uniq[0]; return { t, base: pickText(a), zh: nice(a), why: why(a), a, all: uniq };
    });
    const out = { ko, zh: zh || "", segs, miss, amb, info: info(ko, segs), patterns: patterns(ko), auto: true }; return raw ? out : kjBdContext(out);
  };
  /* 面板：在原面板后追加 时态 / 语体 / 敬语方向 / 关联语法 / 发音 */
  const orig = kjBreakdownPanel;
  window.kjBreakdownPanel = function (bd) {
    const p = orig(bd);
    if ((bd.groups || []).length) { const gb = kjEl("div", "kj-bd-groups"); gb.appendChild(kjEl("div", "kj-sub", "先认整组，再看下面的单词：")); bd.groups.forEach(g => { const r = kjEl("div", "kj-bd-group"); r.appendChild(kjEl("b", "kj-ko", g.t)); r.appendChild(document.createTextNode(" ＝ " + g.zh)); r.appendChild(kjEl("div", "kj-sub", g.why)); gb.appendChild(r); }); const tb = p.querySelector(".kj-table-scroll"); if (tb && tb.parentNode) tb.parentNode.insertBefore(gb, tb); else p.appendChild(gb); }
    const ex = kjEl("div", "kj-bd-info");
    const auto = bd.info ? bd : kjAutoBreakdown(bd.ko, bd.zh);
    const line = (k, v) => { if (v) ex.appendChild(kjEl("div", "kj-sub", k + "：" + v)); };
    line("发音", "[" + kjPron(bd.ko.replace(/["'“”‘’「」]/g, "")) + "]（按标准发音规则推导）"); line("句尾语体", auto.info.level); line("时态", auto.info.tense); kjHonorDirs(bd.groups ? bd : auto, auto.info).forEach(d => line(d[0], d[1])); line("关联语法", (auto.patterns || []).join("；")); line("使用情境", bd.use);
    p.appendChild(ex); if (bd.src) p.appendChild(kjEl("div", "kj-sub", "来源：" + bd.src)); return p;
  };
  const oBtn = kjBreakdownButton;
  window.kjBreakdownButton = function (ko, zh) {
    if (KJ_EXAM_MODE) return null;
    const b = oBtn(ko); if (b) return b;
    /* 一行有几句话、每句都核对过：合在一个按钮里依次显示 */
    const parts = ko ? window.kjSplitSentences(ko) : [], got = parts.map(s => kjBreakdownFor(s));
    if (parts.length > 1 && got.some(Boolean) && parts.every((s, i) => got[i] ? !got[i].review : kjNaReason(s))) {
      const box = kjEl("div", "kj-bd-wrap"), bt = kjBtn("🔍 拆解这句话", "kj-chip"); let pn = null; bt.setAttribute("aria-expanded", "false");
      bt.addEventListener("click", () => { if (pn) { pn.remove(); pn = null; bt.setAttribute("aria-expanded", "false"); return; } bt.setAttribute("aria-expanded", "true"); pn = kjEl("div", ""); got.forEach(g => g && pn.appendChild(window.kjBreakdownPanel(g))); box.appendChild(pn); });
      box.appendChild(bt); return box;
    }
    if (!ko || !/[\uac00-\ud7a3]/.test(ko) || kjNaReason(ko)) return null;
    const wrap = kjEl("div", "kj-bd-wrap"), btn = kjBtn("🔎 规则分析（待核实）", "kj-chip kj-auto"); let panel = null; btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", () => {
      if (panel) { panel.remove(); panel = null; btn.setAttribute("aria-expanded", "false"); return; }
      btn.setAttribute("aria-expanded", "true"); panel = kjEl("div", ""); panel.appendChild(kjEl("div", "kj-note", "⚠️ 这是按变化规则自动匹配的结果，**编者还没有逐句核对**。有多个候选时请看上下文，不要当作唯一答案。"));
      window.kjSplitSentences(ko).forEach((s, i, all) => panel.appendChild(window.kjBreakdownPanel(kjBreakdownFor(s) || kjAutoBreakdown(s, all.length === 1 ? (zh || "（见原文翻译）") : "（见原文翻译）")))); wrap.appendChild(panel);
    });
    wrap.appendChild(btn); return wrap;
  };
  /* 一段文字的逐句拆解：打开时才生成。模考中、没有可拆的句子时返回 null */
  window.kjBreakdownList = function (text) {
    if (KJ_EXAM_MODE) return null;
    const plain = String(text || "").replace(/\*\*/g, "").replace(/^[남여]:\s*/gm, ""), S = window.kjSplitSentences(plain).filter(s => kjBreakdownFor(s));
    if (!S.length) return null;
    const d = document.createElement("details"); d.className = "kj-bd-list"; d.appendChild(Object.assign(document.createElement("summary"), { textContent: "🔍 逐句拆解（" + S.length + " 句）" }));
    d.addEventListener("toggle", () => { if (!d.open || d._done) return; d._done = 1; S.forEach(s => { const r = kjEl("div", "kj-dlg-line"); r.appendChild(kjEl("div", "kj-ko", s)); const b = window.kjBreakdownButton(s); if (b) r.appendChild(b); d.appendChild(r); }); });
    return d;
  };
  /* 对话行：没有编者拆解时也给出规则分析 */
  const oLine = window.dialogueLineEl;
  window.dialogueLineEl = function (line) { const el = oLine(line); if (!kjBreakdownFor(line.ko)) { const b = window.kjBreakdownButton(line.ko, line.zh); if (b && !el.querySelector(".kj-bd-wrap")) (el.querySelector(".sentence-text") || el).appendChild(b); } return el; };

  /* 辅助动词：接在 -아/어、-고、-(으)ㄹ 수 后面时不是本义（看、给、有） */
  const AUX = { "보다": ["试试、……一下", "-아/어 보다：试着做、做一下（这里不是「看」）"], "주다": ["帮（别人）……", "-아/어 주다：为别人做某事（这里不是「给」东西）"], "드리다": ["为您……", "-아/어 드리다：-아/어 주다 的谦让说法"] };
  function auxFix(v) {
    v.segs.forEach((g, i) => { const q = v.segs[i - 1]; if (!q || !g.a) return; if (!q.a) { if (/\+ -(고|아|어|여)$/.test(q.base || "") && !/[,.?!]$/.test(q.t)) { const b0 = g.a.base; if (/-고$/.test(q.base) && (b0 === "있다" || b0 === "계시다") && /正在/.test(q.zh + q.why)) { g.zh = "（正在……）"; g.why = "-고 있다：和前面的 -고 合起来表示正在进行"; } else if (!/-고$/.test(q.base) && AUX[b0]) { g.zh = AUX[b0][0]; g.why = AUX[b0][1]; } } return; } const pt = q.a.parts.map(x => x.t), last = pt[pt.length - 1] || "", b = g.a.base;
      const set = (zh, why) => { g.zh = zh; g.why = why + (g.why ? "。" + g.why : ""); };
      if (last === "-아/어" && AUX[b] && !/[,.?!]$/.test(q.t)) set(...AUX[b]);
      else if (last === "-고" && (b === "있다" || b === "계시다") && q.a.pos[0] === "动" && !/[,.?!]$/.test(q.t)) set("正在……", "-고 있다：动作正在进行或持续");
      else if (/^수/.test(q.t) && (b === "있다" || b === "없다") && /-\(으\)ㄹ$/.test(((v.segs[i - 2] || {}).a || { parts: [] }).parts.map(x => x.t).join(""))) set(b === "있다" ? "能、可以、可能" : "不能、不可能", "-(으)ㄹ 수 " + b); });
    /* 语尾的说明要看后面接什么：비싸지 않아요 的 -지 不是「确认」，가고 싶어요 的 -고 不是「先后」 */
    v.segs.forEach((g, i) => { const n = v.segs[i + 1]; if (!n || /[,.?!]$/.test(g.t) || (g.a && !/^[动形]/.test(g.a.pos))) return; const em = /- \+ (?:.* \+ )?(-지|-고|-게|-\(으\)ㄹ|-나|-\(으\)ㄴ가)$/.exec(g.base || ""); if (!em || !/-지：确认|-고：并列|-게：……地|-\(으\)ㄹ：修饰|-나：柔和|-\(으\)ㄴ가：柔和/.test(g.why)) return; const e = { t: em[1] }, nx = n.t.replace(/[^\uac00-\ud7a3]/g, "");
      const w = /^-(나|\(으\)ㄴ가)$/.test(e.t) && /^(봐요?|봅니다|보네요)$/.test(nx) ? "接 보다，表示推测「看来……」" : e.t === "-지" && /^(않|못[하해했합한할함]|마세|마십|마요|마$|말)/.test(nx) ? "接 않다 / 못하다 / 말다，表示否定" : e.t === "-고" && /^싶/.test(nx) ? "-고 싶다：想……" : e.t === "-고" && /^(있|계[시세셔신십])/.test(nx) && !/^있(고|으며)$/.test(nx) ? "-고 있다：正在……，或保持着某种状态" : e.t === "-(으)ㄹ" && /^수(도|는|가|밖에)?$/.test(nx) ? "-(으)ㄹ 수 있다 / 없다：能 / 不能" : e.t === "-(으)ㄹ" && /^(거예요|거야|겁니다|거죠)/.test(nx) ? "-(으)ㄹ 거예요：要……、大概会……" : e.t === "-(으)ㄹ" && /^것/.test(nx) && /^같/.test((v.segs[i + 2] || {}).t || "") ? "-(으)ㄹ 것 같다：好像会……" : e.t === "-게" && /^(되|돼|됐|된|됩)/.test(nx) ? "-게 되다：变得……、结果……" : "";
      if (w) g.why = g.why.split("；").map(q => q.startsWith(e.t + "：") ? (w.startsWith(e.t) ? w : e.t + "：" + w) : q).join("；"); });
    /* 姓氏 김 后面跟职位、称呼时，不是「-는 김에」 */
    v.segs.forEach((g, i) => { const n = v.segs[i + 1]; if (g.t === "김" && n && /^(대리|주임|과장|차장|부장|팀장|사원|사장|대표|이사|선생|교수|기사|씨)/.test(n.t)) { g.base = "김"; g.zh = "金（姓氏）"; g.why = "姓氏，后面接职位或称呼"; } });
    return v;
  }
  /* 编者确认过的句子：ko|中文|picks|改写（见 content-breakdown-reviewed*.js） */
  Object.keys(window.KJ_BREAKDOWNS || {}).forEach(k => { const d = Object.getOwnPropertyDescriptor(KJ_BREAKDOWNS, k); if (d && d.value) { let v = d.value, done = false; Object.defineProperty(KJ_BREAKDOWNS, k, { enumerable: true, configurable: true, set(x) { v = x; done = true; }, get() { if (!done) { done = true; v = kjBdContext(Object.assign({}, v)); } return v; } }); } });
  window.kjReviewedBreakdowns = function (list, src) {
    /* 用到时才计算，避免一打开网站就分析上千句 */
    list.forEach(r => { let v = null; Object.defineProperty(window.KJ_BREAKDOWNS, kjNoSpace(r.ko), { enumerable: true, configurable: true, set(x) { v = x; }, get() {
      if (!v) { v = kjBdContext(auxFix(kjAutoBreakdown(r.ko, r.zh, r.p || {}, r.o || {}, true))); v.src = src; v.note = r.n || ""; if (v.miss || v.amb) v.review = true; v.auto = false; } return v; } }); });
  };
})();
/* 有些页面（口语对照库、易混语法、敬语学院、毕业任务参考答案、听力原文）原来没有拆解入口。
   这里给「韩文已经显示在页面上」的句子补按钮；只听不显示文字的题、练习题框内和模考中不加，避免泄露答案。 */
(function () {
  const HOSTS = /^screen-(kj-(phrasebook|confusables|grad|listening)|honorific|confusing|honor)/;
  const o = window.makeSpeakButton; if (typeof MutationObserver === "undefined" || !o) return;
  window.makeSpeakButton = function (text) { const el = o.apply(this, arguments); if (el) el._kjKo = text; return el; };
  const add = b => {
    const ko = b._kjKo, box = b.parentElement; if (!ko || !box || window.KJ_EXAM_MODE || b.closest(".exercise-box")) return;
    const sc = b.closest(".screen"); if (!sc || !HOSTS.test(sc.id)) return;
    const line = box.closest(".kj-pb-line") || (box.matches("details") ? b : box); if (line._kjBd) return;
    const plain = String(ko).replace(/\*\*/g, ""); if (!box.textContent.replace(/\s/g, "").includes(plain.replace(/\s/g, ""))) return;
    if (!/[.?!]$/.test(plain.trim()) || (line.nextElementSibling && line.nextElementSibling.classList.contains("kj-bd-wrap")) || box.querySelector(".kj-bd-wrap")) return;
    const w = window.kjBreakdownButton(plain); if (w) { line._kjBd = true; line.after(w); }
  };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; [n].concat([...n.querySelectorAll("*")]).forEach(x => { if (x._kjKo) add(x); }); }))).observe(document.documentElement, { childList: true, subtree: true });
})();
