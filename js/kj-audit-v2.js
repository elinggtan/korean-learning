/* =====================================================================
   kj-audit-v2.js — 自动验收程序 v2（第二次审核，2026-12-23）
   旧版只看「总题数 ≥ 目标」。v2 同时检查：
     · 各题型下限（按 MD §7.1，分课型）
     · 答案有效性（选择题答案在选项里、填空 / 改错有答案）
     · 解析完整性（客观题必须有解析；开放题必须有示范或检查清单）
     · 干扰项（选项重复、选项少于 2 个）
     · 重复与近似题（去掉数字 / 人名 / 标点后题干 + 答案相同）
   「题目与知识点的关联性」无法可靠自动判断 → 在报告里写明需人工抽查。
   题型归类规则（每题只归一类，不能重复计数）：
     隔日 = phase:"delayed"；否则 改错 = correction；输出 = production / oral；
     变形 = group「② 变形 / 换角色」或 typing；修订 = revision:true；其余 = 理解。
   ===================================================================== */
function kjExCat(e) {
  if (e.revision) return "r";
  if (e.phase === "delayed") return "d";
  if (e.type === "correction") return "e";
  if (e.type === "production" || e.type === "oral") return "o";
  if ((e.group && String(e.group).startsWith("②")) || e.type === "typing") return "t";
  return "c";
}
const KJ_RULES = {
  core: { total: 12, c: 3, t: 3, e: 2, o: 2, d: 2, label: "常规课：理解3 变形3 改错2 输出2 隔日2" },
  foundation: { total: 6, c: 2, t: 2, e: 1, d: 1, label: "基础微课：理解2 实际操作2 改错1 新场景1" },
  review: { total: 15, label: "复习课：≥15 道跨课混合题（前课原题可再现，但不计入 15）" },
  integration: { total: 0, c: 4, o: 1, r: 1, material: true, label: "长篇读写听说课：完整材料1 + 理解/规划4 + 输出1 + 修订1" },
  orientation: { total: 0, label: "导学课：一次实际操作，不凑题" }
};
function kjRuleFor(l) {
  if (l.optional || l.lessonType === "foundation") return KJ_RULES.foundation;
  if (l.lessonType === "review") return KJ_RULES.review;
  if (l.lessonType === "integration") return KJ_RULES.integration;
  if (l.lessonType === "orientation") return KJ_RULES.orientation;
  return KJ_RULES.core;
}
function kjNearKey(e) {
  const pairs = (e.pairs || []).map(p => p.left + ">" + p.right).join(",") + (e.pool || []).map(p => (p.audioText || "") + (p.promptZh || "")).join(",");
  return kjNorm([e.type, e.promptZh || "", e.prompt || "", e.audioText || "", (e.options || []).join("/"), pairs, Array.isArray(e.answer) ? e.answer.join("|") : (e.answer || "")].join("|"))
    .replace(/[0-9０-９]+/g, "#").replace(/(민수|수진|왕리|지민|김|이|박)\s?(씨|님)?/g, "").replace(/\s+/g, "");
}
let KJ_KEY_OWNER = null;
function kjKeyOwners() {
  if (KJ_KEY_OWNER) return KJ_KEY_OWNER;
  KJ_KEY_OWNER = {};
  Object.values(LESSONS).forEach(x => { if (x.lessonType === "review") return; ((x.practice && x.practice.exercises) || []).forEach(e => { const k = kjNearKey(e); if (k.length >= 12) (KJ_KEY_OWNER[k] = KJ_KEY_OWNER[k] || []).push(x.id); }); });
  return KJ_KEY_OWNER;
}
function kjLessonCheck(l) {
  const ex = (l.practice && l.practice.exercises) || [];
  const owners = kjKeyOwners();
  const rule = kjRuleFor(l);
  const c = { c: 0, t: 0, e: 0, o: 0, d: 0, r: 0 };
  const issues = [];
  ex.forEach(e => {
    c[kjExCat(e)]++;
    const tag = e.id || "(无 id)";
    if (Array.isArray(e.options)) {
      if (e.options.length < 2) issues.push(`${tag} 选项少于 2 个`);
      if (new Set(e.options.map(kjNorm)).size !== e.options.length) issues.push(`${tag} 选项重复`);
      if (e.type !== "multi-select" && e.answer != null && !e.options.includes(e.answer)) issues.push(`${tag} 答案不在选项里`);
      if (e.type === "multi-select" && Array.isArray(e.answer) && e.answer.some(a => !e.options.includes(a))) issues.push(`${tag} 多选答案不在选项里`);
      if (!String(e.explanation || "").trim() && !e.optionNotes) issues.push(`${tag} 客观题缺解析`);
    }
    if ((e.type === "typing" || e.type === "correction") && !String(e.answer || "").trim()) issues.push(`${tag} 缺答案`);
    const hasModel = x => (x.modelAnswers && x.modelAnswers.length) || (x.checklist && x.checklist.length) || String(x.answer || "").trim();
    if ((e.type === "production" || e.type === "oral")) {
      if (Array.isArray(e.pool) && e.pool.length) { if (e.pool.some(p => !hasModel(p))) issues.push(`${tag} 题池中有题无示范`); }
      else if (!hasModel(e)) issues.push(`${tag} 开放题无示范也无检查清单`);
    }
  });
  const keys = ex.map(kjNearKey);
  const near = keys.length - new Set(keys).size;
  if (near) issues.push(`近似 / 重复题 ${near} 道`);
  // 跨课重复：非复习课里与别课完全相同的题算质量问题；复习课允许原题再现，但不计入题量
  let copies = 0;
  ex.forEach(e => { const k = kjNearKey(e); const o = (owners[k] || []).filter(id => id !== l.id); if (o.length) { if (l.lessonType === "review") copies++; else issues.push(`${e.id || "(无 id)"} 与 ${o[0]} 的题重复`); } });
  const counted = ex.length - copies;
  const miss = [];
  if (rule.total && counted < rule.total) miss.push(copies ? `有效题 ${counted}/${rule.total}（${copies} 道是前课原题，不计）` : `总数 ${ex.length}/${rule.total}`);
  const NAME = { c: "理解", t: "变形", e: "改错", o: "输出", d: "隔日", r: "修订" };
  ["c", "t", "e", "o", "d", "r"].forEach(k => { if (rule[k] && c[k] < rule[k]) miss.push(`${NAME[k]} ${c[k]}/${rule[k]}`); });
  if (rule.material && !(l.authenticInput || l.authenticInputPlus || l.readingTask || l.writingTask || l.listeningTask || (l.learn && (l.learn.dialogue || []).length))) miss.push("缺完整材料");
  return { copies, id: l.id, title: l.titleZh, level: l.level, type: l.lessonType, rule: rule.label, total: ex.length, counts: c, miss, issues, ok: !miss.length && !issues.length };
}
window.kjLessonCheck = kjLessonCheck;

/* 覆盖清单页改用 v2（保留原入口与路由名） */
kjRegisterRoute("kj-coverage", function () {
  const body = kjScreen("kj-coverage", "Coverage", "逐课覆盖清单（自动验收 v2）", "首页", showDashboard);
  kjSavePos("kj-coverage");
  body.appendChild(kjEl("div", "zone-intro", "这张表由程序**实时统计**课程数据生成。v2 不只看总题数，还按 §7.1 检查**各题型下限**（常规课：理解 3、变形 3、改错 2、输出 2、隔日 2；基础微课、复习课、长篇课各有标准），并检查答案是否在选项里、客观题有没有解析、选项是否重复、有没有近似题。**题目和知识点是否对应，程序判断不了，需要人工抽查。**"));
  const ids = []; LEVELS.forEach(lv => lv.modules.forEach(m => m.lessonIds.forEach(id => ids.push(id))));
  (window.KJ_COURSES || []).forEach(co => co.lessonIds.forEach(id => { if (!ids.includes(id)) ids.push(id); }));
  const rows = ids.filter(id => LESSONS[id]).map(id => kjLessonCheck(LESSONS[id]));
  const ok = rows.filter(r => r.ok).length; const ex = rows.reduce((a, r) => a + r.total, 0);
  const typeMiss = rows.filter(r => r.miss.length).length; const issueN = rows.reduce((a, r) => a + r.issues.length, 0);
  const s = kjEl("div", "kj-card");
  s.appendChild(kjEl("div", "", `课程 ${rows.length} 节 · 练习 ${ex} 道 · **全部检查通过 ${ok}/${rows.length} 节** · 题型或数量不足 ${typeMiss} 节 · 质量问题 ${issueN} 条`));
  s.appendChild(kjEl("div", "kj-sub", `你实际完成：${getProgress().completedLessons.length} 课（题库总量与完成量分开显示）`));
  s.appendChild(kjBtn("📘 语法覆盖普查（889 条逐条分类）→", "kj-link", () => kjOpen("kj-grammar-census")));
  body.appendChild(s);
  const tbl = document.createElement("table"); tbl.className = "kj-table";
  const h = document.createElement("tr"); ["课", "课型", "总", "理解", "变形", "改错", "输出", "隔日", "修订", "不足", "质量问题"].forEach(x => { const th = document.createElement("th"); th.textContent = x; h.appendChild(th); }); tbl.appendChild(h);
  rows.forEach(r => {
    const tr = document.createElement("tr");
    [r.title, r.type, r.total, r.counts.c, r.counts.t, r.counts.e, r.counts.o, r.counts.d, r.counts.r, r.miss.join("；") || "✓", r.issues.slice(0, 3).join("；") || "✓"].forEach((v, i) => { const td = document.createElement("td"); td.textContent = v; if (i >= 9 && v !== "✓") td.style.color = "#A3271D"; tr.appendChild(td); });
    tr.title = r.rule; tr.style.cursor = "pointer"; tr.addEventListener("click", () => showLessonScreen(r.id));
    tbl.appendChild(tr);
  });
  const sc = kjEl("div", "kj-table-scroll"); sc.appendChild(tbl); body.appendChild(sc);
});
