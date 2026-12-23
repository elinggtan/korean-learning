/* =====================================================================
   kj-corpus.js — 第三轮审核 01：全站韩语句子清单与逐句拆解覆盖率
   · 覆盖：课程对话 / 语法例句 / 12 段式深讲 / 敬语 / 职场 / 易混语法 / 口语对照 /
     听力实验室 / 阅读 / 长篇文章 / 职场模拟 / TOPIK（含听力原文、阅读文章、解析依据句、写作范文）/
     毕业任务参考答案 / 词汇例句 / 口语练习 / 练习题答案句
   · 文章先分句再统计，不会把一整段算成一句。
   · 每句只有四种状态：done 已拆解 / review 待核实 / todo 未拆解 / na 不适用（必须带原因）。
   · 分母不会因为「没拆」而缩小；na 只给不成句的片段，原因逐条可查。
   ===================================================================== */
(function () {
  const KO = /[\uac00-\ud7a3]/;
  const clean = (s) => String(s || "").replace(/\*\*/g, "").replace(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g, "$1").replace(/[ \t　]+/g, " ").trim();
  /* 分句：句号 / 问号 / 感叹号后切开；小数、日期（3.5 / 10.12.）和引号内的句子不切 */
  function split(text) {
    const out = [];
    clean(text).split(/\n+/).forEach(par => {
      let buf = "", q = 0;
      for (let i = 0; i < par.length; i++) {
        const c = par[i]; buf += c;
        if ("「『“‘(（[".includes(c)) q++;
        if ("」』”’)）]".includes(c)) q = Math.max(0, q - 1);
        if (/[.?!。？！…]/.test(c) && q === 0) {
          const nx = par[i + 1] || "";
          if (/[.?!。？！…"'”’]/.test(nx)) continue;
          if (c === "." && /\d/.test(par[i - 1] || "") ) continue;
          if (nx === "" || nx === " ") { out.push(buf.trim()); buf = ""; }
        }
      }
      if (buf.trim()) out.push(buf.trim());
    });
    return out.map(s => s.replace(/^\s*[\/／—]\s*/, "")).filter(s => KO.test(s));
  }
  window.kjSplitSentences = split;
  const END = /(다|요|죠|까|니|냐|자|라|어|아|해|지|네|군|게|래|데|걸|봐|야|줘|돼|세|오|음|함|됨|임|요요)[.?!~…"'”’)」]*$/;
  const LATINZH = /[\u4e00-\u9fff]/;
  /* 不适用的唯一理由清单（在覆盖率页面原样展示） */
  function naReason(s) {
    const t = s.trim();
    if (LATINZH.test(t)) return "夹有中文说明，不是韩语原句";
    if (/[✗×❌]/.test(t)) return "故意写错的示例";
    if (/_{2,}|\(\s+\)|（\s+）|\(\s*\)|㉠|㉡|OOO|○○/.test(t)) return "带空格的填空题干";
    if (/[ㄱ-ㅎㅏ-ㅣ]/.test(t) && !/[ㅋㅎㅠㅜ]{2,}/.test(t)) return "字母 / 词形说明";
    if (/→|\+|=|~|(^|\s)-[(\uac00-\ud7a3]/.test(t)) return "语法公式或变化过程";
    if (/\S\s*\/\s*\S/.test(t)) return "并列的多个形式（不是一句话）";
    const bare = t.replace(/[.?!…"'“”‘’()（）]/g, "").trim();
    if (!/\s/.test(bare) && !/[.?!]$/.test(t)) return "单个词";
    if (!/[.?!…]["'”’)」]*$/.test(t) && !END.test(t)) return "短语或标题（没有谓语句尾）";
    return "";
  }
  window.kjNaReason = naReason;

  function corpus() {
    const list = [];
    const add = (src, ko, zh, where) => { if (!ko || !KO.test(ko)) return; const parts = split(ko); parts.forEach((p) => list.push({ src, ko: p, zh: parts.length === 1 ? (zh || "") : "", ctxZh: parts.length > 1 ? (zh || "") : "", where })); };
    const val = (n) => { try { return (0, eval)("typeof " + n + "==='undefined'?null:" + n); } catch (e) { return null; } };
    const isHon = (id) => /^hon-/.test(id), isBiz = (id) => /^biz-/.test(id);
    Object.values(LESSONS).forEach(l => {
      const w = l.id, L = l.learn || {}, g = isHon(w) ? "敬语学院" : isBiz(w) ? "职场韩语" : null;
      (L.dialogue || []).forEach(d => add(g || "课程对话", d.ko, d.zh, w));
      (L.keyPatterns || []).forEach(p => add(g || "语法例句", p.example, "", w));
      (L.vocabulary || []).forEach(v => { if (v.example) add("词汇例句", typeof v.example === "string" ? v.example : v.example.ko, v.example.zh || v.exampleZh, w); });
      ((l.speaking && l.speaking.exchanges) || []).forEach(x => { if (x.speakerLine) add(g || "口语练习", x.speakerLine.ko, x.speakerLine.zh, w); if (x.userPrompt) add(g || "口语练习", x.userPrompt.expectedKo, "", w); });
      const rt = l.readingTask; if (rt) add("阅读与长篇文章", rt.passageKo, "", w);
      ["authenticInput", "authenticInputPlus"].forEach(k => { if (l[k]) deepText("阅读与长篇文章", l[k], w); });
      if (l.listeningTask) deepText("听力材料", l.listeningTask, w);
      if (l.writingTask) add("写作范文", l.writingTask.modelAnswerKo, l.writingTask.modelAnswerZh, w);
      if (l.challenge) add("挑战参考答案", l.challenge.sampleAnswerKo, l.challenge.sampleAnswerZh, w);
      ((l.practice && l.practice.exercises) || []).forEach(e => { add("练习题", e.breakdownKo || (e.type === "listening-choice" ? e.audioText : null), "", w); (e.modelAnswers || []).forEach(a => add("练习题", a, "", w)); });
    });
    Object.entries(window.KJ_GRAMMAR_DEEP || {}).forEach(([ref, d]) => {
      const w = ref.split("::")[0], g = isHon(w) ? "敬语学院" : "语法深讲";
      ["life", "work", "scenes"].forEach(k => (d[k] || []).forEach(x => add(g, x.ko, x.zh, w)));
      ((d.compare && d.compare.items) || []).forEach(x => add(g, x.ko, x.zh, w));
      (d.errors || []).forEach(x => add(g, x.right, "", w));
      ((d.simpler && d.simpler.examples) || []).forEach(x => add(g, x.ko, x.zh, w));
      if (d.eli5 && d.eli5.ex) add(g, d.eli5.ex.ko, d.eli5.ex.zh, w);
    });
    (val("CONFUSING_PAIRS") || []).forEach(p => { (p.examples || []).forEach(x => add("易混语法", x.ko, x.zh, p.id)); ((p.scene && p.scene.rows) || []).forEach(x => add("易混语法", x.ko, x.zh, p.id)); (p.bothOk || []).forEach(x => { add("易混语法", x.a, "", p.id); add("易混语法", x.b, "", p.id); }); });
    (val("KJ_PHRASEBOOK") || []).forEach(p => p.items.forEach(r => r.forEach(x => { if (typeof x === "string") add("口语对照库", x, "", p.id); })));
    (val("KJ_LISTEN_TRACKS") || []).forEach(t => (t.lines || []).forEach(x => add("听力实验室", x[1], x[2], t.id)));
    (val("KJ_CONTRACTIONS") || []).forEach(r => r.forEach(x => { if (typeof x === "string") add("听力实验室", x, "", "contraction"); }));
    (val("KJ_PAYROLL_DECK") || []).forEach(x => add("职场模拟", x.example, "", "payroll"));
    (val("KJ_SIM_FOLLOWUPS") || []).forEach(x => { add("职场模拟", x.ko, x.zh, "sim"); add("职场模拟", x.model, "", "sim"); });
    Object.values(window.KJ_DIAG_CARDS || {}).forEach(a => a.forEach(x => add("练习题", x[0], x[1], "diag-cards")));
    (window.KJ_WS_EXTRA_LINES || []).forEach(l => add("职场模拟", l.ko, l.zh, l.id));
    (window.KJ_WORK_SIMS || []).forEach(s => s.turns.forEach(t => { add("职场模拟", t.ko, t.zh, s.id); add("职场模拟", t.model, t.modelZh, s.id); }));
    const topik = (q, w) => { add("TOPIK 解析依据句", q.key, "", w); (q.audio || []).forEach(a => add("TOPIK 听力原文", a[1], "", w)); if (q.text) add("TOPIK 阅读材料", q.text, "", w); };
    (window.KJ_TOPIK_PAPERS || []).forEach(p => {
      Object.values(p.audios || {}).forEach(a => a.forEach(x => add("TOPIK 听力原文", x[1], "", p.id)));
      Object.values(p.passages || {}).forEach(x => add("TOPIK 阅读材料", x, "", p.id));
      (p.listening || []).concat(p.reading || []).forEach(q => topik(q, p.id));
      (p.writing || []).forEach(q => (q.models || []).forEach(m => add("TOPIK 写作范文", m[1], "", p.id)));
    });
    (window.KJ_SUBS || []).forEach(x => { x.ex.forEach(e => add("语法深讲", e[0], e[1], "sub-" + x.id)); add("语法深讲", x.err[1], "", "sub-" + x.id); add("练习题", x.own[1], "", "sub-" + x.id); });
    (window.KJ_IBT_RAW || []).forEach(p => {
      p.L.forEach(g => g[0].forEach(l => add("TOPIK 听力原文", l.replace(/^[남여]:\s*/, ""), "", p.id)));
      p.R.forEach(g => add("TOPIK 阅读材料", g[0].replace(/\*\*/g, ""), "", p.id));
      p.W.forEach(q => q.models.forEach(m => add("TOPIK 写作范文", m[1], "", p.id)));
    });
    const dr = val("KJ_TOPIK_DRILL"); if (dr) Object.values(dr).forEach(a => Array.isArray(a) && a.forEach(q => topik(q, "drill")));
    (window.KJ_TOPIK_WRITING_BANK || []).forEach(q => (q.models || []).forEach(m => add("TOPIK 写作范文", m[1], "", "wbank")));
    [window.KJ_GRADUATION, window.KJ_GRADUATION_V2, window.KJ_GRAD_RETEST, val("KJ_GRADUATION")].filter(Boolean).forEach(G => (Array.isArray(G) ? G : Object.values(G)).forEach(s => (s.tasks || []).forEach(t => add("毕业任务", t.model, "", s.id))));
    (window.KJ_VOCAB_EXTRA || []).forEach(v => (v.ex || []).forEach(x => add("词汇例句", x[0], x[1], v.ko)));
    Object.keys(window.KJ_VOCAB_EX2 || {}).forEach(k => window.KJ_VOCAB_EX2[k].forEach(x => add("词汇例句", x[0], x[1], k))); /* 第四轮新写的例句也算进分母 */
    return list;
    function deepText(src, o, w) {
      (function walk(v, k) {
        if (typeof v === "string") { if (/ko$|Ko$|text$|Text$|script|transcript|body|passage/i.test(k) && !/zh|Zh|prompt|options|answer/i.test(k)) add(src, v, "", w); }
        else if (Array.isArray(v)) v.forEach(x => walk(x, k));
        else if (v && typeof v === "object") Object.entries(v).forEach(([kk, x]) => { if (!/questions|options|gloss/i.test(kk)) walk(x, kk); });
      })(o, "");
    }
  }
  window.kjCorpus = corpus;

  function report() {
    const Bk = window.KJ_BREAKDOWNS || {}, rows = {}, uniq = new Map();
    corpus().forEach(x => {
      const k = kjNoSpace(x.ko); if (!k) return;
      const u = uniq.get(k); if (u) { u.srcs.add(x.src); u.n++; if (!u.zh && x.zh) u.zh = x.zh; return; }
      uniq.set(k, { ko: x.ko, zh: x.zh, ctxZh: x.ctxZh, where: x.where, srcs: new Set([x.src]), n: 1 });
    });
    /* 整行已经拆解过的，其中每一句都算已拆解 */
    const covered = new Set(); Object.keys(Bk).forEach(k => { const ko = Bk[k].ko || ""; if (Bk[k].review || Bk[k].unreliable) return; const sp = window.kjSplitSentences(ko); if (sp.length > 1) sp.forEach(s => covered.add(kjNoSpace(s))); });
    const isDone = (s) => { const b = Bk[kjNoSpace(s)]; return !!(b && !b.review && !b.unreliable) || covered.has(kjNoSpace(s)); };
    const tot = { sentences: 0, done: 0, review: 0, todo: 0, na: 0 }, naBy = {};
    uniq.forEach((u, k) => {
      const b = Bk[k];
      u.status = b ? (b.unreliable || b.review ? "review" : "done") : covered.has(k) ? "done" : (u.na = naReason(u.ko)) ? "na" : "todo";
      if (u.status === "na") naBy[u.na] = (naBy[u.na] || 0) + 1;
      tot.sentences++; tot[u.status]++;
      u.srcs.forEach(s => { const r = rows[s] = rows[s] || { src: s, sentences: 0, done: 0, review: 0, todo: 0, na: 0 }; r.sentences++; r[u.status]++; });
    });
    const byLevel = {};
    Object.values(LESSONS).forEach(l => { const lv = (l.level || l.id.split("-")[0]).toUpperCase(); const r = byLevel[lv] = byLevel[lv] || { total: 0, done: 0 };
      (l.learn.dialogue || []).forEach(d => { r.total++; if (isDone(d.ko) || window.kjSplitSentences(d.ko).every(s => isDone(s) || naReason(s))) r.done++; }); });
    return { total: tot, applicable: tot.sentences - tot.na, rows: Object.values(rows), naBy, uniq, dialogueByLevel: byLevel, entries: Object.keys(Bk).length };
  }
  window.kjCoverageReport = report;
  /* 旧接口保留，口径换成全站 */
  window.kjBreakdownStats = function () { const r = report(); return { total: corpus().length, unique: r.total.sentences, applicable: r.applicable, analysed: r.total.done, notAnalysed: r.total.todo, unreliable: r.total.review, na: r.total.na, entries: r.entries, dialogueByLevel: r.dialogueByLevel }; };
})();
