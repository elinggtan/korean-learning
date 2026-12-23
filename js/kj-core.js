/* =====================================================================
   kj-core.js — 2026-12 全站升级的核心引擎
   ---------------------------------------------------------------------
   加载顺序：index.html 主脚本 → 本文件 → 各 content-*.js → kj-study.js。
   全部在 DOMContentLoaded 之前执行完，所以 restoreLastPosition 看到的是
   升级后的数据与路由。

   本文件只做「引擎」：存储迁移、稳定题号、答案判定、错题本、掌握度、
   术语释义、逐句拆解、语法深讲面板、新题型、通用页面容器、首页路线。
   教学内容全部在 content-*.js 里。
   ===================================================================== */

/* ---------------------------------------------------------------------
   0. 新存储键 —— 全部 kj_ 前缀，全部进备份
--------------------------------------------------------------------- */
const KJ_SCHEMA_KEY = "kj_schema_version";
const KJ_SCHEMA_CURRENT = 3; // v2: 敬语专区题号；v3: 易混专区题号
const STORAGE_PROFILE = "kj_profile_v1";          // 引导、路线、诊断、每日时长
const STORAGE_MASTERY = "kj_mastery_v1";          // 知识点 → 掌握阶段
const STORAGE_WRONG_HISTORY = "kj_wrong_history_v1"; // 已解决 / 因题目修订撤下的错题
const STORAGE_DELAYED = "kj_delayed_tasks_v1";    // 隔日迁移题队列
const STORAGE_DIARY = "kj_diary_v1";
const STORAGE_TOPIK = "kj_topik_v1";
const STORAGE_DAILY = "kj_daily_v1";
const STORAGE_LISTEN = "kj_listening_v1";
const STORAGE_GRAD = "kj_graduation_v1";
const STORAGE_BUSINESS = "kj_business_v1";
const STORAGE_PRE_MIGRATION = "kj_pre_migration_backup_v2"; // 迁移前快照（不进备份，避免套娃）

[KJ_SCHEMA_KEY, STORAGE_PROFILE, STORAGE_MASTERY, STORAGE_WRONG_HISTORY, STORAGE_DELAYED,
 STORAGE_DIARY, STORAGE_TOPIK, STORAGE_DAILY, STORAGE_LISTEN, STORAGE_GRAD, STORAGE_BUSINESS, "kj-topik-practiced-v1"]
  .forEach(k => { if (!BACKUP_STORAGE_KEYS.includes(k)) BACKUP_STORAGE_KEYS.push(k); });

function kjToday() { return todayISODate(); }
function kjAddDays(n, from) {
  const d = from ? new Date(from + "T00:00:00") : new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function kjEl(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) setRichText(e, text);
  return e;
}
function kjBtn(label, cls, onClick) {
  const b = document.createElement("button"); b.type = "button";
  b.className = cls || "kj-btn"; setRichText(b, label);
  if (onClick) b.addEventListener("click", onClick);
  return b;
}

/* ---------------------------------------------------------------------
   1. 版本迁移（§2.4 / §2.5）
   ---------------------------------------------------------------------
   旧错题键是「数组下标」。敬语专区的 12 题在 2026-12 审核里重写了 5 题、
   调整顺序并加了 id。下表把旧键映射到新键；被重写的题标 "retired"：
   从待复习队列撤下，原记录进历史并打「题目已修订，请重练」标签，
   不计入薄弱项。迁移前把所有 kj_* 键快照到 STORAGE_PRE_MIGRATION。
   幂等：同一键只会被移动一次；重复执行不产生重复记录。
--------------------------------------------------------------------- */
const LEGACY_KEY_MAP = {
  "zone-honorific::practice::0": "retired",
  "zone-honorific::practice::1": "retired",
  "zone-honorific::practice::2": "zone-honorific::practice::h-q3",
  "zone-honorific::practice::3": "retired",
  "zone-honorific::practice::4": "zone-honorific::practice::h-q5",
  "zone-honorific::practice::5": "retired",
  "zone-honorific::practice::6": "zone-honorific::practice::h-q7",
  "zone-honorific::practice::7": "zone-honorific::practice::h-q8",
  "zone-honorific::practice::8": "zone-honorific::practice::h-q9",
  "zone-honorific::practice::9": "retired",
  "zone-honorific::practice::10": "zone-honorific::practice::h-q11",
  "zone-honorific::practice::11": "zone-honorific::practice::h-q12"
};
const RETIRED_REASON = "题目已在 2026-12 审核中修订（原题有歧义或解释不准确），旧错判不计入薄弱项，请用新题重练。";

function kjRunMigrations() {
  const ver = parseInt(localStorage.getItem(KJ_SCHEMA_KEY) || "1", 10);
  if (ver >= KJ_SCHEMA_CURRENT) return { ran: false, from: ver };
  /* snapshot, once per migration target */
  try {
    if (!localStorage.getItem(STORAGE_PRE_MIGRATION)) {
      const dump = { takenAt: new Date().toISOString(), fromVersion: ver, data: {} };
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("kj_") && k !== STORAGE_PRE_MIGRATION) dump.data[k] = localStorage.getItem(k);
      }
      localStorage.setItem(STORAGE_PRE_MIGRATION, JSON.stringify(dump));
    }
  } catch (e) { /* quota: migration still runs, snapshot is best-effort */ }

  const wa = getWrongAnswers();
  const hist = readJSON(STORAGE_WRONG_HISTORY, { items: [] });
  const seen = new Set(hist.items.map(h => h.key + "|" + h.ts));
  let moved = 0, retired = 0;
  Object.keys(LEGACY_KEY_MAP).forEach(oldKey => {
    if (!wa[oldKey]) return;
    const target = LEGACY_KEY_MAP[oldKey];
    const rec = wa[oldKey];
    if (target === "retired") {
      const sig = oldKey + "|" + rec.ts;
      if (!seen.has(sig)) { hist.items.push(Object.assign({ key: oldKey, status: "revised", note: RETIRED_REASON, movedAt: Date.now() }, rec)); seen.add(sig); }
      retired++;
    } else if (!wa[target]) {
      wa[target] = Object.assign({}, rec, { migratedFrom: oldKey }); moved++;
    }
    delete wa[oldKey];
  });
  /* v3：易混专区旧键用「筛选后的下标」，切换等级标签时同一题会得到不同的键。
     改为每组的稳定小测 id（<组id>-q）。原专区每组只有一题，所以映射是确定的。 */
  Object.keys(wa).forEach(k => {
    const m = /^zone-confusing::([^:]+)::(\d+)$/.exec(k);
    if (!m) return;
    const target = `zone-confusing::${m[1]}::${m[1]}-q`;
    if (!wa[target]) { wa[target] = Object.assign({}, wa[k], { migratedFrom: k }); moved++; }
    delete wa[k];
  });
  writeJSON(STORAGE_WRONG_ANSWERS, wa);
  writeJSON(STORAGE_WRONG_HISTORY, hist);
  /* progress shape guard: older exports sometimes lacked completedLessons */
  const p = getProgress();
  if (!Array.isArray(p.completedLessons)) { p.completedLessons = []; saveProgress(p); }
  if (!Array.isArray(p.skippedByTest)) { p.skippedByTest = []; saveProgress(p); }
  localStorage.setItem(KJ_SCHEMA_KEY, String(KJ_SCHEMA_CURRENT));
  const prof = getProfile();
  if (retired) { prof.revisedNotice = retired; saveProfile(prof); }
  return { ran: true, from: ver, moved, retired };
}

/* An old backup has no kj_schema_version; after importing it, the migration
   must run again on the imported data, so drop the marker first. */
importLearningDataFromFile = function (file) {
  const reader = new FileReader();
  reader.onload = () => {
    let parsed;
    try { parsed = JSON.parse(reader.result); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("bad shape"); }
    catch (e) { showToast("文件格式不正确。"); return; }
    const known = Object.keys(parsed).filter(k => k.startsWith("kj_"));
    if (!known.length) { showToast("这个文件里没有 Korean Journey 的学习记录。"); return; }
    if (!confirm(`将导入 ${known.length} 项学习记录，并覆盖当前设备上的同名记录。导入前会先自动保存一份当前数据快照。确定继续吗？`)) return;
    try {
      const snap = {}; BACKUP_STORAGE_KEYS.forEach(k => { const v = localStorage.getItem(k); if (v !== null) snap[k] = v; });
      localStorage.setItem("kj_pre_import_snapshot", JSON.stringify({ at: new Date().toISOString(), data: snap }));
    } catch (e) {}
    BACKUP_STORAGE_KEYS.forEach(key => { if (Object.prototype.hasOwnProperty.call(parsed, key)) { try { localStorage.setItem(key, parsed[key]); } catch (e) {} } });
    if (!Object.prototype.hasOwnProperty.call(parsed, KJ_SCHEMA_KEY)) localStorage.removeItem(KJ_SCHEMA_KEY);
    /* 旧备份没有路线记录：让路线迁移按导入的进度重新算一次位置（不动本人确认过的课） */
    if (!Object.prototype.hasOwnProperty.call(parsed, "kj_route_v1")) { const r = readJSON("kj_route_v1", null); if (r) writeJSON("kj_route_v1", Object.assign(r, { v: 0 })); }
    showToast("导入完成，即将刷新页面并自动检查数据版本。");
    setTimeout(() => window.location.reload(), 800);
  };
  reader.onerror = () => showToast("无法读取文件。");
  reader.readAsText(file);
};

/* ---------------------------------------------------------------------
   2. Profile（引导 / 路线 / 诊断 / 每日时长）
--------------------------------------------------------------------- */
function getProfile() {
  return Object.assign({ onboarded: false, route: "basics", startPoint: null, diag: {}, dailyMinutes: 60, createdAt: null }, readJSON(STORAGE_PROFILE, {}));
}
function saveProfile(p) { writeJSON(STORAGE_PROFILE, p); }

/* ---------------------------------------------------------------------
   3. 答案判定（§6.3：开放回答不能只按字符串完全一致判错）
--------------------------------------------------------------------- */
function kjNorm(s) {
  return String(s == null ? "" : s).normalize("NFC").trim().toLowerCase()
    .replace(/[.,!?。，！？~·'"“”‘’…:;：；()（）\[\]]/g, "").replace(/\s+/g, " ").trim();
}
function kjNoSpace(s) { return kjNorm(s).replace(/\s/g, ""); }
function kjAnswerList(ex) {
  return [ex.answer].concat(ex.acceptAnswers || [], ex.modelAnswers || []).filter(a => a != null && a !== "");
}
const kjIsDictation = ex => /dictation/.test(ex.type || "") || (ex.type === "typing" && !!ex.audioText);
/* returns "exact" | "spacing" | "sametime" | null */
function kjMatch(given, ex) {
  const list = kjAnswerList(ex);
  if (list.some(a => kjNorm(a) === kjNorm(given))) return "exact";
  if (list.some(a => kjNoSpace(a) === kjNoSpace(given))) return "spacing";
  /* 세 시 반 / 세 시 삼십 분 是同一时间，翻译和造句都算对；听写要写听到的那一句，不套用 */
  if (window.kjSameTime && !kjIsDictation(ex) && list.some(a => kjSameTime(a, given))) return "sametime";
  return null;
}

/* ---------------------------------------------------------------------
   4. 错题本（§6.4）：原答、参考答、为什么错、知识点、重做、下次日期
   ---------------------------------------------------------------------
   间隔：1 → 3 → 7 → 14 → 30 天。答错回到 1 天。连续答对走完阶梯后移入历史。
   兼容：旧记录只有 {lessonId,type,ts}，读取时补默认值，不改旧字段。
--------------------------------------------------------------------- */
const KJ_WRONG_LADDER = [1, 3, 7, 14, 30];
window.recordAnswerResult = function (lessonId, key, type, isCorrect, detail) {
  /* 诊断题不进错题本：还没学过的内容答错是正常的 */
  if (String(key).startsWith("diag::")) return;
  const wa = getWrongAnswers();
  const d = detail || {};
  if (!isCorrect) {
    const prev = wa[key] || {};
    wa[key] = Object.assign({}, prev, {
      lessonId, type, ts: Date.now(),
      attempts: (prev.attempts || 0) + 1, stage: 0, due: kjAddDays(1),
      given: d.given != null ? String(d.given) : prev.given,
      expected: d.expected != null ? String(d.expected) : prev.expected,
      prompt: d.prompt != null ? String(d.prompt) : prev.prompt,
      explanation: d.explanation != null ? String(d.explanation) : prev.explanation,
      refId: d.refId || prev.refId || null
    });
  } else if (wa[key]) {
    const rec = wa[key];
    const stage = (typeof rec.stage === "number" ? rec.stage : 0) + 1;
    if (stage >= KJ_WRONG_LADDER.length) {
      const hist = readJSON(STORAGE_WRONG_HISTORY, { items: [] });
      hist.items.push(Object.assign({ key, status: "resolved", resolvedAt: Date.now() }, rec));
      writeJSON(STORAGE_WRONG_HISTORY, hist);
      delete wa[key];
    } else {
      rec.stage = stage; rec.due = kjAddDays(KJ_WRONG_LADDER[stage]); rec.lastCorrectAt = Date.now();
    }
  }
  writeJSON(STORAGE_WRONG_ANSWERS, wa);
  if (isCorrect && detail && detail.masteryId) kjMasteryBump(detail.masteryId, detail.masteryLevel || "recognized");
};
function kjWrongDue() {
  const wa = getWrongAnswers(); const today = kjToday();
  return Object.keys(wa).filter(k => (wa[k].due || today) <= today).map(k => Object.assign({ key: k }, wa[k]));
}
function kjWrongAll() { const wa = getWrongAnswers(); return Object.keys(wa).map(k => Object.assign({ key: k }, wa[k])); }

/* Resolve a stored key back to its exercise so it can be redone. */
function kjFindExercise(key) {
  const parts = String(key).split("::");
  const owner = parts[0], kind = parts[1], ref = parts.slice(2).join("::");
  const pick = (arr) => {
    if (!Array.isArray(arr)) return null;
    const byId = arr.find(e => e && e.id === ref);
    if (byId) return byId;
    const i = parseInt(ref, 10);
    return Number.isInteger(i) && String(i) === ref ? arr[i] || null : null;
  };
  if (LESSONS[owner] && kind === "practice") return pick(LESSONS[owner].practice && LESSONS[owner].practice.exercises);
  if (owner === "zone-honorific") return pick(HONORIFIC_EXERCISES);
  if (owner === "zone-mistakes" && typeof MISTAKE_EXERCISES !== "undefined") return pick(MISTAKE_EXERCISES);
  if (owner === "zone-culture" && typeof CULTURE_EXERCISES !== "undefined") return pick(CULTURE_EXERCISES);
  if (owner === "zone-builder" && typeof BUILDER_EXERCISES !== "undefined") return pick(BUILDER_EXERCISES);
  if (window.KJ_EXTRA_EXERCISE_SOURCES && window.KJ_EXTRA_EXERCISE_SOURCES[owner]) return pick(window.KJ_EXTRA_EXERCISE_SOURCES[owner]());
  return null;
}
function kjOwnerLabel(owner) {
  if (LESSONS[owner]) return `${LESSONS[owner].level || ""} ${LESSONS[owner].titleZh}`;
  const z = { "zone-honorific": "敬语专区", "zone-mistakes": "常见错误", "zone-culture": "地道韩语", "zone-builder": "造句器", "zone-particle": "助词训练" };
  return z[owner] || (window.KJ_OWNER_LABELS && window.KJ_OWNER_LABELS[owner]) || owner;
}

/* ---------------------------------------------------------------------
   5. 掌握度（§6.3）：未学 → 已读 → 能理解 → 能辨认 → 能输出 → 延迟复测通过
   只看过讲解或选对选择题不能算掌握：「能输出」只来自输出题，
   「延迟复测通过」只来自隔日迁移题。
--------------------------------------------------------------------- */
const KJ_MASTERY_LEVELS = ["unlearned", "read", "understood", "recognized", "produced", "delayed"];
const KJ_MASTERY_LABEL = { unlearned: "未学", read: "已读", understood: "能理解", recognized: "能辨认", produced: "能输出", delayed: "延迟复测通过" };
function getMastery() { return readJSON(STORAGE_MASTERY, {}); }
function kjMasteryOf(id) { const m = getMastery()[id]; return m ? m.level : "unlearned"; }
function kjMasteryBump(id, level) {
  if (!id || !KJ_MASTERY_LEVELS.includes(level)) return;
  const all = getMastery();
  const cur = all[id] || { level: "unlearned", history: [] };
  const rank = (l) => KJ_MASTERY_LEVELS.indexOf(l);
  /* "delayed" requires an earlier "produced" or "recognized" day; otherwise cap */
  if (rank(level) > rank(cur.level)) cur.level = level;
  cur.history = (cur.history || []).concat([{ level, at: kjToday() }]).slice(-30);
  all[id] = cur; writeJSON(STORAGE_MASTERY, all);
}
function kjLessonMasteryId(lessonId) { return "lesson:" + lessonId; }

/* ---------------------------------------------------------------------
   6. 富文本扩展：[[术语]] 可点击查看白话定义（§3.3）
   ---------------------------------------------------------------------
   setRichText 是全站唯一的文案渲染入口，所以在这里扩展一次即可覆盖所有课程。
   语法：[[词干]] 或 [[显示文字|词干]]。术语表 KJ_GLOSSARY 在 content-foundations.js。
   找不到的术语按普通文字显示，不会产生假链接。
--------------------------------------------------------------------- */
let KJ_EXAM_MODE = false; // 考试与盲听期间隐藏拆句与术语提示
const _kjOrigSetRichText = setRichText;
window.setRichText = function (el, text) {
  const s = String(text == null ? "" : text);
  if (s.indexOf("[[") < 0) return _kjOrigSetRichText(el, s);
  el.textContent = "";
  const re = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  let last = 0, m;
  while ((m = re.exec(s)) !== null) {
    if (m.index > last) { const span = document.createElement("span"); _kjOrigSetRichText(span, s.slice(last, m.index)); while (span.firstChild) el.appendChild(span.firstChild); }
    const shown = m[1], term = (m[2] || m[1]).trim();
    const g = (window.KJ_GLOSSARY || {})[term];
    if (g && !KJ_EXAM_MODE) {
      const b = document.createElement("button"); b.type = "button"; b.className = "kj-term"; b.textContent = shown;
      b.title = "点击查看白话解释";
      b.addEventListener("click", (e) => { e.stopPropagation(); kjShowTerm(term, b); });
      el.appendChild(b);
    } else el.appendChild(document.createTextNode(shown));
    last = m.index + m[0].length;
  }
  if (last < s.length) { const span = document.createElement("span"); _kjOrigSetRichText(span, s.slice(last)); while (span.firstChild) el.appendChild(span.firstChild); }
  return el;
};
function kjShowTerm(term, anchor) {
  const g = (window.KJ_GLOSSARY || {})[term];
  if (!g) return;
  kjCloseTerm();
  const pop = kjEl("div", "kj-term-pop");
  pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", term);
  pop.appendChild(kjEl("div", "kj-term-h", "📗 " + term + (g.ko ? `（${g.ko}）` : "")));
  pop.appendChild(kjEl("div", "kj-term-def", g.def));
  (g.examples || []).forEach(ex => {
    const row = kjEl("div", "kj-term-ex");
    const ko = kjEl("span", "kj-ko", ex.ko); ko.appendChild(makeSpeakButton(ex.ko.replace(/[→\-+]/g, " ")));
    row.appendChild(ko); if (ex.zh) row.appendChild(kjEl("span", "kj-zh", " " + ex.zh));
    pop.appendChild(row);
  });
  if (g.lessonId && LESSONS[g.lessonId]) pop.appendChild(kjBtn(`去学：${LESSONS[g.lessonId].titleZh} →`, "kj-link", () => { kjCloseTerm(); showLessonScreen(g.lessonId); }));
  pop.appendChild(kjBtn("关闭", "kj-btn kj-btn-ghost", kjCloseTerm));
  document.body.appendChild(pop);
  const r = anchor.getBoundingClientRect();
  const top = window.scrollY + r.bottom + 6;
  pop.style.top = top + "px";
  pop.style.left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 8)) + "px";
  pop.querySelector("button.kj-btn").focus();
  setTimeout(() => document.addEventListener("click", kjTermOutside), 0);
}
function kjTermOutside(e) { if (!e.target.closest(".kj-term-pop")) kjCloseTerm(); }
function kjCloseTerm() { document.querySelectorAll(".kj-term-pop").forEach(p => p.remove()); document.removeEventListener("click", kjTermOutside); }
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { kjCloseTerm(); kjCloseModal(); } });

/* ---------------------------------------------------------------------
   7. 逐句拆解（§3.6）
   ---------------------------------------------------------------------
   KJ_BREAKDOWNS（content-grammar.js）以「去标点后的韩文」为键。只有校对过的
   句子才显示「拆解这句话」按钮——未收录的句子不显示按钮，绝不现场伪造词形分析。
--------------------------------------------------------------------- */
function kjBreakdownFor(ko) {
  const B = window.KJ_BREAKDOWNS || {};
  return B[kjNoSpace(ko)] || null;
}
function kjBreakdownButton(ko) {
  if (KJ_EXAM_MODE) return null;
  const bd = kjBreakdownFor(ko);
  if (!bd) return null;
  const wrap = kjEl("div", "kj-bd-wrap");
  const btn = kjBtn("🔍 拆解这句话", "kj-chip");
  let open = false, panel = null;
  btn.setAttribute("aria-expanded", "false");
  btn.addEventListener("click", () => {
    open = !open; btn.setAttribute("aria-expanded", String(open));
    if (open) { panel = kjBreakdownPanel(bd); wrap.appendChild(panel); } else if (panel) { panel.remove(); panel = null; }
  });
  wrap.appendChild(btn);
  return wrap;
}
function kjBreakdownPanel(bd) {
  const p = kjEl("div", "kj-bd");
  const top = kjEl("div", "kj-bd-ko", bd.ko); top.appendChild(makeSpeakButton(bd.ko)); p.appendChild(top);
  const tbl = document.createElement("table"); tbl.className = "kj-bd-table";
  const head = document.createElement("tr");
  ["片段", "原形", "意思", "变化与原因"].forEach(h => { const th = document.createElement("th"); th.textContent = h; head.appendChild(th); });
  tbl.appendChild(head);
  bd.segs.forEach(sg => {
    const tr = document.createElement("tr");
    const c1 = document.createElement("td"); c1.className = "kj-ko"; c1.textContent = sg.t; c1.appendChild(makeSpeakButton(sg.t));
    const c2 = document.createElement("td"); c2.className = "kj-ko"; c2.textContent = sg.base || "—";
    const c3 = document.createElement("td"); setRichText(c3, sg.zh || "");
    const c4 = document.createElement("td"); setRichText(c4, sg.why || "");
    if (sg.ref && LESSONS[sg.ref.split("::")[0]]) {
      const l = LESSONS[sg.ref.split("::")[0]];
      c4.appendChild(document.createElement("br"));
      c4.appendChild(kjBtn(`🔗 ${l.titleZh}`, "kj-link", () => showLessonScreen(l.id)));
    }
    tr.appendChild(c1); tr.appendChild(c2); tr.appendChild(c3); tr.appendChild(c4);
    tbl.appendChild(tr);
  });
  const sc = kjEl("div", "kj-table-scroll"); sc.appendChild(tbl); p.appendChild(sc);
  p.appendChild(kjEl("div", "kj-bd-nat", "自然译文：" + bd.zh));
  if (bd.en) {
    const enBtn = kjBtn("显示英文（可选）", "kj-link");
    enBtn.addEventListener("click", () => { enBtn.replaceWith(kjEl("div", "kj-bd-en", "English: " + bd.en)); });
    p.appendChild(enBtn);
  }
  if (bd.note) p.appendChild(kjEl("div", "kj-note", "💡 " + bd.note));
  return p;
}
/* dialogue lines everywhere get the button when a verified breakdown exists */
const _kjOrigDialogueLineEl = dialogueLineEl;
window.dialogueLineEl = function (line) {
  const el = _kjOrigDialogueLineEl(line);
  const b = kjBreakdownButton(line.ko);
  if (b) { const t = el.querySelector(".sentence-text") || el; t.appendChild(b); }
  return el;
};

/* ---------------------------------------------------------------------
   8. 题型（§7.1）：原有 5 种 + 输出 production / 改错 correction /
      多选 multi-select / 口答 oral；phase:"delayed" = 隔日新场景题
   ---------------------------------------------------------------------
   原 mc / listening / typing 构造器在这里重写一次，只为把「原答、参考答、
   解释」交给错题本，并支持 acceptAnswers。DOM 类名与原版完全一致。
--------------------------------------------------------------------- */
function kjPromptEl(ex) {
  const prompt = document.createElement("div"); prompt.className = "exercise-prompt"; setRichText(prompt, ex.prompt || "");
  if (ex.audioText) prompt.appendChild(makeSpeakButton(ex.audioText));
  if (ex.promptZh) { const zh = document.createElement("div"); zh.className = "exercise-prompt-zh"; setRichText(zh, ex.promptZh); prompt.appendChild(zh); }
  return prompt;
}
function kjDetail(ex, given, key) {
  return { given, expected: Array.isArray(ex.answer) ? ex.answer.join(" / ") : ex.answer, prompt: (ex.promptZh || ex.prompt || ex.audioText || ""), explanation: ex.explanation || "", refId: ex.refId || null,
    masteryId: kjLessonMasteryId(keyOwnerId(key)), masteryLevel: ex.skill === "output" ? "produced" : "recognized" };
}
function kjAfterAnswer(box, ex) {
  const ko = ex.breakdownKo || (ex.type === "listening-choice" ? ex.audioText : null);
  if (ko) { const b = kjBreakdownButton(ko); if (b) box.appendChild(b); }
}
/* 作答结果统一从这里走：先记录，再在题框上发 kj-answer 事件。
   mode：text 看字作答 / heard 真的听到声音 / tone 听了但语调没确认 / reading 改成看原文 / nosound 设备没声音 / unheard 没按播放 */
window.kjReport = function (box, key, type, ok, d) {
  const s = box.dataset || {}, mode = !/listen/.test(type) ? "text" : s.reading ? "reading" : s.heard ? (s.tone && s.toneOk !== "1" ? "tone" : "heard") : s.nosound ? "nosound" : "unheard";
  window.kjLastExBox = box; recordAnswerResult(keyOwnerId(key), key, type, ok, Object.assign({}, d, { mode }));
  box.dispatchEvent(new CustomEvent("kj-answer", { bubbles: true, detail: { key, type, ok, given: d && d.given, mode } }));
};
/* 钟点题：说出错在哪一块（漏听 반 / 把 세 听成 네） */
function kjWhyTail(given, ex) {
  if (!window.kjTimeWhy) return "";
  const heard = !!ex.audioText, a = Array.isArray(ex.answer) ? "" : ex.answer;
  if (heard && /dictation|typing/.test(ex.type) && kjSameTime(given, a)) return "\n\n时间是一样的，但录音念的是「" + a + "」。听写要写听到的那一句。";
  const t = kjTimeWhy(given, a, heard); return t ? `\n\n你${/choice/.test(ex.type) ? "选" : "写"}的「${given}」：${t}。` : "";
}
function kjChoiceBuilder(kind) {
  return function (ex, key) {
    const box = document.createElement("div"); box.className = "exercise-box";
    let prompt;
    if (kind === "listening-choice") {
      prompt = document.createElement("div"); prompt.className = "exercise-prompt";
      setRichText(prompt, ex.promptZh ? "🔊 " + ex.promptZh : "🔊 听录音，选出正确答案");
      prompt.appendChild(makeSpeakButton(ex.audioText));
    } else prompt = kjPromptEl(ex);
    const opts = document.createElement("div"); opts.className = "mc-options";
    const explain = document.createElement("div"); explain.className = "exercise-explanation"; explain.style.display = "none";
    let answered = false;
    (ex.keepOrder ? ex.options.slice() : shuffleArray(ex.options)).forEach(optText => {
      const btn = document.createElement("button"); btn.className = "mc-option"; btn.textContent = optText;
      btn.addEventListener("click", () => {
        if (answered) return; answered = true;
        const correct = answersMatch(optText, ex.answer);
        btn.classList.add(correct ? "is-correct" : "is-wrong");
        if (!correct) opts.querySelectorAll(".mc-option").forEach(b => { if (answersMatch(b.textContent, ex.answer)) b.classList.add("is-correct"); });
        const why = correct ? "" : ex.optionWhy && ex.optionWhy[optText] ? `\n\n你选的「${optText}」：${ex.optionWhy[optText]}` : kjWhyTail(optText, ex);
        renderFeedback(explain, correct, ex.answer, (ex.explanation || "") + why);
        kjReport(box, key, kind, correct, kjDetail(ex, optText, key));
        kjAfterAnswer(box, ex);
        box.appendChild(kjRetryBtn(box, ex, key));
      });
      opts.appendChild(btn);
    });
    box.appendChild(prompt); box.appendChild(opts); box.appendChild(explain);
    return box;
  };
}
function kjRetryBtn(box, ex, key) {
  return kjBtn("↺ 重做这题", "kj-link kj-retry", () => { const fresh = buildExerciseFromData(ex, key); box.replaceWith(fresh); });
}
window.buildMultipleChoice = kjChoiceBuilder("multiple-choice");
window.buildListeningChoice = kjChoiceBuilder("listening-choice");
window.buildTyping = function (ex, key) {
  const box = document.createElement("div"); box.className = "exercise-box";
  const prompt = kjPromptEl(ex);
  if (ex.hintZh) { const hint = document.createElement("div"); hint.className = "vocab-note"; setRichText(hint, "提示：" + ex.hintZh); box.appendChild(hint); }
  const input = document.createElement("input"); input.type = "text"; input.className = "text-input"; input.placeholder = "请输入...";
  input.setAttribute("aria-label", "答案"); input.lang = "ko";
  const checkBtn = document.createElement("button"); checkBtn.className = "check-btn"; checkBtn.textContent = "确认";
  const explain = document.createElement("div"); explain.className = "exercise-explanation"; explain.style.display = "none";
  const check = () => {
    if (!input.value.trim()) { input.focus(); return; }
    const m = kjMatch(input.value, ex);
    const correct = !!m;
    input.classList.remove("is-correct", "is-wrong"); input.classList.add(correct ? "is-correct" : "is-wrong");
    const extra = m === "spacing" ? "（意思正确，注意空格：参考写法「" + ex.answer + "」）" : m === "sametime" ? "（반 和 삼십 분 是同一时间，两种都对）" : !m && window.kjTimeWhy ? kjWhyTail(input.value, ex) : "";
    const alts = (ex.acceptAnswers || []).length && correct ? "" : "";
    renderFeedback(explain, correct, ex.answer, (ex.explanation || "") + extra + alts);
    kjReport(box, key, "typing", correct, kjDetail(ex, input.value, key));
    kjAfterAnswer(box, ex);
  };
  checkBtn.addEventListener("click", check);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) check(); });
  box.insertBefore(prompt, box.firstChild); box.appendChild(input); box.appendChild(checkBtn); box.appendChild(explain);
  return box;
};

/* 改错：给出错句，学习者写出改正后的整句。接受多种改法；不一致时先给参考，
   再让学习者对照「为什么错」自查，而不是直接判零。 */
function kjBuildCorrection(ex, key) {
  const box = kjEl("div", "exercise-box kj-ex-correction");
  const p = kjEl("div", "exercise-prompt");
  p.appendChild(kjEl("div", "kj-wrong-sent", "❌ " + ex.prompt));
  if (ex.promptZh) p.appendChild(kjEl("div", "exercise-prompt-zh", ex.promptZh));
  box.appendChild(p);
  kjOpenAnswerArea(box, ex, key, "correction");
  return box;
}
/* 输出：无提示造句 / 回答问题 */
function kjBuildProduction(ex, key) {
  const box = kjEl("div", "exercise-box kj-ex-production");
  box.appendChild(kjEl("div", "kj-ex-tag", ex.delayedTag ? "🗓 隔日新场景" : "✍️ 独立输出"));
  box.appendChild(kjPromptEl(ex));
  kjOpenAnswerArea(box, ex, key, "production");
  return box;
}
function kjOpenAnswerArea(box, ex, key, kind) {
  const ta = document.createElement("textarea"); ta.className = "kj-textarea"; ta.rows = ex.rows || 2; ta.lang = "ko";
  ta.placeholder = ex.placeholderZh || "用韩语写下你的回答……"; ta.setAttribute("aria-label", "你的回答");
  const btn = kjBtn("提交", "check-btn");
  const fb = kjEl("div", "kj-open-fb"); fb.style.display = "none";
  btn.addEventListener("click", () => {
    const val = ta.value.trim();
    if (!val) { ta.focus(); return; }
    fb.innerHTML = ""; fb.style.display = "block";
    const m = kjMatch(val, ex);
    if (m) {
      fb.appendChild(kjEl("div", "is-correct-fb exercise-explanation", "✅ 和参考说法一致。" + (m === "spacing" ? "（注意空格）" : m === "sametime" ? "（반 和 삼십 분 是同一时间，两种都对）" : "") + (ex.explanation ? "　" + ex.explanation : "")));
      kjReport(box, key, kind, true, Object.assign(kjDetail(ex, val, key), { masteryLevel: kind === "production" ? "produced" : "recognized" }));
      kjAfterAnswer(box, ex);
      return;
    }
    /* not identical: show references + checklist, learner decides */
    fb.appendChild(kjEl("div", "kj-open-h", "你的回答和参考说法不完全一样——这不代表错。请对照下面自查："));
    const refs = kjAnswerList(ex);
    const ul = kjEl("ul", "kj-ref-list");
    refs.forEach(r => { const li = kjEl("li", "kj-ko", r); li.appendChild(makeSpeakButton(r)); const bb = kjBreakdownButton(r); if (bb) li.appendChild(bb); ul.appendChild(li); });
    fb.appendChild(kjEl("div", "kj-sub", refs.length > 1 ? "参考说法（都可以）：" : "参考说法："));
    fb.appendChild(ul);
    if (ex.explanation) fb.appendChild(kjEl("div", "kj-note", "💡 " + ex.explanation));
    const cl = ex.checklist || ["句尾语体和对象关系相符", "动作是谁做的、指向谁，敬语方向正确", "时态与情境一致", "回答了题目要求的内容"];
    const checks = [];
    const clBox = kjEl("div", "kj-checklist");
    cl.forEach(c => { const lab = document.createElement("label"); const cb = document.createElement("input"); cb.type = "checkbox"; checks.push(cb); lab.appendChild(cb); lab.appendChild(document.createTextNode(" " + c)); clBox.appendChild(lab); });
    fb.appendChild(clBox);
    const row = kjEl("div", "kj-row");
    row.appendChild(kjBtn("我的说法符合清单（自评通过）", "kj-btn", () => {
      if (checks.some(c => !c.checked)) { showToast("还有清单项没勾选。都确认符合，才算自评通过。"); return; }
      kjReport(box, key, kind, true, Object.assign(kjDetail(ex, val, key), { masteryLevel: kind === "production" ? "produced" : "recognized" }));
      row.replaceWith(kjEl("div", "is-correct-fb exercise-explanation", "✅ 自评通过（自评，不是机器判分）。可以再读一遍参考说法，看看有没有更自然的写法。"));
    }));
    row.appendChild(kjBtn("我需要改一改", "kj-btn kj-btn-ghost", () => {
      kjReport(box, key, kind, false, kjDetail(ex, val, key));
      showToast("已记入错题本，明天会再出现。先改写一遍再提交吧。");
      fb.style.display = "none"; ta.focus();
    }));
    fb.appendChild(row);
  });
  box.appendChild(ta); box.appendChild(btn); box.appendChild(fb);
}
/* 多选：有多个合理答案时用（§3.1：遇到多种合理答案就改成多选或接受多解） */
function kjBuildMultiSelect(ex, key) {
  const box = kjEl("div", "exercise-box kj-ex-multi");
  box.appendChild(kjPromptEl(ex));
  box.appendChild(kjEl("div", "kj-sub", "（可多选）"));
  const opts = kjEl("div", "kj-multi-opts");
  const cbs = [];
  ex.options.forEach(o => { const lab = document.createElement("label"); lab.className = "kj-multi-opt"; const cb = document.createElement("input"); cb.type = "checkbox"; cb.value = o; cbs.push(cb); lab.appendChild(cb); lab.appendChild(document.createTextNode(" " + o)); opts.appendChild(lab); });
  const explain = document.createElement("div"); explain.className = "exercise-explanation"; explain.style.display = "none";
  const btn = kjBtn("确认", "check-btn", () => {
    const chosen = cbs.filter(c => c.checked).map(c => c.value);
    const want = ex.answer.slice().sort();
    const correct = chosen.length === want.length && chosen.slice().sort().every((v, i) => v === want[i]);
    cbs.forEach(c => { c.parentNode.classList.toggle("is-correct", ex.answer.includes(c.value)); c.parentNode.classList.toggle("is-wrong", c.checked && !ex.answer.includes(c.value)); c.disabled = true; });
    renderFeedback(explain, correct, ex.answer.join(" / "), ex.explanation);
    kjReport(box, key, "multi-select", correct, kjDetail(ex, chosen.join(" / "), key));
    btn.disabled = true; box.appendChild(kjRetryBtn(box, ex, key));
  });
  box.appendChild(opts); box.appendChild(btn); box.appendChild(explain);
  return box;
}
/* 口答：先听（或读）题，开口回答，再看示范自评。麦克风被拒或不支持时，
   改成「先把要说的话写下来」——练习依然能完成。 */
function kjBuildOral(ex, key) {
  const box = kjEl("div", "exercise-box kj-ex-oral");
  box.appendChild(kjEl("div", "kj-ex-tag", "🗣️ 口头回答"));
  const p = kjEl("div", "exercise-prompt");
  if (ex.audioText) { p.appendChild(kjEl("div", "kj-sub", ex.hideText ? "🔊 先只听，不看文字：" : "🔊 对方说：")); const s = kjEl("div", "kj-ko", ex.hideText ? "" : ex.audioText); s.appendChild(makeSpeakButton(ex.audioText)); p.appendChild(s); }
  if (ex.promptZh) p.appendChild(kjEl("div", "exercise-prompt-zh", ex.promptZh));
  box.appendChild(p);
  const rec = kjEl("div", "kj-oral-rec");
  rec.appendChild(kjBtn("🎙 录下我的回答（可选）", "kj-link", () => {
    const ui = buildVoiceRecorderUI("录下你的回答");
    if (!ui.childNodes.length) rec.appendChild(kjEl("div", "kj-note", "这个浏览器不能录音（或麦克风被拒）。没关系：先大声说一遍，再把说的话写在下面的框里，对照示范。"));
    else rec.appendChild(ui);
  }));
  box.appendChild(rec);
  const ta = document.createElement("textarea"); ta.className = "kj-textarea"; ta.rows = 2; ta.lang = "ko"; ta.placeholder = "（可选）把你刚才说的写下来，方便对照";
  box.appendChild(ta);
  const reveal = kjBtn("说完了，看示范", "check-btn", () => {
    reveal.remove();
    const fb = kjEl("div", "kj-open-fb");
    fb.appendChild(kjEl("div", "kj-sub", "示范（可以有不同说法）："));
    kjAnswerList(ex).forEach(r => { const d = kjEl("div", "kj-ko", r); d.appendChild(makeSpeakButton(r)); fb.appendChild(d); const bb = kjBreakdownButton(r); if (bb) fb.appendChild(bb); });
    if (ex.explanation) fb.appendChild(kjEl("div", "kj-note", "💡 " + ex.explanation));
    const row = kjEl("div", "kj-row");
    [["说得出来，意思和语体都对", true], ["卡住了 / 语体不对", false]].forEach(([lab, ok]) => row.appendChild(kjBtn(lab, ok ? "kj-btn" : "kj-btn kj-btn-ghost", () => {
      kjReport(box, key, "oral", ok, Object.assign(kjDetail(ex, ta.value || "（口答）", key), { masteryLevel: "produced" }));
      row.replaceWith(kjEl("div", "kj-note", ok ? "✅ 已记录（自评）。" : "已记入错题本，明天再练一次。可以先跟读示范两遍。"));
    })));
    fb.appendChild(row);
    box.appendChild(fb);
  });
  box.appendChild(reveal);
  return box;
}
const _kjOrigBuildExercise = buildExerciseFromData;
window.buildExerciseFromData = function (ex, key) {
  if (ex.type === "multiple-choice") return buildMultipleChoice(ex, key);
  if (ex.type === "listening-choice") return buildListeningChoice(ex, key);
  if (ex.type === "typing") return buildTyping(ex, key);
  if (ex.type === "production") return kjBuildProduction(ex, key);
  if (ex.type === "correction") return kjBuildCorrection(ex, key);
  if (ex.type === "multi-select") return kjBuildMultiSelect(ex, key);
  if (ex.type === "oral") return kjBuildOral(ex, key);
  return _kjOrigBuildExercise(ex, key);
};

/* practice：稳定 id 优先，旧题沿用下标；隔日题先锁住 */
window.renderPractice = function (lesson) {
  const wrap = document.getElementById("practice-exercises");
  wrap.innerHTML = "";
  const exs = (lesson.practice && lesson.practice.exercises) || [];
  const groups = {};
  exs.forEach((ex, idx) => {
    const key = `${lesson.id}::practice::${ex.id || idx}`;
    if (ex.phase === "delayed") { wrap.appendChild(kjDelayedCard(lesson, ex, key)); return; }
    if (ex.group && !groups[ex.group]) { groups[ex.group] = true; wrap.appendChild(kjEl("div", "kj-ex-group", ex.group)); }
    wrap.appendChild(buildExerciseFromData(ex, key));
  });
  const total = exs.length, delayed = exs.filter(e => e.phase === "delayed").length;
  if (total) wrap.insertBefore(kjEl("div", "kj-sub", `本课 ${total} 道练习${delayed ? `（其中 ${delayed} 道隔日新场景题，完成本课后第二天出现在「今日计划」与复习中心）` : ""}。做错的题会自动进入错题本。`), wrap.firstChild);
};

/* ---------------------------------------------------------------------
   9. 隔日迁移题（§3.4 第 12 步 / §7.1）
--------------------------------------------------------------------- */
function getDelayed() { return readJSON(STORAGE_DELAYED, {}); }
function kjEnqueueDelayed(lesson) {
  const q = getDelayed(); const due = kjAddDays(1);
  ((lesson.practice && lesson.practice.exercises) || []).forEach((ex, idx) => {
    if (ex.phase !== "delayed") return;
    const key = `${lesson.id}::practice::${ex.id || idx}`;
    if (!q[key]) q[key] = { lessonId: lesson.id, due, addedAt: kjToday(), done: false };
  });
  writeJSON(STORAGE_DELAYED, q);
}
function kjDelayedDue() {
  const q = getDelayed(); const t = kjToday();
  return Object.keys(q).filter(k => !q[k].done && q[k].due <= t).map(k => Object.assign({ key: k }, q[k]));
}
function kjDelayedCard(lesson, ex, key) {
  const q = getDelayed()[key];
  const box = kjEl("div", "exercise-box kj-delayed");
  if (q && q.done) { box.appendChild(kjEl("div", "kj-sub", "🗓 隔日新场景题 · 已完成（" + (q.doneAt || "") + "）")); box.appendChild(kjBtn("再做一次", "kj-link", () => box.replaceWith(buildExerciseFromData(Object.assign({}, ex, { delayedTag: true }), key)))); return box; }
  const ready = q && q.due <= kjToday();
  box.appendChild(kjEl("div", "kj-ex-tag", "🗓 隔日新场景"));
  box.appendChild(kjEl("div", "kj-sub", ready ? "这道题今天到期了——换了一个新场景，不看提示试试。" : (q ? `这道题会在 ${q.due} 出现。隔一天再做，才能检查你是不是真的记住了。` : "完成本课后，这道题会在第二天解锁。隔一天再做，才能检查你是不是真的记住了。")));
  const go = () => box.replaceWith(kjDelayedExercise(lesson, ex, key, ready));
  box.appendChild(kjBtn(ready ? "开始" : "提前做（不计入隔日复测）", ready ? "kj-btn" : "kj-link", go));
  return box;
}
function kjDelayedExercise(lesson, ex, key, counts) {
  const el = buildExerciseFromData(Object.assign({}, ex, { delayedTag: true }), key);
  if (counts) {
    el.addEventListener("click", () => setTimeout(() => {
      if (el.querySelector(".is-correct-fb") && !(/listen/.test(ex.type) && !el.dataset.heard)) {   /* 听力题要真的听到声音 */
        const q = getDelayed();
        if (q[key] && !q[key].done) { q[key].done = true; q[key].doneAt = kjToday(); writeJSON(STORAGE_DELAYED, q); kjMasteryBump(kjLessonMasteryId(lesson.id), "delayed"); showToast("隔日复测通过 ✓ 掌握度已更新。"); }
      }
    }, 50));
  }
  return el;
}
const _kjOrigHandleComplete = handleComplete;
window.handleComplete = function (lesson) {
  _kjOrigHandleComplete(lesson);
  kjEnqueueDelayed(lesson);
  kjMasteryBump(kjLessonMasteryId(lesson.id), "read");
};

/* ---------------------------------------------------------------------
   10. 语法深讲面板（§3.4 统一 12 段结构 + 四个按钮）
   ---------------------------------------------------------------------
   KJ_GRAMMAR_DEEP[refId]，refId = "lessonId::keyPatterns 下标"（与 GRAMMAR_FAMILIES 同一套）。
   首屏只显示：意思、场景、一个完整例句。其余分层展开。
   四个按钮各有预写内容，不会重复显示原段落：
     还是看不懂 → simpler（更短的中文 + 熟悉场景 + 用新句验证）
     一步一步看 → steps（从词典形开始，标出删 / 加 / 缩）
     再举个例子 → 在 life / work 例句间轮换
     自己试试   → tryIt（答案隐藏）
--------------------------------------------------------------------- */
function kjDeepFor(refId) { return (window.KJ_GRAMMAR_DEEP || {})[refId] || null; }
function kjExampleEl(e, opts) {
  const row = kjEl("div", "kj-ex-row");
  const ko = kjEl("div", "kj-ko", e.ko); ko.appendChild(makeSpeakButton(e.ko)); row.appendChild(ko);
  row.appendChild(kjEl("div", "kj-zh", e.zh));
  if (e.rel || e.channel) row.appendChild(kjEl("div", "kj-meta", [e.rel ? "关系：" + e.rel : "", e.channel ? "渠道：" + e.channel : ""].filter(Boolean).join("　·　")));
  if (e.note) row.appendChild(kjEl("div", "kj-note", "💡 " + e.note));
  const bb = (!opts || opts.breakdown !== false) ? kjBreakdownButton(e.ko) : null; if (bb) row.appendChild(bb);
  return row;
}
function kjDeepPanel(d, refId) {
  const box = kjEl("div", "kj-deep");
  box.appendChild(kjEl("div", "kj-deep-h", "📘 讲透这个语法"));
  /* first screen */
  box.appendChild(kjEl("div", "kj-deep-meaning", d.meaning));
  box.appendChild(kjEl("div", "kj-deep-when", "🧭 " + d.when));
  const firstEx = (d.life || [])[0] || (d.work || [])[0];
  if (firstEx) box.appendChild(kjExampleEl(firstEx));
  /* four buttons */
  const out = kjEl("div", "kj-deep-out");
  const row = kjEl("div", "kj-deep-btns");
  let exIdx = 0;
  const allEx = [];
  const L = d.life || [], W = d.work || [];
  for (let i = 0; i < Math.max(L.length, W.length); i++) { if (L[i]) allEx.push(Object.assign({ tag: "生活" }, L[i])); if (W[i]) allEx.push(Object.assign({ tag: "工作" }, W[i])); }
  const show = (node, which) => { out.innerHTML = ""; out.appendChild(node); row.querySelectorAll("button").forEach(b => b.classList.toggle("is-on", b.dataset.w === which)); kjMasteryBump(refId, "read"); };
  const b1 = kjBtn("🤔 还是看不懂", "kj-chip", () => show(kjSimplerEl(d, refId), "s")); b1.dataset.w = "s";
  const b2 = kjBtn("🪜 一步一步看", "kj-chip", () => show(kjStepsEl(d), "t")); b2.dataset.w = "t";
  const b3 = kjBtn("🔄 再举个例子", "kj-chip", () => {
    const e = allEx[(exIdx++ % Math.max(1, allEx.length))];
    if (!e) return;
    const wrap = kjEl("div", "kj-more-ex"); wrap.appendChild(kjEl("div", "kj-tag", e.tag === "工作" ? "💼 工作场景" : "🏠 生活场景")); wrap.appendChild(kjExampleEl(e));
    wrap.appendChild(kjEl("div", "kj-sub", `例句 ${((exIdx - 1) % allEx.length) + 1} / ${allEx.length}，再点一次换下一个`));
    show(wrap, "e");
  }); b3.dataset.w = "e";
  const b4 = kjBtn("✍️ 自己试试", "kj-chip", () => show(kjTryEl(d, refId), "y")); b4.dataset.w = "y";
  [b1, b2, b3, b4].forEach(b => row.appendChild(b));
  box.appendChild(row); box.appendChild(out);
  /* full layers */
  const det = document.createElement("details"); det.className = "kj-deep-full";
  const sum = document.createElement("summary"); sum.textContent = "📚 展开完整讲解（规则、例外、中文误区、易混比较、常见错误）"; det.appendChild(sum);
  const add = (title, node) => { if (!node) return; const s = kjEl("div", "kj-deep-sec"); s.appendChild(kjEl("div", "kj-deep-sec-h", title)); s.appendChild(node); det.appendChild(s); };
  if (d.prereq && d.prereq.length) {
    const pr = kjEl("div", "kj-row");
    d.prereq.forEach(p => { const lid = p.split("::")[0]; if (LESSONS[lid]) pr.appendChild(kjBtn("🔗 " + LESSONS[lid].titleZh, "kj-link", () => showLessonScreen(lid))); else if (p.startsWith("text:")) pr.appendChild(kjEl("span", "", p.slice(5))); });
    add("① 学前需要懂什么", pr);
  }
  add("② 怎么变（从词典形开始）", kjStepsEl(d));
  if (d.applies) {
    const t = document.createElement("table"); t.className = "kj-mini-table";
    Object.keys(d.applies).forEach(k => { const tr = document.createElement("tr"); const th = document.createElement("th"); th.textContent = { verb: "动词", adj: "形容词", noun: "名词", batchim: "收音规则", irregular: "不规则" }[k] || k; const td = document.createElement("td"); setRichText(td, d.applies[k]); tr.appendChild(th); tr.appendChild(td); t.appendChild(tr); });
    add("③ 适用范围", t);
  }
  if (d.exceptions) {
    const e = kjEl("div");
    if (d.exceptions.basic) e.appendChild(kjEl("div", "", "**初级先记：**" + d.exceptions.basic));
    if (d.exceptions.advanced) { const a = document.createElement("details"); const s2 = document.createElement("summary"); s2.textContent = "进阶补充（可以以后再看）"; a.appendChild(s2); a.appendChild(kjEl("div", "", d.exceptions.advanced)); e.appendChild(a); }
    add("④ 例外与限制", e);
  }
  if (d.translation) {
    const t = kjEl("div");
    if (d.translation.literal) t.appendChild(kjEl("div", "", "直译：" + d.translation.literal));
    if (d.translation.natural) t.appendChild(kjEl("div", "", "自然译法：" + d.translation.natural));
    if (d.translation.trap) t.appendChild(kjEl("div", "kj-note", "⚠️ 中文习惯容易造成的误解：" + d.translation.trap));
    add("⑤ 中文直译 vs 自然译法", t);
  }
  if (L.length) { const w = kjEl("div"); L.forEach(e => w.appendChild(kjExampleEl(e))); add("⑥ 生活例句", w); }
  if (W.length) { const w = kjEl("div"); W.forEach(e => w.appendChild(kjExampleEl(e))); add("⑦ 职场例句（注明关系和渠道）", w); }
  if (d.compare) {
    const w = kjEl("div");
    if (d.compare.scene) w.appendChild(kjEl("div", "kj-sub", "同一个场景：" + d.compare.scene));
    (d.compare.items || []).forEach(it => { const r = kjExampleEl(it); if (it.why) r.appendChild(kjEl("div", "kj-why", "→ " + it.why)); w.appendChild(r); });
    if (d.compare.confusableId) w.appendChild(kjBtn("⚖️ 去易混语法库看完整比较", "kj-link", () => kjOpen("kj-confusables", { groupId: d.compare.confusableId })));
    add("⑧ 和易混表达放在同一个场景比较", w);
  }
  if (d.errors && d.errors.length) {
    const w = kjEl("div");
    d.errors.forEach(er => {
      const c = kjEl("div", "kj-err");
      c.appendChild(kjEl("div", "kj-wrong-sent", "❌ " + er.wrong));
      c.appendChild(kjEl("div", "kj-right-sent", "✅ " + er.right));
      c.appendChild(kjEl("div", "kj-why", "原因：" + er.why));
      if (er.alt) c.appendChild(kjEl("div", "kj-sub", "其他合理说法：" + er.alt));
      w.appendChild(c);
    });
    add("⑨ 常见错误", w);
  }
  if (d.practiceNote) add("⑩ 练习顺序", kjEl("div", "", d.practiceNote));
  box.appendChild(det);
  if (d.audit) box.appendChild(kjEl("div", "kj-audit", "🔎 " + d.audit));
  return box;
}
function kjStepsEl(d) {
  const w = kjEl("div", "kj-steps");
  (d.steps || []).forEach((s, i) => {
    const r = kjEl("div", "kj-step");
    r.appendChild(kjEl("span", "kj-step-n", String(i + 1)));
    const f = kjEl("span", "kj-step-form kj-ko", s.form); r.appendChild(f);
    if (s.op) r.appendChild(kjEl("span", "kj-op kj-op-" + (s.op === "删" ? "del" : s.op === "加" ? "add" : s.op === "缩" ? "con" : "chg"), s.op));
    r.appendChild(kjEl("span", "kj-step-note", s.note || ""));
    w.appendChild(r);
  });
  if (!(d.steps || []).length) w.appendChild(kjEl("div", "kj-sub", "这个语法点没有形态变化，直接接在后面即可。"));
  return w;
}
function kjSimplerEl(d, refId) {
  const s = d.simpler || {};
  const w = kjEl("div", "kj-simpler");
  w.appendChild(kjEl("div", "kj-simpler-text", s.text || ""));
  if (s.scene) w.appendChild(kjEl("div", "kj-sub", "🎬 " + s.scene));
  (s.examples || []).forEach(e => w.appendChild(kjExampleEl(e)));
  if (s.check) {
    w.appendChild(kjEl("div", "kj-sub", "用一个新句子验证你懂了没有："));
    const ex = Object.assign({ type: "multiple-choice" }, s.check);
    w.appendChild(buildExerciseFromData(ex, `grammar::${refId}::simpler`));
    w.addEventListener("click", () => setTimeout(() => { if (w.querySelector(".is-correct-fb")) kjMasteryBump(refId, "understood"); }, 30));
  }
  return w;
}
function kjTryEl(d, refId) {
  const w = kjEl("div", "kj-try");
  (d.tryIt || []).forEach((t, i) => {
    const ex = Object.assign({ type: t.type || "production" }, t);
    w.appendChild(buildExerciseFromData(ex, `grammar::${refId}::try${i}`));
  });
  if (!(d.tryIt || []).length) w.appendChild(kjEl("div", "kj-sub", "这个语法点的练习在本课「练习」部分。"));
  return w;
}
const _kjOrigPatternBoxEl = patternBoxEl;
window.patternBoxEl = function (p, refId) {
  const box = _kjOrigPatternBoxEl(p, refId);
  const d = kjDeepFor(refId);
  if (d) box.appendChild(kjDeepPanel(d, refId));
  return box;
};

/* ---------------------------------------------------------------------
   11. 通用页面容器 + 路由
--------------------------------------------------------------------- */
const KJ_ROUTES = {};          // screenId → function(params)
function kjRegisterRoute(id, fn) { KJ_ROUTES[id] = fn; }
function kjOpen(id, params) { if (KJ_ROUTES[id]) KJ_ROUTES[id](params || {}); }
function kjScreen(id, title, sub, backLabel, backFn) {
  let sc = document.getElementById("screen-" + id);
  if (!sc) {
    sc = document.createElement("div"); sc.className = "screen"; sc.id = "screen-" + id;
    const shell = kjEl("div", "app-shell");
    const head = kjEl("div", "lesson-header");
    const back = document.createElement("button"); back.className = "lesson-back-btn"; back.id = id + "-back-btn";
    head.appendChild(back);
    const ht = kjEl("div", "lesson-header-text");
    ht.appendChild(kjEl("div", "lesson-title-ko")); ht.appendChild(kjEl("div", "lesson-title-zh"));
    head.appendChild(ht);
    shell.appendChild(head);
    const body = kjEl("div", "kj-body"); body.id = id + "-body";
    shell.appendChild(body);
    sc.appendChild(shell);
    const toast = document.getElementById("app-toast");
    document.body.insertBefore(sc, toast || null);
  }
  const back = sc.querySelector(".lesson-back-btn");
  back.textContent = "← " + (backLabel || "首页");
  back.onclick = backFn || showDashboard;
  setRichText(sc.querySelector(".lesson-title-ko"), title || "");
  setRichText(sc.querySelector(".lesson-title-zh"), sub || "");
  showScreen("screen-" + id);
  const body = sc.querySelector(".kj-body"); body.innerHTML = "";
  return body;
}
const _kjOrigRestore = restoreLastPosition;
window.restoreLastPosition = function () {
  try { kjRunMigrations(); } catch (e) { console.warn("migration failed", e); }
  const pos = getLastPosition();
  if (pos && pos.screen && pos.screen.startsWith("kj-") && KJ_ROUTES[pos.screen]) {
    applyRomanizationClass();
    try { KJ_ROUTES[pos.screen](pos.params || {}); } catch (e) { console.warn(e); showDashboard(); }
  } else _kjOrigRestore();
  kjMaybeOnboard();
};
function kjSavePos(screen, params) { saveLastPosition({ screen, params: params || {} }); }

/* lessons that live outside LEVELS (学院 / 职场) return to their own course page */
let kjLessonReturn = null;
const _kjOrigShowLesson = showLessonScreen;
window.showLessonScreen = function (id, opts) {
  const inLevels = LEVELS.some(l => l.modules.some(m => (m.lessonIds || []).includes(id)));
  const course = (window.KJ_COURSES || []).find(c => c.lessonIds.includes(id));
  kjLessonReturn = (opts && opts.returnTo) || (!inLevels && course ? { screen: "kj-course", params: { courseId: course.id }, label: course.titleZh } : null);
  _kjOrigShowLesson(id);
  const back = document.getElementById("lesson-back-btn");
  back.textContent = kjLessonReturn ? "← " + (kjLessonReturn.label || "返回") : "← 首页";
  kjMasteryBump(kjLessonMasteryId(id), "read");
};
function kjLessonExit(e) {
  if (!kjLessonReturn) return;
  e.stopImmediatePropagation();
  const r = kjLessonReturn; kjLessonReturn = null; kjOpen(r.screen, r.params);
}
document.getElementById("lesson-back-btn").addEventListener("click", kjLessonExit, true);
document.getElementById("next-btn").addEventListener("click", (e) => { if (currentSectionIndex === SECTION_ORDER.length - 1) kjLessonExit(e); }, true);


/* ---------------------------------------------------------------------
   12. 模态框
--------------------------------------------------------------------- */
function kjModal(contentEl, opts) {
  kjCloseModal();
  const bg = kjEl("div", "kj-modal-bg"); bg.setAttribute("role", "dialog"); bg.setAttribute("aria-modal", "true");
  const card = kjEl("div", "kj-modal");
  card.appendChild(contentEl);
  if (!opts || opts.closable !== false) { const x = kjBtn("✕", "kj-modal-x", kjCloseModal); x.setAttribute("aria-label", "关闭"); card.appendChild(x); }
  bg.appendChild(card);
  bg.addEventListener("click", (e) => { if (e.target === bg && (!opts || opts.closable !== false)) kjCloseModal(); });
  document.body.appendChild(bg);
  const f = card.querySelector("button, input, textarea"); if (f) f.focus();
  return card;
}
function kjCloseModal() { document.querySelectorAll(".kj-modal-bg").forEach(m => m.remove()); }

/* onboarding is defined in kj-study.js; this stub keeps core usable alone */
function kjMaybeOnboard() { if (typeof kjOnboarding === "function") kjOnboarding(); }

/* ---------------------------------------------------------------------
   13. 课程构造助手（内容文件用）
   ---------------------------------------------------------------------
   新课仍是普通的 LESSONS 课程对象，所以完成、复习卡、错题、掌握度全部复用。
   这里只补默认值，减少内容文件里的重复样板。
--------------------------------------------------------------------- */
const KJ_GROUP = { c: "① 理解", t: "② 变形 / 换角色", e: "③ 改错", o: "④ 无提示输出", d: "⑤ 隔日新场景" };
const KJX = {
  mc: (id, promptZh, options, answer, explanation, more) => Object.assign({ id, type: "multiple-choice", prompt: "", promptZh, options, answer, explanation }, more || {}),
  ms: (id, promptZh, options, answer, explanation, more) => Object.assign({ id, type: "multi-select", prompt: "", promptZh, options, answer, explanation }, more || {}),
  ls: (id, audioText, promptZh, options, answer, explanation, more) => Object.assign({ id, type: "listening-choice", audioText, promptZh, options, answer, explanation }, more || {}),
  ty: (id, promptZh, answer, accept, explanation, more) => Object.assign({ id, type: "typing", prompt: "", promptZh, answer, acceptAnswers: accept || [], explanation }, more || {}),
  cor: (id, wrongKo, promptZh, answer, accept, explanation, more) => Object.assign({ id, type: "correction", prompt: wrongKo, promptZh, answer, acceptAnswers: accept || [], explanation }, more || {}),
  pr: (id, promptZh, models, checklist, explanation, more) => Object.assign({ id, type: "production", prompt: "", promptZh, answer: models[0], modelAnswers: models.slice(1), checklist, explanation, skill: "output" }, more || {}),
  or: (id, audioText, promptZh, models, explanation, more) => Object.assign({ id, type: "oral", audioText, promptZh, answer: models[0], modelAnswers: models.slice(1), explanation, skill: "output" }, more || {})
};
/* tag a list of exercises with a group label (and phase for delayed) */
function kjG(g, list) { return list.map(e => Object.assign({ group: KJ_GROUP[g] }, g === "d" ? { phase: "delayed" } : {}, e)); }
function kjLesson(o) {
  const L = Object.assign({
    order: 1, lessonType: "core", reviewsLessonIds: [], icon: "📘", estimatedMinutes: 20,
    goal: { canDoStatements: [], contextNote: "" },
    pronunciation: { intro: "", focusSounds: [], pronunciationExamples: [], minimalPairs: [], listenAndChoose: [] },
    speaking: { scenario: "", selfRatingOptions: ["说得出来 👍", "有点卡 🙂", "再练一次 🔁"], exchanges: [] },
    wrapReview: { recapPoints: [], quickCheck: [], nextTouchpoint: "" }
  }, o);
  L.learn = Object.assign({ intro: "", dialogue: [], vocabulary: [], keyPatterns: [], miniGrammarTip: [] }, o.learn || {});
  L.pronunciation = Object.assign({ intro: "", focusSounds: [], pronunciationExamples: [], minimalPairs: [], listenAndChoose: [] }, o.pronunciation || {});
  L.speaking = Object.assign({ selfRatingOptions: ["说得出来 👍", "有点卡 🙂", "再练一次 🔁"], exchanges: [] }, o.speaking || {});
  if (!L.speaking.scenario) L.speaking.scenario = "听一句，跟读一句。先模仿语调，再试着不看文字说出来。";
  L.speaking.exchanges = (L.speaking.exchanges || []).map((x, i) => Array.isArray(x)
    ? { id: "sp-" + (i + 1), speakerLine: { ko: x[0], zh: x[1], audioText: x[0] }, userPrompt: { zh: x[2] || "听录音并跟读", expectedKo: x[3] || x[0] } } : x);
  L.wrapReview = Object.assign({ recapPoints: [], quickCheck: [], nextTouchpoint: "" }, o.wrapReview || {});
  if (!L.practice) L.practice = { exercises: [] };
  LESSONS[L.id] = L;
  return L;
}
/* shorthand for vocab rows: ["ko","rr","zh"] */
function kjV(rows) { return rows.map(r => ({ ko: r[0], rr: r[1], zh: r[2] })); }
