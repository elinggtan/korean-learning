/* kj-grammar-sub.js — 语法子规则页面：检索、讲解、练习、造句；主语法讲解页里也会出现入口 */
(function () {
  const R = KJ_SUB_RULES.map(r => ({ id: r[0], form: r[1], zh: r[2], ref: r[3], plain: r[4], cond: r[5], attach: r[6], cmp: r[7], ex: r[8], err: r[9], quiz: r[10], own: r[11] }));
  window.KJ_SUBS = R;
  const mcEx = r => ({ id: r.id + "-mc", type: "multiple-choice", promptZh: r.quiz[0], options: r.quiz[1], answer: r.quiz[1][0], explanation: r.quiz[2] });
  const errCtx = r => (r.err[0].match(/\(([^)]*)\)\s*$/) || [])[1];
  const errEx = r => ({ id: r.id + "-err", type: "multiple-choice", promptZh: `「${r.zh}」这个用法${errCtx(r) ? `（情境：${errCtx(r)}）` : ""}，哪一句对？`, options: [r.err[1], r.err[0].replace(/\s*\([^)]*\)\s*$/, "")], answer: r.err[1], explanation: r.err[2] });
  const ownEx = r => ({ id: r.id + "-own", type: "production", promptZh: r.own[0], answer: r.own[1], modelAnswers: [], checklist: ["用到 " + r.form, "意思符合使用条件"], explanation: "" });
  window.KJ_OWNER_LABELS = window.KJ_OWNER_LABELS || {}; window.KJ_OWNER_LABELS["zone-sub"] = "语法子规则";
  window.KJ_EXTRA_EXERCISE_SOURCES = window.KJ_EXTRA_EXERCISE_SOURCES || {};
  window.KJ_EXTRA_EXERCISE_SOURCES["zone-sub"] = () => R.flatMap(r => [mcEx(r), errEx(r), ownEx(r)]);
  const mainName = ref => { const [l, i] = ref.split("::"); const L = LESSONS[l], p = L && L.learn && (L.learn.keyPatterns || [])[+i]; return L ? `${L.titleZh || l}${p ? "：" + p.pattern : ""}` : ref; };

  kjRegisterRoute("kj-subgrammar", params => { const r = params && R.find(x => x.id === params.id); return r ? one(r) : list(); });
  function list() {
    const body = kjScreen("kj-subgrammar", "문법 세부 용법", "语法子规则：每个用法单独讲", "首页", showDashboard); kjSavePos("kj-subgrammar");
    body.appendChild(kjEl("div", "zone-intro", `共 ${R.length} 个用法。同一个形式有几种意思时，每种意思分开讲。例句为本站原创，由编者判断，没有经过母语者审校。`));
    const inp = document.createElement("input"); inp.className = "kj-input"; inp.placeholder = "搜索：다가、顺便、差点……"; inp.setAttribute("aria-label", "搜索子规则"); body.appendChild(inp);
    const box = kjEl("div", ""); body.appendChild(box);
    const draw = () => { const q = inp.value.trim().replace(/^-/, ""); box.innerHTML = ""; const hit = R.filter(r => !q || (r.form + r.zh + r.plain).includes(q)); hit.forEach(r => { const b = kjBtn("", "kj-lesson-row", () => kjOpen("kj-subgrammar", { id: r.id })); b.appendChild(kjEl("span", "kj-code", r.form)); b.appendChild(kjEl("span", "", r.zh)); box.appendChild(b); }); if (!hit.length) box.appendChild(kjEl("div", "review-empty-box", "没有找到。换个韩语形式或中文意思试试。")); };
    inp.addEventListener("input", e => { if (!e.isComposing) draw(); }); inp.addEventListener("compositionend", draw); draw();
  }
  function one(r) {
    const body = kjScreen("kj-subgrammar", r.form, r.zh, "语法子规则", () => kjOpen("kj-subgrammar")); kjSavePos("kj-subgrammar", { id: r.id });
    const sec = (h, t) => { const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", h)); if (t) c.appendChild(kjEl("div", "", t)); body.appendChild(c); return c; };
    sec("先这样理解", r.plain); sec("什么时候用", r.cond); sec("怎么接", r.attach); sec("和相近的比一比", r.cmp);
    const e = sec("例句"); r.ex.forEach(([ko, zh], i) => { const d = kjEl("div", "kj-ko", ko); d.appendChild(makeSpeakButton(ko)); e.appendChild(kjEl("div", "kj-sub", i ? "职场" : "生活")); e.appendChild(d); e.appendChild(kjEl("div", "kj-sub", zh)); const bb = kjBreakdownButton(ko); if (bb) e.appendChild(bb); });
    const w = sec("常见错误"); w.appendChild(kjEl("div", "kj-wrong-sent", "✗ " + r.err[0])); w.appendChild(kjEl("div", "kj-ko", "✓ " + r.err[1])); w.appendChild(kjEl("div", "kj-sub", r.err[2]));
    const p = sec("练习"); [mcEx(r), errEx(r)].forEach(x => p.appendChild(buildExerciseFromData(x, "zone-sub::" + x.id)));
    const o = sec("自己造一句"); const ox = ownEx(r); o.appendChild(buildExerciseFromData(ox, "zone-sub::" + ox.id));
    const m = sec("主要语法"); m.appendChild(kjBtn(mainName(r.ref) + " →", "kj-link", () => showLessonScreen(r.ref.split("::")[0])));
    const i = R.indexOf(r); if (R[i + 1]) body.appendChild(kjBtn("下一个：" + R[i + 1].form + " →", "kj-btn", () => kjOpen("kj-subgrammar", { id: R[i + 1].id })));
  }
  const prev = window.patternBoxEl;
  window.patternBoxEl = function (p, ref) { const box = prev(p, ref); const hit = R.filter(r => r.ref === ref); if (hit.length) { const w = kjEl("div", "kj-row"); w.appendChild(kjEl("span", "kj-sub", "相关用法：")); hit.forEach(r => w.appendChild(kjBtn(r.form, "kj-link", () => kjOpen("kj-subgrammar", { id: r.id })))); box.appendChild(w); } return box; };
})();
