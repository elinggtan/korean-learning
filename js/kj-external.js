/* 真实节目外链任务：12 步，一次一步。答完选择题以前不显示答案和中文解析。进度 kj_ext_v1 只存做题记录。 */
(function () {
  const KEY = "kj_ext_v1", DAY = 864e5, T = () => window.KJ_EXTERNAL_TASKS || [], R = () => readJSON(KEY, {}), W = s => writeJSON(KEY, s);
  const save = (id, f) => { const s = R(); f(s[id] = s[id] || { step: 0, pick: {}, note: {} }); W(s); };
  const due = r => !!(r && r.done && !r.rev && Date.now() - r.done >= 3 * DAY);
  const NAMES = ["听前关键词", "第一遍：不看字幕听", "判断主旨", "记录关键信息", "区分人物立场", "数字和时间", "重点表达", "语法分析", "自己复述", "说出观点", "中文解析", "延迟复习"];
  const kinds = [, , "主旨", "关键信息", "立场"];
  const qOf = (t, i) => i === 5 ? t.qs.find(q => q.k === "数字时间" || q.k === "事实依据") : t.qs.find(q => q.k === kinds[i]);
  if (typeof BACKUP_STORAGE_KEYS !== "undefined" && !BACKUP_STORAGE_KEYS.includes(KEY)) BACKUP_STORAGE_KEYS.push(KEY);
  window.kjExternal = { due, qOf, NAMES, dueCount: () => { const s = R(); return T().filter(t => due(s[t.id])).length; } };
  const link = t => { const a = document.createElement("a"); a.href = t.url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.className = "kj-btn"; a.textContent = "↗ 打开节目（要联网）"; return a; };
  const area = (id, k, ph) => { const x = document.createElement("textarea"); x.className = "kj-input"; x.rows = 4; x.placeholder = ph; x.setAttribute("aria-label", ph); x.value = ((R()[id] || {}).note || {})[k] || ""; x.addEventListener("input", () => save(id, r => { r.note[k] = x.value; })); return x; };
  const order = (t, q, salt) => { const o = [q.a].concat(q.wrong); let h = salt || 0; for (const c of t.id + q.k) h = (h * 31 + c.charCodeAt(0)) >>> 0; for (let i = o.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  function quiz(t, q, slot, salt) {
    const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", q.q)); const box = kjEl("div", "mc-options"), fb = kjEl("div", "kj-sub"); fb.setAttribute("role", "status");
    const show = pick => { [...box.children].forEach(b => { b.disabled = true; if (b.textContent === q.a) b.classList.add("is-correct"); else if (b.textContent === pick) b.classList.add("is-wrong"); }); fb.textContent = (pick === q.a ? "对。" : "答案：" + q.a + "。") + q.why; };
    order(t, q, salt).forEach(o => box.appendChild(kjBtn(o, "mc-option", () => { save(t.id, r => { r.pick[slot] = o; }); show(o); })));
    c.appendChild(box); c.appendChild(fb); const was = ((R()[t.id] || {}).pick || {})[slot]; if (was) show(was); return c;
  }
  kjRegisterRoute("kj-external", function (p) {
    const t = T().find(x => x.id === (p || {}).id); if (!t) return home();
    const r = R()[t.id] || { step: 0 }, i = Math.max(0, Math.min(11, p.step != null ? +p.step : r.step || 0));
    const body = kjScreen("kj-external", t.title, `${t.show} · ${t.date} · 第 ${i + 1} / 12 步`, "真实节目任务", () => kjOpen("kj-external")); kjSavePos("kj-external", { id: t.id, step: i });
    body.appendChild(kjEl("div", "kj-h2", NAMES[i]));
    if (t.cls === "part") body.appendChild(kjEl("div", "kj-note", "这一条还不完整：" + t.why + "。"));
    const card = kjEl("div", "kj-card"), range = `听 ${t.from}–${t.to}`;
    if (i === 0) t.words.forEach(([k, z]) => { const row = kjEl("div", "kj-row"); row.appendChild(kjBtn("🔊 " + k, "kj-chip", () => kjSound.play(k))); row.appendChild(kjEl("span", "", z)); card.appendChild(row); });
    if (i === 1) { card.appendChild(kjEl("div", "", range + "。先关掉字幕，也不要往下看页面上的文稿。只听一遍，写下听到的词就行。")); card.appendChild(link(t)); card.appendChild(area(t.id, "first", "第一遍听到的词")); }
    if (i >= 2 && i <= 5) { const q = qOf(t, i); if (q) { card.appendChild(kjEl("div", "kj-sub", i === 5 && q.k === "事实依据" ? "这一段不考数字，改为核对事实依据。" : range + "，可以再听一遍。")); card.appendChild(link(t)); body.appendChild(card); body.appendChild(quiz(t, q, "s" + i)); } else { card.appendChild(kjEl("div", "", "这一条没有核实过这类细节，不出题。把你听到的记下来。")); card.appendChild(area(t.id, "k" + i, "听到的信息")); } }
    if (i === 6) t.expr.forEach(([k, z]) => { const row = kjEl("div", "kj-row"); row.appendChild(kjEl("b", "", k)); row.appendChild(kjEl("span", "", z)); card.appendChild(row); });
    if (i === 7) t.gram.forEach(g => card.appendChild(kjEl("div", "", g)));
    if (i === 8) { card.appendChild(kjEl("div", "", "先大声说，再写。可以用这个骨架：" + t.retell)); card.appendChild(area(t.id, "retell", "我的复述")); }
    if (i === 9) { card.appendChild(kjEl("div", "", t.talk)); card.appendChild(kjEl("div", "kj-sub", "这里没有自动评分。对照：有没有观点、两个理由、一个让步。")); card.appendChild(area(t.id, "talk", "我的观点提纲")); }
    if (i === 10) { const need = [2, 3, 4, 5].filter(n => qOf(t, n) && !((r.pick || {})["s" + n])); if (need.length) card.appendChild(kjEl("div", "", "先答完：" + need.map(n => NAMES[n]).join("、") + "。答完才显示解析。")); else { card.appendChild(kjEl("div", "", t.zh)); t.qs.forEach(q => card.appendChild(kjEl("div", "kj-sub", `${q.k}：${q.a}。${q.why}`))); } }
    if (i === 11) { if (!r.done) { card.appendChild(kjEl("div", "", "记下今天完成。三天后回来，不看笔记重答一遍。")); card.appendChild(kjBtn("今天做完了", "check-btn", () => { const x = R()[t.id] || {}, miss = [2, 3, 4, 5].filter(n => qOf(t, n) && !((x.pick || {})["s" + n])); if (miss.length) return showToast("还有题没答：" + miss.map(n => NAMES[n]).join("、")); save(t.id, q => { q.done = Date.now(); }); kjOpen("kj-external", { id: t.id, step: 11 }); })); }
      else if (due(r)) { card.appendChild(kjEl("div", "", "不看前面的笔记，再听一遍后回答。")); card.appendChild(link(t)); body.appendChild(card); t.qs.forEach((q, n) => body.appendChild(quiz(t, q, "r" + n, 7))); body.appendChild(kjBtn("复习完成", "check-btn", () => { const x = R()[t.id]; if (t.qs.some((q, n) => !x.pick["r" + n])) return showToast("还有题没答"); save(t.id, q => { q.rev = Date.now(); }); kjOpen("kj-external"); })); }
      else card.appendChild(kjEl("div", "", r.rev ? "延迟复习也完成了。" : "已完成。" + new Date(r.done + 3 * DAY).toLocaleDateString("zh-CN") + " 起可以复习。")); }
    if (card.childNodes.length && !card.parentNode) body.appendChild(card);
    const nav = kjEl("div", "kj-row"); const go = n => { save(t.id, x => { x.step = n; }); kjOpen("kj-external", { id: t.id, step: n }); };
    if (i) nav.appendChild(kjBtn("← 上一步", "kj-btn kj-btn-ghost", () => go(i - 1))); if (i < 11) nav.appendChild(kjBtn("下一步 →", "check-btn", () => go(i + 1))); body.appendChild(nav);
  });
  function home() {
    const body = kjScreen("kj-external", "실제 방송 듣기", "C1–C2 真实节目任务", "首页", () => showDashboard()); kjSavePos("kj-external"); const s = R(), full = T().filter(t => t.cls === "full");
    body.appendChild(kjEl("div", "kj-card", `信息齐全的 ${full.length} 条，还缺一项信息的 ${T().length - full.length} 条。节目在电视台网站播放，本站不存音频。题目按官方文稿出，链接在 2026-12-22 打开过；以后失效就跳过。`));
    T().forEach(t => { const r = s[t.id]; const b = kjBtn("", "kj-lesson-row", () => kjOpen("kj-external", { id: t.id })); const d = kjEl("div"); d.appendChild(kjEl("div", "kj-h2", t.title)); d.appendChild(kjEl("div", "kj-sub", `${t.row} · ${t.genre} · ${t.date} · ${t.from}–${t.to}` + (t.cls === "part" ? " · 不完整" : "") + (due(r) ? " · 该复习了" : r && r.rev ? " · ✓ 已复习" : r && r.done ? " · ✓ 做过" : r ? ` · 做到第 ${(r.step || 0) + 1} 步` : ""))); b.appendChild(d); body.appendChild(b); });
    body.appendChild(kjEl("div", "kj-sub", "还没找到合格公开片段的体裁：" + (window.KJ_EXTERNAL_GAPS || []).join("、") + "。"));
  }
})();
