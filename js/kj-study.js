/* =====================================================================
   kj-study.js — 学习功能层（§1 首页路线、§6 每日自学与复习、§7.4 覆盖清单）
   依赖 kj-core.js 与各 content-*.js（它们先加载）。
   原则：某个入口对应的功能不存在时，入口不显示——不放假按钮。
   ===================================================================== */

/* ---------------------------------------------------------------------
   1. 首次引导（§1：默认从 A0 基础查漏开始；保留旧进度，不强制重学）
--------------------------------------------------------------------- */
function kjOnboarding() {
  const prof = getProfile();
  if (prof.revisedNotice && !prof.revisedNoticeShown) {
    prof.revisedNoticeShown = true; saveProfile(prof);
    setTimeout(() => showToast(`有 ${prof.revisedNotice} 道旧错题因题目修订已撤下，不计入薄弱项。可在错题本「因修订撤下」里查看。`), 1200);
  }
  if (prof.onboarded) return;
  const hasHistory = getProgress().completedLessons.length > 0 || Object.keys(getReviewState()).length > 0;
  const w = kjEl("div", "kj-onboard");
  w.appendChild(kjEl("div", "kj-card-h", "欢迎回来 👋 先选一个起点"));
  w.appendChild(kjEl("p", "", "这个网站会从**最基础的地方**开始，用中文一步步讲清楚韩语。即使你以前学过（比如校内 Level 2），也建议先查漏：那段经历很有价值，但不能代替真正能用的基础。"));
  if (hasHistory) w.appendChild(kjEl("div", "kj-note", `你的旧进度已完整保留（已完成 ${getProgress().completedLessons.length} 课）。下面任何选择都不会清除记录，也不会强制你重学。`));
  const opts = kjEl("div", "kj-route-items");
  const go = (startPoint, fn) => () => { const p = getProfile(); p.onboarded = true; p.startPoint = startPoint; p.createdAt = p.createdAt || kjToday(); p.route = "basics"; saveProfile(p); kjCloseModal(); fn(); };
  opts.appendChild(kjBtn("🌱 **从基础开始（推荐）**\n从字母拼读和语法地基开始，已经会的部分可以用小测验直接跳过。", "kj-route-item kj-btn-big", go("A0", () => { currentLevelId = "A0"; showDashboard(); })));
  if (KJ_ROUTES["kj-diag"]) opts.appendChild(kjBtn("🧪 **先测我会的部分**\n用中文引导，从认字母、拼读、听数字开始，大约 15–25 分钟，可以随时停。不会就选「还没学过」。", "kj-route-item kj-btn-big", go("diag", () => kjOpen("kj-diag"))));
  if (hasHistory) opts.appendChild(kjBtn("↩️ 回到我上次学到的地方", "kj-route-item kj-btn-big", go("resume", () => {})));
  w.appendChild(opts);
  w.appendChild(kjEl("div", "kj-sub", "学习顺序：基础查漏 → TOPIK I 1 级听读 → 2 级巩固 → TOPIK II 专项。口语和职场短句从第一天就同步练。这些阶段只是路标，不需要报名或付费参加 TOPIK I。"));
  kjModal(w, { closable: false });
}

/* ---------------------------------------------------------------------
   2. 首页四条路线（§1）：共享同一份知识点与复习记录
--------------------------------------------------------------------- */
const KJ_ROUTE_DEFS = [
  { id: "basics", icon: "🧱", label: "韩语基础", goal: "验收：能拆开陌生句子，解释语尾选择，再独立造句。" },
  { id: "life", icon: "🏠", label: "真实生活", goal: "验收：能听懂自然对话，没听清时能追问、确认、接话。" },
  { id: "work", icon: "💼", label: "职场韩语", goal: "验收：能听懂员工疑问，核对关键信息，礼貌回复并跟进。" },
  { id: "topik", icon: "📝", label: "TOPIK II", goal: "验收：自选 3–6 级目标，按实际模考结果追踪听读写，口语单独记录。" }
];
/* items: [label, sub, routeId|fn, statusFn] — rendered only when target exists */
function kjRouteItems(routeId) {
  const L = (id) => LESSONS[id];
  const items = [];
  const push = (label, sub, open, status, available) => { if (available === false) return; items.push({ label, sub, open, status }); };
  const course = (cid) => (window.KJ_COURSES || []).find(c => c.id === cid);
  const courseStatus = (cid) => { const c = course(cid); if (!c) return ""; const d = c.lessonIds.filter(isLessonComplete).length; return `${d}/${c.lessonIds.length}`; };
  if (routeId === "basics") {
    push("🧪 入学诊断 / 重测", "按分项推荐从哪里开始；未作答显示未测", () => kjOpen("kj-diag"), kjDiagSummaryPill(), !!KJ_ROUTES["kj-diag"]);
    push("🧱 语法地基 12 节微课", "语序、词干、收音、助词、语尾……术语可点击看白话解释", () => { currentLevelId = "A0"; showDashboard(); setTimeout(() => { const el = document.querySelector('[data-kj-module="MF"]'); if (el) el.scrollIntoView({ behavior: "smooth" }); }, 80); }, (() => { const ids = (LEVELS[0].modules.find(m => m.id === "MF") || { lessonIds: [] }).lessonIds; return ids.length ? `${ids.filter(isLessonComplete).length}/${ids.length}` : ""; })(), !!LEVELS[0].modules.find(m => m.id === "MF"));
    push("🎓 阶段毕业任务", "每级 2 套 + 7 天后复测：客观题首答 ≥ 80%，写作口语四维自评", () => kjOpen("kj-grad"), window.kjGradPill ? kjGradPill() : "", !!KJ_ROUTES["kj-grad"]);
    push("🗺️ A0–C2 主线", "按等级往下走；当前在首页下方", () => { document.getElementById("level-tabs").scrollIntoView({ behavior: "smooth" }); }, "");
    push("🧩 语法子规则", "同一形式的不同用法分开讲：-다가、-느라고、-는 김에、-(으)ㄹ 뻔하다……", () => kjOpen("kj-subgrammar"), "", !!KJ_ROUTES["kj-subgrammar"]);
    push("🎩 敬语与半语学院", "先分清三个角色：听话的人、做动作的人、动作指向的人", () => kjOpen("kj-course", { courseId: "honorific" }), courseStatus("honorific"), !!course("honorific"));
    push("⚖️ 易混语法库", "20 组：同场景替换、两种都对但语气不同、选择理由", () => kjOpen("kj-confusables"), "", !!KJ_ROUTES["kj-confusables"]);
    push("📚 词汇库", "去重词库 · 分级统计（含差额）· 变化形 · 听写 / 回想 / 听音选义 / 造句 / 间隔复习", () => kjOpen("kj-vocab"), "", !!KJ_ROUTES["kj-vocab"]);
    push("🔎 内容审核登记", "156 处待核对内容逐条结论与状态；编者判断，不是母语者审校", () => kjOpen("kj-audit-register"), "", !!KJ_ROUTES["kj-audit-register"]);
    push("🔁 动词变形查询", "按用途分组，能反查原形，不机械生成不成立的形式", () => kjOpen("kj-conj"), "", !!KJ_ROUTES["kj-conj"]);
  } else if (routeId === "life") {
    push("🎧 听力实验室", "盲听 → 主旨 → 关键词 → 听写 → 对照 → 跟读 → 复述", () => kjOpen("kj-listening"), "", !!KJ_ROUTES["kj-listening"]);
    push("🎙 真人听力", "官方资源逐课任务 · 导入 MP3 / WAV / M4A · AB 循环 · 听写 · 跟读录音", () => kjOpen("kj-audio"), "", !!KJ_ROUTES["kj-audio"]);
    push("📡 C1–C2 真实节目任务", "有日期、有起止时间的新闻、采访、财经报道；在电视台网站听", () => kjOpen("kj-external"), "", !!KJ_ROUTES["kj-external"]);
    push("💬 口语对照库", "同一个意思：对朋友 / 普通同事 / 正式场合怎么说", () => kjOpen("kj-phrasebook"), "", !!KJ_ROUTES["kj-phrasebook"]);
    push("🧭 生存专区", "便利店、餐厅、地铁、医院……", () => showSurvivalZone(), "");
    push("🇰🇷 地道韩语与文化", "教材说法 vs 真实说法、KakaoTalk、缩写", () => showCultureZone(), "");
    push("📓 韩语日记", "草稿、对照修改、标注不确定处、复写、导出", () => kjOpen("kj-diary"), "", !!KJ_ROUTES["kj-diary"]);
  } else if (routeId === "work") {
    push("💼 Business Korean 20 课", "入职、消息、邮件、电话、会议、HR 与薪资", () => kjOpen("kj-course", { courseId: "business" }), courseStatus("business"), !!course("business"));
    push("🧾 必做模拟：员工质疑扣税", "隐藏文字听问题 → 复述 → 口答 → 追问 → 汇报 → 邮件 → 次日迁移", () => kjOpen("kj-payroll-sim"), kjSimPill(), !!KJ_ROUTES["kj-payroll-sim"]);
    push("🗣 职场连续对话", "14 个情境 × 3 轮：汇报、催邮件、计算差异、退款、延误……提示逐轮减少", () => kjOpen("kj-worksim"), "", !!KJ_ROUTES["kj-worksim"]);
    push("🎩 敬语与半语学院", "上下级、客户、供应商、委婉拒绝", () => kjOpen("kj-course", { courseId: "honorific" }), courseStatus("honorific"), !!course("honorific"));
    push("💬 口语对照库 · 正式场景", "확인했습니다 / 확인해 보겠습니다 / 다시 한번 말씀해 주시겠습니까?", () => kjOpen("kj-phrasebook"), "", !!KJ_ROUTES["kj-phrasebook"]);
  } else if (routeId === "topik") {
    push("🪜 TOPIK I 听读衔接（可跳过）", "图片选词、数字时间、生活问答、简短通知", () => kjOpen("kj-topik", { tab: "bridge" }), "", !!KJ_ROUTES["kj-topik"]);
    push("📝 TOPIK II 备考中心", "学习模式 / 单项计时 / 完整模考分开；PBT 与 IBT 独立配置", () => kjOpen("kj-topik"), "", !!KJ_ROUTES["kj-topik"]);
    push("🖥 TOPIK II IBT 机考练习", "听力 35 分 · 写作 50 分 · 阅读 40 分，两套原创非官方卷", () => kjOpen("kj-ibt"), "", !!KJ_ROUTES["kj-ibt"]);
  }
  return items;
}
function kjDiagSummaryPill() {
  const d = getProfile().diag || {};
  const n = Object.keys(d).length;
  return n ? `已测 ${n} 项` : "未测";
}
function kjSimPill() { const s = readJSON(STORAGE_BUSINESS, {}); return s.payrollSim && s.payrollSim.done ? "已完成" : ""; }

function kjRenderRoutesCard() {
  const shell = document.querySelector("#screen-dashboard .app-shell");
  if (!shell) return;
  let card = document.getElementById("kj-routes");
  if (!card) {
    card = kjEl("div", "kj-routes"); card.id = "kj-routes";
    const anchor = shell.querySelector(".zones-entry-row");
    shell.insertBefore(card, anchor);
  }
  card.innerHTML = "";
  const prof = getProfile();
  const h = kjEl("div", "kj-routes-h");
  h.appendChild(kjEl("div", "kj-routes-title", "我的四条路线"));
  h.appendChild(kjEl("div", "kj-sub", "随时切换，共用同一份复习记录"));
  card.appendChild(h);
  const tabs = kjEl("div", "kj-route-tabs"); tabs.setAttribute("role", "tablist");
  KJ_ROUTE_DEFS.forEach(r => {
    const t = kjBtn(`${r.icon} ${r.label}`, "kj-route-tab" + (prof.route === r.id ? " is-on" : ""), () => { const p = getProfile(); p.route = r.id; saveProfile(p); kjRenderRoutesCard(); });
    t.setAttribute("role", "tab"); t.setAttribute("aria-selected", String(prof.route === r.id));
    tabs.appendChild(t);
  });
  card.appendChild(tabs);
  const def = KJ_ROUTE_DEFS.find(r => r.id === prof.route) || KJ_ROUTE_DEFS[0];
  card.appendChild(kjEl("div", "kj-route-goal", def.goal));
  const list = kjEl("div", "kj-route-items");
  kjRouteItems(def.id).forEach(it => {
    const b = document.createElement("button"); b.type = "button"; b.className = "kj-route-item";
    const left = kjEl("span"); setRichText(left, it.label); left.appendChild(kjEl("small", "", it.sub));
    b.appendChild(left);
    if (it.status) b.appendChild(kjEl("span", "kj-pill", it.status));
    b.addEventListener("click", it.open);
    list.appendChild(b);
  });
  card.appendChild(list);
  /* today strip */
  const strip = kjEl("div", "kj-today-strip");
  const due = getTodayReviewQueue().length, wrong = kjWrongDue().length, delayed = kjDelayedDue().length;
  if (KJ_ROUTES["kj-today"]) strip.appendChild(kjBtn(`📅 今日计划（${prof.dailyMinutes} 分钟）`, "kj-btn", () => kjOpen("kj-today")));
  strip.appendChild(kjBtn(`📕 错题本 · 到期 ${wrong}`, "kj-chip", () => kjOpen("kj-wrongbook")));
  if (delayed) strip.appendChild(kjBtn(`🗓 隔日题 ${delayed}`, "kj-chip", () => kjOpen("kj-wrongbook", { tab: "delayed" })));
  strip.appendChild(kjBtn(`🔁 复习卡 ${due}`, "kj-chip", showReviewCenter));
  card.appendChild(strip);
}
const _kjOrigShowDashboard = showDashboard;
window.showDashboard = function () {
  _kjOrigShowDashboard();
  kjRenderRoutesCard();
  /* tag module blocks so routes can scroll to them */
  const level = LEVELS.find(l => l.id === currentLevelId);
  document.querySelectorAll("#module-path-container .module-block").forEach((el, i) => {
    const mod = level && (window.kjRouteModules ? kjRouteModules(level) : level.modules)[i]; if (!mod) return;
    el.setAttribute("data-kj-module", mod.tag || mod.id);
    if (mod.skipTest && KJ_ROUTES[mod.skipTest.route]) {
      const bar = kjEl("div", "kj-row");
      bar.appendChild(kjEl("span", "kj-sub", mod.skipTest.noteZh));
      bar.appendChild(kjBtn(mod.skipTest.labelZh, "kj-chip", () => kjOpen(mod.skipTest.route, mod.skipTest.params)));
      const head = el.querySelector(".module-header");
      if (head) head.parentNode.insertBefore(bar, head.nextSibling);
    }
  });
};

/* ---------------------------------------------------------------------
   3. 课程页（学院 / 职场等不在 LEVELS 里的课程）
--------------------------------------------------------------------- */
kjRegisterRoute("kj-course", function (params) {
  const c = (window.KJ_COURSES || []).find(x => x.id === params.courseId);
  if (!c) { showDashboard(); return; }
  const body = kjScreen("kj-course", c.titleKo || c.titleZh, c.titleZh, "首页", showDashboard);
  kjSavePos("kj-course", params);
  if (c.intro) { const i = kjEl("div", "zone-intro"); String(c.intro).split(/\n\s*\n/).forEach(par => i.appendChild(kjEl("p", "", par))); body.appendChild(i); }
  const done = c.lessonIds.filter(isLessonComplete).length;
  const pr = kjEl("div", "kj-card");
  pr.appendChild(kjEl("div", "", `进度：${done} / ${c.lessonIds.length} 课`));
  const bar = kjEl("div", "kj-progress-line"); const fill = kjEl("div"); fill.style.width = Math.round(done / c.lessonIds.length * 100) + "%"; bar.appendChild(fill); pr.appendChild(bar);
  body.appendChild(pr);
  (c.groups || [{ title: "", lessonIds: c.lessonIds }]).forEach(g => {
    if (g.title) body.appendChild(kjEl("div", "kj-h2", g.title));
    g.lessonIds.forEach(id => {
      const l = LESSONS[id]; if (!l) return;
      const row = document.createElement("button"); row.type = "button"; row.className = "kj-lesson-row";
      row.appendChild(kjEl("span", "kj-lesson-code", l.code || id));
      const t = kjEl("span", "kj-lesson-t", l.titleZh); t.appendChild(kjEl("small", "", l.title + (l.minLevel ? `　·　建议 ${l.minLevel} 起` : "")));
      row.appendChild(t);
      const st = kjMasteryOf(kjLessonMasteryId(id));
      row.appendChild(kjEl("span", "kj-pill" + (isLessonComplete(id) ? " is-good" : ""), isLessonComplete(id) ? "✓ 已完成" : KJ_MASTERY_LABEL[st]));
      row.addEventListener("click", () => showLessonScreen(id));
      body.appendChild(row);
    });
  });
  if (c.extras) c.extras.forEach(x => { if (KJ_ROUTES[x.route]) body.appendChild(kjBtn(x.label, "kj-btn", () => kjOpen(x.route, x.params))); });
});

/* ---------------------------------------------------------------------
   4. 错题本（§6.4）
--------------------------------------------------------------------- */
kjRegisterRoute("kj-wrongbook", function (params) {
  const tab = params.tab || "due";
  const body = kjScreen("kj-wrongbook", "错题本", "原答 · 参考答 · 为什么错 · 重做 · 下次日期", "首页", showDashboard);
  kjSavePos("kj-wrongbook", params);
  const tabs = kjEl("div", "kj-row");
  const hist = readJSON(STORAGE_WRONG_HISTORY, { items: [] }).items;
  [["due", `今日到期 ${kjWrongDue().length}`], ["all", `全部待巩固 ${kjWrongAll().length}`], ["delayed", `隔日题 ${kjDelayedDue().length}`], ["resolved", `已掌握 ${hist.filter(h => h.status === "resolved").length}`], ["revised", `因修订撤下 ${hist.filter(h => h.status === "revised").length}`]]
    .forEach(([id, lab]) => tabs.appendChild(kjBtn(lab, "kj-chip" + (tab === id ? " is-on" : ""), () => kjOpen("kj-wrongbook", { tab: id }))));
  body.appendChild(tabs);
  body.appendChild(kjEl("div", "kj-sub", "复习间隔：答错后 1 天 → 答对一次 3 天 → 7 天 → 14 天 → 30 天，走完移入「已掌握」。再答错回到 1 天。"));
  let list = [];
  if (tab === "due") list = kjWrongDue();
  else if (tab === "all") list = kjWrongAll().sort((a, b) => (a.due || "").localeCompare(b.due || ""));
  else if (tab === "resolved" || tab === "revised") list = hist.filter(h => h.status === tab).slice().reverse();
  if (tab === "delayed") {
    const dd = kjDelayedDue();
    if (!dd.length) body.appendChild(kjEl("div", "review-empty-box", "今天没有到期的隔日新场景题。完成带 🗓 标记题目的课程后，第二天会出现在这里。"));
    dd.forEach(d => { const ex = kjFindExercise(d.key); if (!ex) return; const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-sub", "来自：" + kjOwnerLabel(d.lessonId))); c.appendChild(kjDelayedExercise(LESSONS[d.lessonId], ex, d.key, true)); body.appendChild(c); });
    return;
  }
  if (!list.length) { body.appendChild(kjEl("div", "review-empty-box", tab === "due" ? "🎉 今天没有到期的错题。" : "这里还是空的。")); return; }
  list.forEach(w => body.appendChild(kjWrongCard(w, tab)));
});
function kjWrongCard(w, tab) {
  const c = kjEl("div", "kj-card");
  const owner = w.lessonId || keyOwnerId(w.key);
  c.appendChild(kjEl("div", "kj-sub", `来自：${kjOwnerLabel(owner)}　·　错过 ${w.attempts || 1} 次${w.due ? "　·　下次：" + w.due : ""}${w.status === "revised" ? "　·　⚠️ 题目已修订" : ""}`));
  const ex = kjFindExercise(w.key);
  if (w.prompt || (ex && (ex.promptZh || ex.prompt))) c.appendChild(kjEl("div", "", "题目：" + (w.prompt || ex.promptZh || ex.prompt)));
  if (w.given) c.appendChild(kjEl("div", "kj-wrong-sent", "你的回答：" + w.given));
  if (w.expected || (ex && ex.answer)) c.appendChild(kjEl("div", "kj-right-sent", "参考答案：" + (w.expected || (Array.isArray(ex.answer) ? ex.answer.join(" / ") : ex.answer))));
  const why = w.explanation || (ex && ex.explanation);
  if (why) c.appendChild(kjEl("div", "kj-why", "为什么：" + why));
  if (w.note) c.appendChild(kjEl("div", "kj-note", w.note));
  if (!w.given && !w.prompt && w.status !== "revised") c.appendChild(kjEl("div", "kj-sub", "（这条是升级前记录的错题，当时没有保存你的原答。）"));
  const row = kjEl("div", "kj-row");
  if (LESSONS[owner]) row.appendChild(kjBtn("📖 回到这一课", "kj-link", () => showLessonScreen(owner)));
  if (ex && tab !== "resolved" && tab !== "revised") row.appendChild(kjBtn("↺ 重做", "kj-btn", () => { row.replaceWith(buildExerciseFromData(ex, w.key)); }));
  if (tab === "revised" && ex) row.appendChild(kjBtn("用新题重练", "kj-btn", () => { row.replaceWith(buildExerciseFromData(ex, w.key.replace(/::(\d+)$/, (m, i) => { const nk = LEGACY_KEY_MAP[w.key]; return nk && nk !== "retired" ? "::" + nk.split("::").pop() : m; }))); }));
  if (tab === "revised" && !ex && w.key.startsWith("zone-honorific")) row.appendChild(kjBtn("去敬语专区做新题", "kj-btn", () => showHonorificZone()));
  c.appendChild(row);
  return c;
}
/* review center gets a link row to the wrong book and delayed tasks */
const _kjOrigInitReview = initReviewCenter;
window.initReviewCenter = function () {
  _kjOrigInitReview();
  const head = document.getElementById("review-stats-header");
  let row = document.getElementById("kj-review-links");
  if (!row) { row = kjEl("div", "kj-row"); row.id = "kj-review-links"; head.parentNode.insertBefore(row, head.nextSibling); }
  row.innerHTML = "";
  row.appendChild(kjBtn(`📕 错题本（今日到期 ${kjWrongDue().length}）`, "kj-chip", () => kjOpen("kj-wrongbook")));
  row.appendChild(kjBtn(`🗓 隔日新场景题（${kjDelayedDue().length}）`, "kj-chip", () => kjOpen("kj-wrongbook", { tab: "delayed" })));
};

/* ---------------------------------------------------------------------
   5. 今日计划（§6.2）：30 / 45 / 60 / 90 分钟；剩余时间优先给到期错题和薄弱项
--------------------------------------------------------------------- */
const KJ_DAILY_TEMPLATES = {
  30: [["review", 8], ["vocab", 5], ["grammar", 8], ["listen", 5], ["speak", 4]],
  45: [["review", 8], ["vocab", 8], ["grammar", 12], ["listen", 8], ["speak", 6], ["diary", 3]],
  60: [["review", 10], ["vocab", 10], ["grammar", 15], ["listen", 10], ["speak", 10], ["diary", 5]],
  90: [["review", 15], ["vocab", 15], ["grammar", 20], ["listen", 15], ["speak", 15], ["diary", 10]]
};
const KJ_BLOCK_LABEL = { review: "🔁 复习（到期卡片 + 错题）", vocab: "🗂️ 词汇", grammar: "📖 语法（当前课程）", listen: "🎧 听力跟读", speak: "🗣️ 口说", diary: "📓 日记", work: "💼 每周职场模拟", topik: "📝 每周 TOPIK 专练" };
function kjNextLessonId() {
  const flat = []; LEVELS.forEach(l => l.modules.forEach(m => m.lessonIds.forEach(id => { if (LESSONS[id]) flat.push(id); })));
  const skipped = new Set(getProgress().skippedByTest || []);
  return flat.find(id => !isLessonComplete(id) && !skipped.has(id)) || flat[0];
}
function kjBlockAction(kind) {
  const next = kjNextLessonId();
  if (kind === "review") return () => { if (kjWrongDue().length) kjOpen("kj-wrongbook"); else showReviewCenter(); };
  if (kind === "vocab") return () => { reviewTypeFilter = "vocab-ko-zh"; showReviewCenter(); };
  if (kind === "grammar") return () => showLessonScreen(next);
  if (kind === "listen") return KJ_ROUTES["kj-listening"] ? () => kjOpen("kj-listening") : () => showLessonScreen(next);
  if (kind === "speak") return KJ_ROUTES["kj-phrasebook"] ? () => kjOpen("kj-phrasebook", { drill: true }) : () => showLessonScreen(next);
  if (kind === "diary") return () => kjOpen("kj-diary");
  if (kind === "work") return () => KJ_ROUTES["kj-payroll-sim"] ? kjOpen("kj-payroll-sim") : kjOpen("kj-course", { courseId: "business" });
  if (kind === "topik") return () => kjOpen("kj-topik");
  return () => {};
}
kjRegisterRoute("kj-today", function () {
  const prof = getProfile();
  const body = kjScreen("kj-today", "오늘의 학습", "今日计划", "首页", showDashboard);
  kjSavePos("kj-today");
  const pick = kjEl("div", "kj-row");
  pick.appendChild(kjEl("span", "kj-sub", "今天有多少时间？"));
  [30, 45, 60, 90].forEach(m => pick.appendChild(kjBtn(m + " 分钟", "kj-chip" + (prof.dailyMinutes === m ? " is-on" : ""), () => { const p = getProfile(); p.dailyMinutes = m; saveProfile(p); kjOpen("kj-today"); })));
  body.appendChild(pick);
  const blockLabel = k => { const p = window.kjPlanFor && kjPlanFor(k); return p ? p.label : KJ_BLOCK_LABEL[k]; };
  const daily = readJSON(STORAGE_DAILY, {});
  const today = kjToday();
  const st = daily[today] || { done: {} };
  const blocks = (KJ_DAILY_TEMPLATES[prof.dailyMinutes] || KJ_DAILY_TEMPLATES[60]).slice();
  const dow = new Date().getDay();
  if (dow === 3) blocks.push(["work", 20]);
  if (dow === 6) blocks.push(["topik", 25]);
  const wrongDue = kjWrongDue().length, delayed = kjDelayedDue().length, cards = getTodayReviewQueue().length;
  const prio = kjEl("div", "kj-card");
  prio.appendChild(kjEl("div", "kj-card-h", "先做到期的"));
  prio.appendChild(kjEl("div", "", `错题到期 ${wrongDue} · 隔日新场景题 ${delayed} · 复习卡 ${cards}`));
  prio.appendChild(kjEl("div", "kj-sub", wrongDue + delayed ? "「复习」那一块请优先给错题和隔日题；时间不够时，先做它们，再做新课。" : "今天没有到期错题，可以把复习时间留给新课。"));
  body.appendChild(prio);
  body.appendChild(kjEl("div", "kj-sub", "每周三加一次职场练习，周六加一次 TOPIK 练习，内容按你学到的位置派。做完一块就勾上；中途离开，回来时进度还在。"));
  blocks.forEach(([kind, min], i) => {
    const id = kind + "-" + i;
    const row = kjEl("div", "kj-route-item");
    const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !!st.done[id]; cb.setAttribute("aria-label", KJ_BLOCK_LABEL[kind] + " 完成");
    cb.addEventListener("change", () => { const d = readJSON(STORAGE_DAILY, {}); d[today] = d[today] || { done: {} }; d[today].done[id] = cb.checked; writeJSON(STORAGE_DAILY, d); });
    const left = kjEl("span"); left.appendChild(cb); left.appendChild(document.createTextNode(" " + blockLabel(kind)));
    row.appendChild(left);
    row.appendChild(kjEl("span", "kj-pill", min + " 分钟"));
    const go = kjBtn("开始 →", "kj-link", kjBlockAction(kind));
    row.appendChild(go);
    body.appendChild(row);
  });
  const next = kjNextLessonId();
  if (next && LESSONS[next]) body.appendChild(kjEl("div", "kj-sub", `「语法」一块会打开你的下一课：${LESSONS[next].level} · ${LESSONS[next].titleZh}`));
});

/* ---------------------------------------------------------------------
   6. 日记（§6.5）：草稿、对照修改、标注不确定处、复写、导出
   离线纠错只提示可靠规则；无法判断处给自查问题；明确区分机器提示与已核实反馈。
--------------------------------------------------------------------- */
function kjDiaryHints(text) {
  const hints = [];
  const t = String(text);
  const rules = [
    [/살습니다|만들습니다|알습니다|놀습니다|팔습니다/, "ㄹ 收音词干接 -습니다 时要先去掉 ㄹ：살다→삽니다、만들다→만듭니다、알다→압니다。"],
    [/저가|나가 (?!다)/, "저/나 + 가 会变成 제가 / 내가。"],
    [/았어서|었어서|했어서/, "原因的 -아서/어서 前面标准语法不接 -았/었-：아팠어서 → 아파서（时态放句尾）。"],
    [/뵈요/, "뵈다 + 어요 → 봬요，「뵈요」是常见错别字。"],
    [/되요|안되요/, "되다 + 어요 → 돼요，「되요」是常见错别字。"],
    [/있으세요\??\s*$/m, "「있으세요」是尊敬拥有者（您有……吗）；如果是说人在某处，用「계세요」。"],
    [/당신/, "「당신」不能机械对应中文的「您」。称呼对方时通常用职称、名字+씨/님，或干脆省略主语。"],
    [/저는 (.{1,12})께서/, "「께서」用来尊敬别人，不用在自己身上。"],
    [/(을|를) (.{1,6})(을|를) /, "同一个动词前出现两个 을/를，检查是否有一个应该换成别的助词。"]
  ];
  rules.forEach(([re, msg]) => { if (re.test(t)) hints.push(msg); });
  return hints;
}
kjRegisterRoute("kj-diary", function (params) {
  const body = kjScreen("kj-diary", "한국어 일기", "韩语日记 · 只保存在这台设备上", "首页", showDashboard);
  kjSavePos("kj-diary", params);
  const store = readJSON(STORAGE_DIARY, { entries: [] });
  body.appendChild(kjEl("div", "zone-intro", "写 3–5 句就够。写完先看「机器提示」——它只检查少数**可靠规则**，判断不了的地方会给你自查问题。真正的修改由你自己完成：在「修改稿」里重写一遍，把拿不准的地方用 **[?]** 标出来。日记不会上传到任何地方。"));
  const editing = params.id ? store.entries.find(e => e.id === params.id) : null;
  const e = editing || { id: "d" + Date.now(), date: kjToday(), draft: "", revised: "", unsure: "", status: "draft" };
  const card = kjEl("div", "kj-card");
  card.appendChild(kjEl("div", "kj-card-h", editing ? `编辑 ${e.date} 的日记` : `今天（${e.date}）`));
  const prompts = ["今天做了什么？（-았/었어요）", "明天打算做什么？（-(으)ㄹ 거예요）", "今天工作里有什么事？向同事说明一下", "写一条给经理的简短汇报（합쇼体）"];
  card.appendChild(kjEl("div", "kj-sub", "不知道写什么？试试：" + prompts[new Date().getDate() % prompts.length]));
  const d1 = document.createElement("textarea"); d1.className = "kj-textarea"; d1.rows = 5; d1.lang = "ko"; d1.value = e.draft; d1.setAttribute("aria-label", "草稿");
  card.appendChild(kjEl("div", "kj-sub", "① 草稿")); card.appendChild(d1);
  const hintBox = kjEl("div");
  card.appendChild(kjBtn("② 看机器提示（离线规则）", "kj-btn kj-btn-ghost", () => {
    hintBox.innerHTML = "";
    const hs = kjDiaryHints(d1.value);
    hintBox.appendChild(kjEl("div", "kj-tag", "🤖 机器提示 · 未经人工核实"));
    if (hs.length) hs.forEach(h => hintBox.appendChild(kjEl("div", "kj-note", h)));
    else hintBox.appendChild(kjEl("div", "kj-sub", "规则检查没有发现问题。这不代表全对——下面的自查问题更重要。"));
    hintBox.appendChild(kjEl("div", "kj-sub", "自查问题：①每句的句尾对象是谁？（朋友 / 同事 / 上司）②动作是谁做的？有没有给自己的动作加 -시-？③过去的事是否用了 -았/었-？④助词：话题用 은/는，新信息用 이/가，地点用 에/에서 分清了吗？"));
  }));
  card.appendChild(hintBox);
  const d2 = document.createElement("textarea"); d2.className = "kj-textarea"; d2.rows = 5; d2.lang = "ko"; d2.value = e.revised; d2.setAttribute("aria-label", "修改稿");
  card.appendChild(kjEl("div", "kj-sub", "③ 修改稿（对照提示重写一遍；拿不准的地方写 [?]）"));
  card.appendChild(d2);
  const d3 = document.createElement("textarea"); d3.className = "kj-textarea"; d3.rows = 2; d3.value = e.unsure; d3.setAttribute("aria-label", "不确定的地方");
  card.appendChild(kjEl("div", "kj-sub", "④ 我不确定的地方（以后问老师或母语者，或在课程里查）")); card.appendChild(d3);
  const save = (status) => {
    e.draft = d1.value; e.revised = d2.value; e.unsure = d3.value; e.status = status || (d2.value.trim() ? "revised" : "draft"); e.updatedAt = Date.now();
    const s = readJSON(STORAGE_DIARY, { entries: [] });
    const i = s.entries.findIndex(x => x.id === e.id);
    if (i >= 0) s.entries[i] = e; else s.entries.push(e);
    writeJSON(STORAGE_DIARY, s); showToast("已保存到本机。");
  };
  const row = kjEl("div", "kj-row");
  row.appendChild(kjBtn("💾 保存草稿", "kj-btn", () => save()));
  row.appendChild(kjBtn("⑤ 复写：隐藏修改稿再写一遍", "kj-btn kj-btn-ghost", () => {
    save();
    const w = kjEl("div");
    w.appendChild(kjEl("div", "kj-sub", "不看修改稿，凭记忆把它重新写一遍："));
    const t = document.createElement("textarea"); t.className = "kj-textarea"; t.rows = 5; t.lang = "ko"; w.appendChild(t);
    w.appendChild(kjBtn("对照", "kj-btn", () => { w.appendChild(kjEl("div", "kj-sub", "你的修改稿：")); w.appendChild(kjEl("div", "kj-passage", d2.value || "（还没有修改稿）")); }));
    kjModal(w);
  }));
  card.appendChild(row);
  body.appendChild(card);
  /* list + export */
  const all = readJSON(STORAGE_DIARY, { entries: [] }).entries.slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  body.appendChild(kjEl("div", "kj-h2", `我的日记（${all.length}）`));
  if (all.length) body.appendChild(kjBtn("⬇ 导出全部日记（.txt）", "kj-chip", () => {
    const txt = all.map(x => `# ${x.date}\n[草稿]\n${x.draft}\n\n[修改稿]\n${x.revised}\n\n[不确定]\n${x.unsure}\n`).join("\n-----\n\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" })); a.download = `korean-diary-${kjToday()}.txt`; document.body.appendChild(a); a.click(); a.remove();
  }));
  all.forEach(x => {
    const r = document.createElement("button"); r.type = "button"; r.className = "kj-lesson-row";
    r.appendChild(kjEl("span", "kj-lesson-code", x.date));
    r.appendChild(kjEl("span", "kj-lesson-t", (x.revised || x.draft || "").slice(0, 40) || "（空）"));
    r.appendChild(kjEl("span", "kj-pill" + (x.status === "revised" ? " is-good" : ""), x.status === "revised" ? "已修改" : "草稿"));
    r.addEventListener("click", () => kjOpen("kj-diary", { id: x.id }));
    body.appendChild(r);
  });
});

/* ---------------------------------------------------------------------
   7. 免费资源库（§6.6）：注明语言、是否需要登录、在线依赖及用途；外链失效不阻断学习
--------------------------------------------------------------------- */
const KJ_RESOURCES = [
  { name: "韩国国立国语院 국립국어원", url: "https://www.korean.go.kr/", lang: "韩语", login: "不需要", use: "语法、拼写规范的权威依据；「온라인가나다」可查以往问答", level: "B1+" },
  { name: "韩国语基础词典 한국어기초사전", url: "https://krdict.korean.go.kr/", lang: "韩语，可切换中文释义", login: "不需要", use: "查词：释义、例句、发音、活用；初级首选", level: "A0+" },
  { name: "线上世宗学堂 Online Sejong Hakdang", url: "https://www.iksi.or.kr/", lang: "多语种（含中文）", login: "课程需要免费注册", use: "免费系统课程与教材", level: "A0+" },
  { name: "世宗学堂教材 nuri-iksi", url: "https://nuri.iksi.or.kr/", lang: "多语种", login: "不需要", use: "下载世宗韩国语教材与音频", level: "A0–B2" },
  { name: "TOPIK 官网", url: "https://www.topik.go.kr/", lang: "韩语 / 英语", login: "查看真题不需要", use: "考试日程、往届公开试题（只在官网使用，本站不复制）", level: "TOPIK" },
  { name: "NIIED 官方考试结构", url: "https://www.niied.go.kr/web/niied/contents/niied_topik", lang: "韩语", login: "不需要", use: "核对 TOPIK 题数、时间、分值", level: "TOPIK" },
  { name: "TOPIK II 写作指南（PDF）", url: "https://exam.topik.go.kr/nasdata/webnas/raonkeditordata/uploadId/2024/02/20240227_175504804_07236.pdf", lang: "韩语", login: "不需要", use: "官方写作评分说明", level: "TOPIK II" }
];
kjRegisterRoute("kj-resources", function () {
  const body = kjScreen("kj-resources", "무료 자료", "免费资源库 · 补充用，不是必需", "首页", showDashboard);
  kjSavePos("kj-resources");
  body.appendChild(kjEl("div", "zone-intro", "本站的核心学习**完全离线、免费、无需注册**。下面这些是可选补充，需要联网；任何一个链接失效都不影响你在本站继续学习。"));
  if (window.kjCoverageReport) {
    const rep = window.kjCoverageReport(), t = rep.total, c = kjEl("div", "kj-card");
    c.appendChild(kjEl("div", "kj-h2", "逐句拆解覆盖"));
    c.appendChild(kjEl("div", "", `全站 ${t.sentences} 处句子：编者已拆解 ${t.done}，待核实 ${t.review}，未拆解 ${t.todo}，不适用 ${t.na}`));
    c.appendChild(kjEl("div", "kj-sub", "「规则分析（待核实）」是程序按规则给的参考，不算已拆解。同一句出现在两处会各算一次。"));
    const d = document.createElement("details"); d.appendChild(Object.assign(document.createElement("summary"), { textContent: "按来源看" }));
    rep.rows.forEach(r => d.appendChild(kjEl("div", "kj-sub", `${r.src}：共 ${r.sentences}，已拆解 ${r.done}，未拆解 ${r.todo}，不适用 ${r.na}`)));
    c.appendChild(d); body.appendChild(c);
  }
  const tbl = document.createElement("table"); tbl.className = "kj-table";
  const h = document.createElement("tr"); ["资源", "语言", "登录", "用途", "适合"].forEach(x => { const th = document.createElement("th"); th.textContent = x; h.appendChild(th); }); tbl.appendChild(h);
  KJ_RESOURCES.forEach(r => {
    const tr = document.createElement("tr");
    const a = document.createElement("a"); a.href = r.url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = r.name;
    const td0 = document.createElement("td"); td0.appendChild(a); tr.appendChild(td0);
    [r.lang, r.login, r.use, r.level].forEach(v => { const td = document.createElement("td"); td.textContent = v; tr.appendChild(td); });
    tbl.appendChild(tr);
  });
  const sc = kjEl("div", "kj-table-scroll"); sc.appendChild(tbl); body.appendChild(sc);
  /* 第二次审核 ⑧：真人听力——只列官方 / 公共机构的免费来源，不下载、不嵌入、不复制音频 */
  body.appendChild(kjEl("h3", "", "🎙️ 真人录音听力（外部来源，需联网）"));
  const rv = kjEl("div", "zone-intro");
  setRichText(rv, "本站自己的听力材料全部是**浏览器合成语音（TTS），不是真人录音**；本站**没有收录任何真人音频**（未获授权不复制）。想听真人发音时，可以到下面的官方来源在线收听，再回到「听力实验室 → 本机音频库」做变速、A-B 复读和听写对照（文件只存在这台设备的浏览器里，不上传；清除网站数据会一起删掉）。\n" +
    "· **TOPIK 官网往届公开试题**（topik.go.kr）：NIIED 每年只公开少量往届试题，含听力 MP3 与听力原文；适合 TOPIK I（A1–A2）、TOPIK II（B1–C2）。\n" +
    "· **世宗学堂教材音频**（nuri.iksi.or.kr）：世宗韩国语教材配套录音；适合 A0–B2。\n" +
    "说明：以上只链接到官方网站首页；具体页面可能随改版变化，本课程**没有逐个核实每个音频页面目前是否在线**，也**没有达到「每级若干段真人素材」的目标**。");
  body.appendChild(rv);
});

/* ---------------------------------------------------------------------
   8. 覆盖清单（§7.4）：自动生成，逐项列出目标、实际数量、重复项、未核验项、缺口
--------------------------------------------------------------------- */
function kjLessonInventory(l) {
  const ex = (l.practice && l.practice.exercises) || [];
  const t = {};
  ex.forEach(e => { t[e.type] = (t[e.type] || 0) + 1; });
  const isGrammar = (l.learn && (l.learn.keyPatterns || []).length) && l.lessonType !== "orientation";
  const target = l.optional ? 6 : (l.lessonType === "review" ? 15 : (isGrammar ? 12 : 0));
  const prompts = ex.map(e => kjNorm([e.prompt, e.promptZh, e.audioText, e.pool ? JSON.stringify(e.pool) : "", e.pairs ? JSON.stringify(e.pairs) : ""].join("|")));
  const dup = prompts.length - new Set(prompts).size;
  const flagged = JSON.stringify(l).split("需要人工核对").length - 1;
  const deepCount = (l.learn && l.learn.keyPatterns || []).filter((p, i) => kjDeepFor(`${l.id}::${i}`)).length;
  return { id: l.id, level: l.level, title: l.titleZh, total: ex.length, target, output: (t.production || 0) + (t.oral || 0), correction: t.correction || 0, delayed: ex.filter(e => e.phase === "delayed").length, dup, flagged, patterns: (l.learn && l.learn.keyPatterns || []).length, deep: deepCount };
}
kjRegisterRoute("kj-coverage", function () {
  const body = kjScreen("kj-coverage", "Coverage", "逐课覆盖清单（自动生成）", "首页", showDashboard);
  kjSavePos("kj-coverage");
  body.appendChild(kjEl("div", "zone-intro", "这张表由程序**实时统计**课程数据生成，不是手写的宣传数字。「目标」来自升级说明 §7.1：基础微课 ≥6 题，常规语法课 ≥12 题，复习课 ≥15 题；阅读/听力类长篇课按完整材料计，不按题数。「未核验」= 课程数据里仍带「需要人工核对」字样的处数。"));
  const ids = []; LEVELS.forEach(lv => lv.modules.forEach(m => m.lessonIds.forEach(id => ids.push(id))));
  (window.KJ_COURSES || []).forEach(c => c.lessonIds.forEach(id => { if (!ids.includes(id)) ids.push(id); }));
  const rows = ids.filter(id => LESSONS[id]).map(id => kjLessonInventory(LESSONS[id]));
  const sum = rows.reduce((a, r) => { a.lessons++; a.ex += r.total; a.meet += (r.target === 0 || r.total >= r.target) ? 1 : 0; a.flag += r.flagged; a.deep += r.deep; a.pat += r.patterns; return a; }, { lessons: 0, ex: 0, meet: 0, flag: 0, deep: 0, pat: 0 });
  const s = kjEl("div", "kj-card");
  s.appendChild(kjEl("div", "", `课程 ${sum.lessons} 节 · 练习题 ${sum.ex} 道 · 达到题量目标 ${sum.meet}/${sum.lessons} 节 · 语法点 ${sum.pat} 个，其中有 12 段式深讲 ${sum.deep} 个 · 仍带「需要人工核对」${sum.flag} 处`));
  const prog = getProgress();
  s.appendChild(kjEl("div", "kj-sub", `你实际完成：${prog.completedLessons.length} 课（题库总量与完成量分开显示）`));
  body.appendChild(s);
  const tbl = document.createElement("table"); tbl.className = "kj-table";
  const h = document.createElement("tr"); ["课", "级别", "题数/目标", "输出", "改错", "隔日", "重复", "深讲/语法点", "未核验"].forEach(x => { const th = document.createElement("th"); th.textContent = x; h.appendChild(th); }); tbl.appendChild(h);
  rows.forEach(r => {
    const tr = document.createElement("tr");
    const ok = r.target === 0 || r.total >= r.target;
    [r.title, r.level, `${r.total}/${r.target || "—"}`, r.output, r.correction, r.delayed, r.dup, `${r.deep}/${r.patterns}`, r.flagged].forEach((v, i) => { const td = document.createElement("td"); td.textContent = v; if (i === 2 && !ok) td.style.color = "#A3271D"; tr.appendChild(td); });
    tr.style.cursor = "pointer"; tr.addEventListener("click", () => showLessonScreen(r.id));
    tbl.appendChild(tr);
  });
  const sc = kjEl("div", "kj-table-scroll"); sc.appendChild(tbl); body.appendChild(sc);
});

/* settings panel gets links to resources + coverage (they are tools, not lessons) */
(function () {
  const exportBtn = document.getElementById("export-btn");
  if (!exportBtn) return;
  const host = exportBtn.parentNode;
  const row = kjEl("div", "kj-row");
  row.appendChild(kjBtn("📚 免费资源库", "kj-chip", () => { document.getElementById("data-mgmt-panel").classList.remove("is-open"); kjOpen("kj-resources"); }));
  row.appendChild(kjBtn("📋 课程覆盖清单", "kj-chip", () => { document.getElementById("data-mgmt-panel").classList.remove("is-open"); kjOpen("kj-coverage"); }));
  row.appendChild(kjBtn("🧭 重新选择起点", "kj-chip", () => { const p = getProfile(); p.onboarded = false; saveProfile(p); document.getElementById("data-mgmt-panel").classList.remove("is-open"); kjOnboarding(); }));
  host.parentNode.insertBefore(row, host.nextSibling);
})();
