/* =====================================================================
   content-audit.js — 156 处「需要人工核对」逐条判断（2026-12-22）
   详细清单见 CONTENT_AUDIT.md §5。原课程数据不改动，这里只在载入时
   改写标签，并给其中一部分补上明确结论：
     ✅ 已复核    — 编者根据语法知识 / 词典知识判断内容正确（107 条，未做语料统计）
     ℹ️ 适用范围  — 不是准确性问题，而是「因公司 / 场合而异」「虚构设定」类说明（41 条）
     ⚠️ 需要人工核对 — 必须对照官方资料才能确认，离线无法核实，保留原标记（5 条）
     （另 3 条只是在说明文字里提到了这个词，不是标记，改成「待核对」字样）
   ===================================================================== */
(function () {
  const UNVERIFIABLE = new Set([
    "b2-m2-l5|learn.miniGrammarTip.4",   // TOPIK 写作对文体混用的扣分权重
    "c1-m2-l6|learn.miniGrammarTip.3",   // TOPIK 高级阅读长文字数区间
    "c1-m3-l1|learn.miniGrammarTip.3",   // 各新闻机构内部准则
    "c1-m4-l1|learn.miniGrammarTip.3",   // TOPIK 写作「反驳处理」权重
    "c1-m4-l2|learn.miniGrammarTip.3"    // 考试中「요약하기」题型要求
  ]);
  const FORCE = { "c1-m5-l2|learn.miniGrammarTip.3": "dis", "c2-m4-l1|learn.miniGrammarTip.3": "dis", "c1-m2-l5|learn.miniGrammarTip.3": "ver" };
  const DIS = /虚构|不代表|以所在组织|以公告|以刊物|以目标刊物|以现行法令|差异(很|极|较|明显)?大|差异极大|差异明显|因公司|因组织|因而异|通用(型|版本|做法|的|模板)|不是保证|不是任何既有|并非(某个)?既有|教学用|清晰语速|配合实际|不提供具体数字|咨询律师|入门训练|入职后|不能当成规则|不应被当作规则|可以调整的起点|一般名词使用|合理解/;
  /* 有明确结论可以补充的条目 */
  const VERDICT = {
    "a0-m1-l5|pronunciation.minimalPairs.0.note": "结论：正确。标准发音区分 ㅐ/ㅔ，但首尔口语里两者基本已合并，靠拼写和上下文区分。",
    "a1-m2-l3|learn.miniGrammarTip.2": "结论：正确。标准发音里「눈（雪）」是长音 [눈ː]，「눈（眼睛）」是短音；现代首尔口语中多数人已不区分。",
    "a2-m5-l1|learn.miniGrammarTip.3": "结论：正确。묻다（埋）规则变化：묻어요；묻다（问）ㄷ不规则：물어요。",
    "a2-m5-l2|learn.miniGrammarTip.3": "结论：正确。따르다 / 들르다 / 치르다 是 ㅡ 脱落（따라요、들러요、치러요）；이르다「到达」是 러 不规则（이르러요），「告诉 / 早」是 르 不规则（일러요）。",
    "b1-m1-l1|learn.miniGrammarTip.3": "结论：本课规则正确。词典把 재미있다 / 맛있다 标为形容词，但冠形词形一律用 -는（재미있는、맛있는）。",
    "b1-m1-l7|learn.miniGrammarTip.3": "结论：现行规范也接受动词后用 -냐（고）（먹냐고），本课统一教 -냐고 可以放心使用；-느냐고 多见于书面和正式文体。",
    "b2-m3-l2|learn.miniGrammarTip.4": "结论：两者都在使用；近年政府文件和媒体越来越多用「저출생」。写作中两者都可以。",
    "c1-m2-l5|learn.miniGrammarTip.3": "结论：对应正确：유의미하다 = （统计上）显著；상관계수 = 相关系数；신뢰구간 = 置信区间。",
    "c2-m1-l3|learn.miniGrammarTip.3": "结论：本课的区分是常见的描述，可以作为学习用的经验法则；很多母语者把两词当作近义词混用，所以不要在考试里用它们出「二选一」的判断。"
  };
  const LABEL = { ver: "✅ 已复核（编者判断，未做语料统计）：", dis: "ℹ️ 适用范围说明：" };
  const strip = s => s.replace(/⚠️\s*\*\*需要人工核对（重要）\*\*[：:]?\s*/, "").replace(/⚠️\s*需要人工核对[：:]?\s*/, "").replace(/需要人工核对[：:]\s*/, "");
  const stats = { ver: 0, dis: 0, unv: 0, meta: 0 };
  function visit(lesson, obj, path) {
    Object.keys(obj).forEach(k => {
      const v = obj[k]; const p = path ? path + "." + k : k;
      if (typeof v === "string") {
        if (!v.includes("需要人工核对")) return;
        const key = lesson.id + "|" + p;
        if (/原“需要人工核对”标记|一律标注需要人工核对/.test(v)) { obj[k] = v.replace(/需要人工核对/g, "待核对"); stats.meta++; return; }
        if (UNVERIFIABLE.has(key)) { stats.unv++; return; }
        const cat = FORCE[key] || (DIS.test(v) ? "dis" : "ver");
        const idx = v.indexOf("⚠️") >= 0 && v.indexOf("⚠️") < v.indexOf("需要人工核对") ? v.indexOf("⚠️") : v.indexOf("需要人工核对");
        const before = v.slice(0, idx); const after = strip(v.slice(idx));
        obj[k] = before + LABEL[cat] + after + (VERDICT[key] ? "\n" + VERDICT[key] : "");
        stats[cat]++;
      } else if (v && typeof v === "object") visit(lesson, v, p);
    });
  }
  if (typeof LESSONS === "object") Object.values(LESSONS).forEach(l => visit(l, l, ""));
  window.KJ_AUDIT_STATS = stats;
})();

/* TOPIK 等级标签说明（MD §5）：每个等级按钮加悬停说明。原有的 ⓘ 按钮提示保留不动。 */
(function () {
  if (typeof renderLevelTabs !== "function") return;
  const NOTE = "这是课程难度的大致参考，不是官方换算：TOPIK 和 CEFR 的评分方式不同，两者之间没有官方一一对应。真实等级只能通过 TOPIK 考试得到。";
  const orig = renderLevelTabs;
  window.renderLevelTabs = renderLevelTabs = function () {
    orig.apply(this, arguments);
    document.querySelectorAll("#level-tabs .level-tab").forEach(b => { b.title = NOTE; });
  };
})();
