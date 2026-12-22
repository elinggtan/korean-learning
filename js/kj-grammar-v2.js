/* =====================================================================
   kj-grammar-v2.js — 第二次审核 ①②：语法讲解 v2（2026-12-23）
   1) 重复 / 子规则（census 的 R 条）→ 打开同一语法 ID 的主条目讲解页，并注明「本条是其中哪一部分」
   2) 每条 keyPattern 下显示普查分类（固定表达 / 词汇 / 非语法……），不再让人以为每条都有深讲
   3) 七个按钮，各自显示不同的预写内容；数据缺哪一项，那个按钮就不出现（不做假按钮）：
        🤔 我还是看不懂   simpler：换一种说法 + 熟悉场景 + 用新句验证
        🐣 更简单         eli5：一句话 + 一个最短例句（比「看不懂」更短）
        🪜 一步一步       steps：从词典形开始，标出删 / 加 / 缩
        🏠 更多生活例句   life + moreLife 轮换
        💼 更多职场例句   work + moreWork 轮换（注明关系、渠道）
        ⚖️ 为什么不能用另一个  compare（同场景对比 + 理由）+ whyNot
        ✍️ 自己试试       tryIt（答案隐藏）
   4) 学前要求：术语 → 弹出白话解释（不离开本页）；课程 → 跳过去，页面上出现「↩ 回到刚才的语法」
   ===================================================================== */
const KJ_CAT_LABEL = {
  F: "固定表达：整句记住即可，不单独做语法深讲",
  V: "词汇 / 用法：按词记，不单独做语法深讲",
  N: "非语法：发音、文字或读写方法",
  S: "复习汇总：指回本模块已经讲过的语法",
  B: "基础概念：本节基础微课就是讲解"
};
function kjCensusOf(refId) { return (window.KJ_CENSUS || {})[refId] || null; }
function kjOwnerRef(refId) {
  const c = kjCensusOf(refId);
  if (c && c.gid && window.KJ_GRAMMAR_OWNER) return KJ_GRAMMAR_OWNER[c.gid] || refId;
  return refId;
}
function kjPatternOf(refId) {
  const [lid, i] = String(refId).split("::");
  const l = LESSONS[lid];
  return l && l.learn && (l.learn.keyPatterns || [])[+i] || null;
}
/* 覆盖 kj-core 的查找：先找本条，再找同一语法 ID 的主条目 */
kjDeepFor = function (refId) {
  const D = window.KJ_GRAMMAR_DEEP || {};
  if (D[refId]) return D[refId];
  const own = kjOwnerRef(refId);
  return own !== refId ? (D[own] || null) : null;
};

let KJ_GRAMMAR_RETURN = null;
function kjGrammarReturnBar() {
  document.querySelectorAll(".kj-return-bar").forEach(x => x.remove());
  if (!KJ_GRAMMAR_RETURN) return;
  const r = KJ_GRAMMAR_RETURN;
  const bar = kjEl("div", "kj-return-bar");
  bar.appendChild(kjBtn(`↩ 回到刚才的语法：${r.label}`, "kj-btn", () => {
    KJ_GRAMMAR_RETURN = null; bar.remove();
    showLessonScreen(r.lessonId);
    setTimeout(() => { const t = document.querySelector(`[data-kj-ref="${r.refId}"]`); if (t) t.scrollIntoView({ block: "center" }); }, 250);
  }));
  bar.appendChild(kjBtn("×", "kj-btn kj-btn-ghost", () => { KJ_GRAMMAR_RETURN = null; bar.remove(); }));
  document.body.appendChild(bar);
}
function kjPrereqEl(d, refId) {
  const pr = kjEl("div", "kj-row");
  (d.prereq || []).forEach(p => {
    if (p.startsWith("term:")) {
      const term = p.slice(5);
      if ((window.KJ_GLOSSARY || {})[term]) { const b = kjBtn("📗 " + term, "kj-term", (e) => { e.stopPropagation(); kjShowTerm(term, b); }); pr.appendChild(b); }
      else pr.appendChild(kjEl("span", "", term));
      return;
    }
    if (p.startsWith("text:")) { pr.appendChild(kjEl("span", "", p.slice(5))); return; }
    const lid = p.split("::")[0];
    if (LESSONS[lid]) pr.appendChild(kjBtn("🔗 " + LESSONS[lid].titleZh, "kj-link", () => {
      const here = String(refId).split("::")[0];
      const pat = kjPatternOf(refId);
      KJ_GRAMMAR_RETURN = { lessonId: here, refId, label: (pat && pat.zh || "").slice(0, 18) || here };
      showLessonScreen(lid); setTimeout(kjGrammarReturnBar, 50);
    }));
  });
  return pr;
}
function kjRotator(list, tagText) {
  let i = 0;
  return () => {
    const e = list[i % list.length]; i++;
    const w = kjEl("div", "kj-more-ex");
    w.appendChild(kjEl("div", "kj-tag", tagText));
    w.appendChild(kjExampleEl(e));
    w.appendChild(kjEl("div", "kj-sub", `例句 ${((i - 1) % list.length) + 1} / ${list.length}${list.length > 1 ? "，再点一次换下一个" : ""}`));
    return w;
  };
}
function kjWhyNotEl(d) {
  const w = kjEl("div", "kj-whynot");
  if (d.compare) {
    if (d.compare.scene) w.appendChild(kjEl("div", "kj-sub", "同一个场景：" + d.compare.scene));
    (d.compare.items || []).forEach(it => { const r = kjExampleEl(it); if (it.why) r.appendChild(kjEl("div", "kj-why", "→ " + it.why)); w.appendChild(r); });
  }
  (d.whyNot || []).forEach(x => { const c = kjEl("div", "kj-err"); c.appendChild(kjEl("div", "", `**为什么这里不用 ${x.other}？**`)); c.appendChild(kjEl("div", "kj-why", x.why)); if (x.ko) c.appendChild(kjExampleEl({ ko: x.ko, zh: x.zh || "" })); w.appendChild(c); });
  if (d.compare && d.compare.confusableId) w.appendChild(kjBtn("⚖️ 去易混语法库看完整比较", "kj-link", () => kjOpen("kj-confusables", { groupId: d.compare.confusableId })));
  return w;
}
function kjEli5El(d) {
  const w = kjEl("div", "kj-eli5");
  w.appendChild(kjEl("div", "kj-simpler-text", d.eli5.text));
  if (d.eli5.ex) w.appendChild(kjExampleEl(d.eli5.ex, { breakdown: false }));
  return w;
}
const _kjDeepPanelV1 = kjDeepPanel;
kjDeepPanel = function (d, refId) {
  const own = kjOwnerRef(refId);
  const box = _kjDeepPanelV1(d, own);       // 复用 v1 的首屏 + 完整讲解；mastery 记在主条目上
  box.dataset.kjRef = refId;
  if (d.why) { const w = box.querySelector(".kj-deep-when"); const y = kjEl("div", "kj-deep-why", "💡 为什么需要它：" + d.why); if (w) w.after(y); else box.appendChild(y); }
  /* 共用页说明 */
  if (own !== refId) {
    const op = kjPatternOf(own), me = kjPatternOf(refId);
    const note = kjEl("div", "kj-shared-note", `🔁 本条「${me ? me.pattern : ""}」是语法「${op ? op.zh || op.pattern : ""}」的一部分，讲解与「${(LESSONS[own.split("::")[0]] || {}).titleZh || ""}」共用一页。`);
    box.insertBefore(note, box.children[1]);
  }
  /* 敬语情境六问（敬语学院条目）：放进完整讲解的开头 */
  if ((d.scenes || []).length) {
    const sec = kjEl("div", "kj-deep-sec kj-scenes");
    sec.appendChild(kjEl("div", "kj-deep-sec-h", "🧭 情境六问：谁说话 · 跟谁说 · 谁做动作 · 动作对谁 · 关系 · 为什么选这个语尾"));
    const tb = document.createElement("table"); tb.className = "kj-scene-table";
    tb.innerHTML = "<thead><tr><th>句子</th><th>谁说话</th><th>跟谁说</th><th>谁做动作</th><th>动作对谁</th><th>关系</th><th>为什么这样说</th></tr></thead>";
    const body = document.createElement("tbody");
    d.scenes.forEach(x => { const tr = document.createElement("tr"); const td0 = document.createElement("td"); td0.appendChild(kjEl("div", "kj-ko", x.ko)); td0.appendChild(kjEl("div", "kj-zh", x.zh)); if (typeof makeSpeakButton === "function") td0.querySelector(".kj-ko").appendChild(makeSpeakButton(x.ko)); tr.appendChild(td0); [x.speaker, x.listener, x.actor, x.target, x.relation, x.why].forEach(v => tr.appendChild(kjEl("td", "", v || "—"))); body.appendChild(tr); });
    tb.appendChild(body); const wrap = kjEl("div", "kj-scene-wrap"); wrap.appendChild(tb); sec.appendChild(wrap);
    const full = box.querySelector("details.kj-deep-full");
    if (full) { const sm = full.querySelector("summary"); if (sm) sm.after(sec); else full.prepend(sec); } else box.appendChild(sec);
  }
  /* 学前要求：替换成支持术语弹窗与返回的版本 */
  box.querySelectorAll(".kj-deep-sec").forEach(s => { const h = s.querySelector(".kj-deep-sec-h"); if (h && h.textContent.startsWith("① 学前")) { const old = s.lastChild; s.replaceChild(kjPrereqEl(d, refId), old); } });
  /* 七个按钮替换原四个 */
  const row = box.querySelector(".kj-deep-btns"), out = box.querySelector(".kj-deep-out");
  if (!row || !out) return box;
  row.innerHTML = ""; out.innerHTML = "";
  const show = (node, which) => { out.innerHTML = ""; out.appendChild(node); row.querySelectorAll("button").forEach(b => b.classList.toggle("is-on", b.dataset.w === which)); kjMasteryBump(own, "read"); };
  const L = (d.life || []).concat(d.moreLife || []), W = (d.work || []).concat(d.moreWork || []);
  const lifeR = L.length ? kjRotator(L, "🏠 生活场景") : null, workR = W.length ? kjRotator(W, "💼 工作场景") : null;
  const defs = [
    ["s", "🤔 我还是看不懂", d.simpler && d.simpler.text, () => kjSimplerEl(d, own)],
    ["z", "🐣 更简单", d.eli5 && d.eli5.text, () => kjEli5El(d)],
    ["t", "🪜 一步一步", (d.steps || []).length, () => kjStepsEl(d)],
    ["l", "🏠 更多生活例句", L.length, () => lifeR()],
    ["w", "💼 更多职场例句", W.length, () => workR()],
    ["n", "⚖️ 为什么不能用另一个", (d.compare && (d.compare.items || []).length) || (d.whyNot || []).length, () => kjWhyNotEl(d)],
    ["y", "✍️ 自己试试", (d.tryIt || []).length, () => kjTryEl(d, own)]
  ];
  defs.forEach(([w, label, has, fn]) => { if (!has) return; const b = kjBtn(label, "kj-chip", () => show(fn(), w)); b.dataset.w = w; row.appendChild(b); });
  return box;
};
/* 每条 keyPattern 下注明普查分类；有讲解的由 kj-core 的包装器接上深讲面板 */
const _kjPatternBoxV1 = window.patternBoxEl;
window.patternBoxEl = function (p, refId) {
  const box = _kjPatternBoxV1(p, refId);
  const c = kjCensusOf(refId);
  if (c && KJ_CAT_LABEL[c.cat] && !box.querySelector(".kj-deep")) box.appendChild(kjEl("div", "kj-cat-note", "🏷️ " + KJ_CAT_LABEL[c.cat]));
  if (c && (c.cat === "G" || c.cat === "R") && !box.querySelector(".kj-deep")) box.appendChild(kjEl("div", "kj-cat-note kj-cat-todo", "🏷️ 独立语法点（ID " + c.gid + "）：12 段式深讲尚未写好，先看上面的规则和本课讲解"));
  return box;
};

/* 普查统计 + 页面 */
function kjGrammarCensusStats() {
  const levelOf = ref => { const l = LESSONS[ref.split("::")[0]]; return l ? l.level : "?"; };
  const rows = {}, cats = {};
  Object.entries(window.KJ_CENSUS || {}).forEach(([ref, e]) => {
    cats[e.cat] = (cats[e.cat] || 0) + 1;
    if (e.cat !== "G") return;
    const lv = levelOf(ref); rows[lv] = rows[lv] || { total: 0, deep: 0, seven: 0, todo: [] };
    rows[lv].total++;
    const d = (window.KJ_GRAMMAR_DEEP || {})[ref];
    if (d) { rows[lv].deep++; if (d.why && d.simpler && d.eli5 && (d.steps || []).length && (d.life || []).length && (d.work || []).length && (d.compare || d.whyNot) && (d.tryIt || []).length) rows[lv].seven++; }
    else rows[lv].todo.push(ref + " " + e.gid);
  });
  const all = Object.values(rows).reduce((a, r) => ({ total: a.total + r.total, deep: a.deep + r.deep, seven: a.seven + r.seven }), { total: 0, deep: 0, seven: 0 });
  return { rows, cats, all, keyPatterns: Object.keys(window.KJ_CENSUS || {}).length };
}
window.kjGrammarCensusStats = kjGrammarCensusStats;
kjRegisterRoute("kj-grammar-census", function () {
  const body = kjScreen("kj-grammar-census", "Grammar", "语法覆盖普查（实时统计）", "首页", showDashboard);
  kjSavePos("kj-grammar-census");
  const s = kjGrammarCensusStats();
  const NAME = { G: "独立语法点", R: "重复 / 子规则（共用讲解页）", B: "基础概念（微课即讲解）", F: "固定表达", V: "词汇 / 用法", N: "非语法", S: "复习汇总" };
  body.appendChild(kjEl("div", "zone-intro", `全站 **${s.keyPatterns}** 条 keyPattern 由编者逐条分类（不是自动分类）。只有「独立语法点」需要 12 段式深讲；重复出现的语法共用一个讲解页，任何一课点开都能看到。**覆盖率只按独立语法点算**，一课有一个深讲不代表这课的语法都讲完了。`));
  const c = kjEl("div", "kj-card");
  c.appendChild(kjEl("div", "", `独立语法点 **${s.all.total}** 个 · 已有 12 段式深讲 **${s.all.deep}** 个（${(s.all.deep / s.all.total * 100).toFixed(1)}%）· 12 要素与七个按钮内容全部齐全 ${s.all.seven} 个 · 未写 ${s.all.total - s.all.deep} 个`));
  c.appendChild(kjEl("div", "kj-sub", Object.keys(NAME).map(k => `${NAME[k]} ${s.cats[k] || 0}`).join(" · ")));
  body.appendChild(c);
  const t = document.createElement("table"); t.className = "kj-table";
  const h = document.createElement("tr"); ["级别", "独立语法点", "有深讲", "覆盖率", "12 要素 + 七按钮齐全", "未写（语法 ID）"].forEach(x => { const th = document.createElement("th"); th.textContent = x; h.appendChild(th); }); t.appendChild(h);
  Object.keys(s.rows).forEach(lv => { const r = s.rows[lv]; const tr = document.createElement("tr"); [lv, r.total, r.deep, (r.deep / r.total * 100).toFixed(0) + "%", r.seven, r.todo.map(x => x.split(" ")[1]).join("、") || "—"].forEach(v => { const td = document.createElement("td"); td.textContent = v; tr.appendChild(td); }); t.appendChild(tr); });
  const sc = kjEl("div", "kj-table-scroll"); sc.appendChild(t); body.appendChild(sc);
});
