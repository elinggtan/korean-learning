/* =====================================================================
   content-topik.js — MD §5 / §7.4 / §9「考试」
   · TOPIK I 听读衔接（可跳过；不换算官方成绩）
   · TOPIK II：学习模式 / 单项计时 / 完整模考 三者分开
   · PBT、IBT 独立配置；IBT 练习模式在 kj-ibt.js
   · 模考：隐藏提示 / 翻译 / 拆句；刷新恢复答案与剩余时间；到时自动交卷，只记一次
   · 交卷后：分项、题型耗时（估算）、错因、建议复习、历史趋势
   · 写作未评：显示「客观题小计，写作待评」，不当零分、不给等级；自评分单独标「估算」
   · 全部题目为本站原创模拟题，不复制真题或官方音频；听力音频为合成语音（TTS）
   状态：kj_topik_v1 = { active:{…}, history:[…], bridge:{…}, writingDrafts:{…} }
   ===================================================================== */
const KJ_TOPIK_CONFIG = {
  PBT: {
    label: "PBT（纸笔考试）",
    checkedOn: "2026-12-22",
    checkedNote: "2026-12-22 对照 NIIED 官网 TOPIK 介绍页（页面最终修改日 2025-09-17）核对：TOPIK II PBT 为听力 50、阅读 50、写作 4 题，满分 300。各部分时间和等级分数线取自本项目需求文档（MD §5），这次查阅的页面没有逐项核对到，正式备考前请再看当年公告。",
    sections: [
      { id: "listening", label: "听力 듣기", count: 50, minutes: 60, max: 100, period: 1 },
      { id: "writing", label: "写作 쓰기", count: 4, minutes: 50, max: 100, period: 1 },
      { id: "reading", label: "阅读 읽기", count: 50, minutes: 70, max: 100, period: 2 }
    ],
    total: 300,
    levels: [[6, 230, 300], [5, 190, 229], [4, 150, 189], [3, 120, 149]],
    writingPoints: { 51: 10, 52: 10, 53: 30, 54: 50 },
    playRule: "本站模考：每段听力只能播放 1 次（语音合成）。官方播放规则请以考试当年公告为准。"
  },
  IBT: {
    label: "IBT（机考）",
    checkedOn: "2026-12-22",
    source: "NIIED 官网 TOPIK 介绍页 niied.go.kr/web/niied/contents/niied_topik（页面最终修改日 2025-09-17）",
    /* 只写官方页面上实际读到的数字 */
    verified: {
      I: { listening: 26, reading: 26, minutes: 70, total: 400, levels: [[1, 121, 235], [2, 236, 400]] },
      II: { listening: 30, reading: 30, writing: 3, minutes: 125, total: 600, levels: [[3, 191, 290], [4, 291, 360], [5, 361, 430], [6, 431, 600]] }
    },
    source2: ["https://www.niied.go.kr/convert/preview/1764681501492/index.html", "https://www.niied.go.kr/convert/preview/1764493685609/index.html"],
    checkedNote: "2026-12-22 核对 NIIED 两份公开文件（2024-11-12 的 IBT 变更公告；2025-09-24 修订的基本运营规定）：听力 30 题 35 分钟、写作 3 题 50 分钟、阅读 30 题 40 分钟，满分 600。文件没有写每题分值、题型比例、听力播放次数和科目间休息，这些都不能当成官方规定。科目顺序按规定里的列出顺序。",
    sections: [
      { id: "listening", label: "听力 듣기", count: 30, minutes: 35 },
      { id: "writing", label: "写作 쓰기", count: 3, minutes: 50 },
      { id: "reading", label: "阅读 읽기", count: 30, minutes: 40 }
    ]
  }
};
/* PBT 总分 → 等级。返回 3–6 或 0（未达 3 级）。只接受 0–300 的整数。 */
function kjTopikLevel(total) {
  const t = Math.round(Number(total));
  if (!(t >= 0 && t <= 300)) return null;
  const hit = KJ_TOPIK_CONFIG.PBT.levels.find(([, lo, hi]) => t >= lo && t <= hi);
  return hit ? hit[0] : 0;
}
window.KJ_TOPIK_PAPERS = window.KJ_TOPIK_PAPERS || [];
/* 让正确答案均匀分布在 ①–④：把正确项与目标位置对调（只交换两项），
   并同步改写解析里的 ①②③④ 引用。目标位置按每 4 题一组的固定排列，结果可复现。 */
function kjTopikBalance(list) {
  const PERMS = [[2, 0, 3, 1], [1, 3, 0, 2], [3, 1, 2, 0], [0, 2, 1, 3], [1, 0, 3, 2], [2, 3, 0, 1]];
  const C = "①②③④";
  list.forEach((q, i) => {
    q.opts = q.opts.map(o => o.replace(/^[①②③④]\s*/, ""));
    if (q.noBalance) return;   /* 插句题选项固定为 ㉠㉡㉢㉣ */
    const t = PERMS[Math.floor(i / 4) % PERMS.length][i % 4];
    const a = q.ans; if (a === t) return;
    [q.opts[a], q.opts[t]] = [q.opts[t], q.opts[a]];
    const sw = str => String(str || "").replace(/[①②③④]/g, ch => { const k = C.indexOf(ch); return C[k === a ? t : k === t ? a : k]; });
    q.dist = sw(q.dist); q.ex = sw(q.ex); q.ans = t;
  });
  return list;
}

/* ---------------------------------------------------------------------
   TOPIK I 听读衔接（每题：中文解析、关键词、回到基础课）
--------------------------------------------------------------------- */
const KJ_BRIDGE = [
  /* 图片选词：用图标代表图片 */
  ["pic", KJX.mc("br-p1", "🖼️ 看图选词：🏥", ["병원", "은행", "학교", "식당"], "병원", "병원 = 医院。", { key: "병원", lesson: "a1-m3-l2" })],
  ["pic", KJX.mc("br-p2", "🖼️ 看图选词：☔", ["비가 와요", "눈이 와요", "더워요", "바람이 불어요"], "비가 와요", "비가 오다 = 下雨（韩语说「雨来」）。", { key: "비", lesson: "a1-m2-l3" })],
  ["pic", KJX.mc("br-p3", "🖼️ 看图选词：🚌", ["버스", "지하철", "택시", "비행기"], "버스", "버스 = 公交车。", { key: "버스", lesson: "a1-m3-l4" })],
  ["pic", KJX.ls("br-p4", "사과 세 개 주세요.", "听，对方要买什么？", ["🍎🍎🍎", "🍎", "🍐🍐🍐", "🍌🍌"], "🍎🍎🍎", "사과 = 苹果，세 개 = 三个（固有词数字 셋 → 세 + 单位）。", { key: "사과 · 세 개", lesson: "a2-m1-l7" })],
  /* 数字、时间 */
  ["num", KJX.ls("br-n1", "지금 세 시 반이에요.", "听，现在几点？", ["3:30", "3:00", "4:30", "2:30"], "3:30", "세 시 = 三点（固有词），반 = 半。", { key: "세 시 반", lesson: "a2-m1-l4" })],
  ["num", KJX.ls("br-n2", "이거 만 이천 원이에요.", "听，多少钱？", ["12,000원", "2,000원", "10,200원", "20,000원"], "12,000원", "만 = 一万，이천 = 两千（汉字词数字）。韩语按「万」计数。", { key: "만 이천 원", lesson: "a0-m2-l8" })],
  ["num", KJX.ls("br-n3", "생일이 시월 이 일이에요.", "听，生日是哪天？", ["10月2日", "12月2日", "2月10日", "10月12日"], "10月2日", "시월 = 十月（不是 십월），이 일 = 2 日。", { key: "시월 · 이 일", lesson: "a1-m2-l4" })],
  ["num", KJX.ls("br-n4", "제 전화번호는 공일공에 이삼사오에 육칠팔구예요.", "听，号码是？", ["010-2345-6789", "010-2354-6789", "011-2345-6789", "010-2345-6798"], "010-2345-6789", "电话号码用汉字词数字，0 读 공，「-」读 에。", { key: "공일공", lesson: "a0-m2-l8" })],
  /* 生活问答 */
  ["qa", KJX.ls("br-q1", "주말에 뭐 했어요?", "听问题，选合适的回答。", ["친구하고 영화를 봤어요.", "네, 주말이에요.", "아니요, 영화예요.", "주말에 갈 거예요."], "친구하고 영화를 봤어요.", "问「周末做了什么」（过去），要用过去时回答做的事。", { key: "뭐 했어요?", lesson: "a1-m1-l1" })],
  ["qa", KJX.ls("br-q2", "커피 좋아해요?", "听问题，选合适的回答。", ["네, 아주 좋아해요.", "네, 커피예요.", "아니요, 커피가 있어요.", "커피를 마셨어요."], "네, 아주 좋아해요.", "问喜不喜欢，用 좋아해요 / 안 좋아해요 回答。", { key: "좋아해요?", lesson: "a0-m2-l4" })],
  ["qa", KJX.ls("br-q3", "어디에 살아요?", "听问题，选合适的回答。", ["서울에 살아요.", "서울에서 살아요?", "서울이에요?", "서울에 가요."], "서울에 살아요.", "살다 前面「에」和「에서」都可以；这里要回答住在哪儿。", { key: "어디에 살아요?", lesson: "a0-m2-l2" })],
  ["qa", KJX.ls("br-q4", "몇 시에 만날까요?", "听问题，选合适的回答。", ["일곱 시에 만나요.", "일곱 명이에요.", "칠 일에 만났어요.", "만나서 반가워요."], "일곱 시에 만나요.", "-(으)ㄹ까요? 是提议，回答具体时间。时间的「点」用固有词：일곱 시。", { key: "몇 시", lesson: "a0-m3-l5" })],
  /* 简短通知 */
  ["notice", KJX.mc("br-t1", "📄 读通知：「[안내] 이번 주 토요일은 도서관이 쉽니다. 일요일에는 오전 10시에 문을 엽니다.」以下正确的是：", ["星期六图书馆不开", "星期天下午开门", "星期六上午 10 点开门", "星期天不开"], "星期六图书馆不开", "쉽니다 = 休息（不营业）；문을 엽니다 = 开门（열다 → 엽니다）。", { key: "쉽니다 · 문을 엽니다", lesson: "a0-m2-l5" })],
  ["notice", KJX.mc("br-t2", "📄 读通知：「엘리베이터 점검 중입니다. 계단을 이용해 주세요.」意思是：", ["电梯在检修，请走楼梯", "电梯在 2 楼", "楼梯在检修", "请用电梯"], "电梯在检修，请走楼梯", "점검 = 检修；이용하다 = 使用；-아/어 주세요 = 请。", { key: "점검 · 계단", lesson: "a2-m1-l6" })],
  ["notice", KJX.mc("br-t3", "📄 读通知：「수업은 3시부터 5시까지입니다. 늦지 마세요.」以下正确的是：", ["课从 3 点到 5 点", "课从 5 点开始", "可以晚到", "课只有 3 小时"], "课从 3 点到 5 点", "부터 = 从，까지 = 到；-지 마세요 = 请不要。", { key: "부터 · 까지", lesson: "a1-m1-l7" })],
  /* 日常对话 */
  ["dlg", KJX.ls("br-d1", "여자: 이 가방 얼마예요? 남자: 삼만 원이에요. 여자: 좀 비싸네요. 다른 건 없어요?", "听对话，女人想要什么？", ["看看别的包", "买这个包", "退货", "要袋子"], "看看别的包", "다른 건 = 다른 것은（别的）。「좀 비싸네요」说明嫌贵。", { key: "다른 건 없어요?", lesson: "a0-m3-l3" })],
  ["dlg", KJX.ls("br-d2", "남자: 내일 같이 점심 먹을까요? 여자: 미안해요. 내일은 약속이 있어요. 모레는 어때요?", "听对话，女人的意思是？", ["明天不行，后天可以", "明天可以", "她不想吃午饭", "她今天有约"], "明天不行，后天可以", "모레 = 后天；어때요? = 怎么样？", { key: "모레는 어때요?", lesson: "a1-m3-l3" })],
  ["dlg", KJX.ls("br-d3", "여자: 실례지만, 지하철역이 어디예요? 남자: 저기 은행 옆에 있어요.", "听对话，地铁站在哪儿？", ["银行旁边", "银行对面", "学校旁边", "银行里面"], "银行旁边", "옆 = 旁边；N에 있어요 = 在 N。", { key: "은행 옆", lesson: "a0-m3-l4" })]
];
const BRIDGE_LABEL = { pic: "图片选词", num: "数字与时间", qa: "生活问答", notice: "简短通知", dlg: "日常对话" };

(function () {
  const S = () => readJSON(STORAGE_TOPIK, {});
  const W = s => writeJSON(STORAGE_TOPIK, s);
  window.KJ_OWNER_LABELS = window.KJ_OWNER_LABELS || {};
  window.KJ_OWNER_LABELS["zone-topik"] = "TOPIK 备考中心";
  window.KJ_EXTRA_EXERCISE_SOURCES = window.KJ_EXTRA_EXERCISE_SOURCES || {};
  /* 错题本里能找回 TOPIK 题：key = zone-topik::<paper>::<sec>-<n> 或 zone-topik::bridge::<id> */
  window.KJ_EXTRA_EXERCISE_SOURCES["zone-topik"] = () => {
    const out = KJ_BRIDGE.map(b => b[1]);
    KJ_TOPIK_PAPERS.concat(window.KJ_TOPIK_DRILL ? [window.KJ_TOPIK_DRILL] : []).forEach(p => ["listening", "reading"].forEach(sec => (p[sec] || []).forEach(q => out.push(toEx(p, sec, q)))));
    return out;
  };
  function audioText(p, q) { const a = q.aud ? p.audios[q.aud] : q.audio; return a ? a.map(l => l[1]).join(" ") : ""; }
  function toEx(p, sec, q) {
    const base = { id: `${p.id}-${sec}-${q.n}`, options: q.opts, answer: q.opts[q.ans], explanation: explainText(p, sec, q) };
    return sec === "listening" ? Object.assign(base, { type: "listening-choice", audioText: audioText(p, q), promptZh: `TOPIK II 听力 ${q.n}. ${q.stem}` })
      : Object.assign(base, { type: "multiple-choice", prompt: (q.psg ? p.passages[q.psg] : q.text || ""), promptZh: `TOPIK II 阅读 ${q.n}. ${q.stem}` });
  }
  function explainText(p, sec, q) {
    return [q.ex, q.key ? "🔑 关键句：" + q.key : "", q.dist ? "干扰项：" + q.dist : ""].filter(Boolean).join("\n");
  }

  /* 离开 TOPIK 页面时一定关掉考试模式 */
  const _show = window.showScreen;
  window.showScreen = function (id) { if (id !== "screen-kj-topik") KJ_EXAM_MODE = false; return _show.apply(this, arguments); };

  /* ---------- 首页 ---------- */
  kjRegisterRoute("kj-topik", function (params) {
    params = params || {};
    KJ_EXAM_MODE = false;
    const act = S().active;
    if (params.tab === "bridge") return openBridge();
    if (params.tab === "study") return openStudy(params);
    if (params.tab === "exam" || (act && !act.submitted && params.resume !== false && params.tab !== "home")) { if (act && !act.submitted) return runExam(); }
    if (params.tab === "result") return openResult(params.attemptId);
    if (params.tab === "writing") return openWriting(params);
    if (params.tab === "drill") return openDrill(params);
    const body = kjScreen("kj-topik", "TOPIK 준비", "TOPIK 备考中心", "首页", () => showDashboard());
    kjSavePos("kj-topik", { tab: "home" });
    const intro = kjEl("div", "zone-intro");
    setRichText(intro, "**三种用法分开**：学习模式（可看解析、翻译、拆句）→ 单项计时（一科、限时、交卷后才看解析）→ 完整模考（按官方科目顺序：听力 → 写作 → 阅读）。\n\n本站题目全部是**原创模拟题**，听力为**合成语音**，不是真题和官方音频。站内等级（A0–C2）、语言学校级别和学习进度**不换算**为 TOPIK 官方成绩。");
    body.appendChild(intro);
    if (act && !act.submitted) body.appendChild(kjBtn("⏯ 继续未交卷的考试（剩余时间照常计算）", "kj-btn", () => runExam()));
    /* 配置 */
    const cfg = kjEl("div", "kj-card"); cfg.appendChild(kjEl("div", "kj-h2", "考试形式与配置"));
    const P = KJ_TOPIK_CONFIG.PBT;
    cfg.appendChild(kjEl("div", "kj-sub", `✅ ${P.label}：` + P.sections.map(s => `${s.label} ${s.count} 题 / ${s.minutes} 分钟 / ${s.max} 分`).join("　") + `　总分 ${P.total}`));
    cfg.appendChild(kjEl("div", "kj-sub", "等级：" + P.levels.slice().reverse().map(([l, lo, hi]) => `${l} 级 ${lo}–${hi}`).join(" · ") + "　（120 分以下不判定 TOPIK II 等级）"));
    cfg.appendChild(kjEl("div", "kj-note", `核对日期 ${P.checkedOn}：${P.checkedNote}`));
    { const I = KJ_TOPIK_CONFIG.IBT, v = I.verified.II;
      cfg.appendChild(kjEl("div", "kj-sub", `📋 ${I.label}（TOPIK II，${I.checkedOn} 核对）：听力 ${v.listening} 题 · 阅读 ${v.reading} 题 · 写作 ${v.writing} 题 · 共 ${v.minutes} 分钟 · 满分 ${v.total}；` + v.levels.map(([l, lo, hi]) => `${l} 级 ${lo}–${hi}`).join(" · ") + `。来源：${I.source}`));
      cfg.appendChild(kjEl("div", "kj-sub", I.checkedNote)); }
    body.appendChild(cfg);
    /* 入口 */
    body.appendChild(kjBtn("🪜 TOPIK I 听读衔接（可跳过）", "kj-lesson-row", () => kjOpen("kj-topik", { tab: "bridge" })));
    body.appendChild(kjBtn("✍️ 写作专项：51 / 52 补句、53 图表说明、54 议论文（原稿纸）", "kj-lesson-row", () => kjOpen("kj-topik", { tab: "writing" })));
    body.appendChild(kjBtn("🎯 题型专项训练：按题型集中练（听力 / 阅读每类 ≥ 10 题，可看解析）", "kj-lesson-row", () => kjOpen("kj-topik", { tab: "drill" })));
    if (KJ_ROUTES["kj-ibt"]) body.appendChild(kjBtn("🖥 IBT 机考练习：分科计时、键盘输入、两套原创卷", "kj-lesson-row", () => kjOpen("kj-ibt")));
    body.appendChild(kjEl("div", "kj-h2", "原创模拟卷（PBT）"));
    if (!KJ_TOPIK_PAPERS.length) body.appendChild(kjEl("div", "review-empty-box", "模拟卷尚未载入。"));
    KJ_TOPIK_PAPERS.forEach(p => {
      const card = kjEl("div", "kj-card");
      card.appendChild(kjEl("div", "kj-h2", p.title));
      const counts = `听力 ${(p.listening || []).length} · 写作 ${(p.writing || []).length} · 阅读 ${(p.reading || []).length}`;
      card.appendChild(kjEl("div", "kj-sub", counts + (p.complete ? "　· 完整卷" : "　· 未成整卷，仅作专项训练")));
      const row = kjEl("div", "kj-row");
      row.appendChild(kjBtn("📖 学习模式", "kj-btn kj-btn-ghost", () => kjOpen("kj-topik", { tab: "study", paper: p.id, sec: "listening" })));
      P.sections.forEach(s => { if ((p[s.id] || []).length === s.count) row.appendChild(kjBtn(`⏱ ${s.label.split(" ")[0]}单项`, "kj-btn kj-btn-ghost", () => startExam(p.id, "section", s.id))); });
      if (p.complete) row.appendChild(kjBtn("📝 完整模考", "kj-btn", () => startExam(p.id, "full")));
      card.appendChild(row);
      body.appendChild(card);
    });
    /* 历史 */
    const hist = (S().history || []).slice(-10).reverse();
    const hc = kjEl("div", "kj-card"); hc.appendChild(kjEl("div", "kj-h2", "📈 历史记录与趋势"));
    if (!hist.length) hc.appendChild(kjEl("div", "kj-sub", "还没有交卷记录。"));
    hist.forEach(h => {
      const line = kjBtn(`${h.date} · ${h.paperTitle} · ${h.mode === "full" ? "完整模考" : "单项 " + h.sections.join("/")} · ${summaryLine(h)}`, "kj-link", () => kjOpen("kj-topik", { tab: "result", attemptId: h.id }));
      hc.appendChild(line);
    });
    body.appendChild(hc);
  });

  function summaryLine(h) {
    const parts = [];
    if (h.score.listening != null) parts.push(`听力 ${h.score.listening}`);
    if (h.score.reading != null) parts.push(`阅读 ${h.score.reading}`);
    if (h.sections.includes("writing")) parts.push(h.writingSelf != null ? `写作估算 ${h.writingSelf}` : "写作待评");
    return parts.join(" / ");
  }

  /* ---------- 衔接 ---------- */
  function openBridge() {
    const body = kjScreen("kj-topik", "TOPIK I 연결 연습", "TOPIK I 听读衔接（可跳过）", "TOPIK 备考中心", () => kjOpen("kj-topik", { tab: "home" }));
    kjSavePos("kj-topik", { tab: "bridge" });
    const intro = kjEl("div", "zone-intro");
    setRichText(intro, "进 TOPIK II 之前，先确认初级听读没有漏洞：图片选词 → 数字时间 → 生活问答 → 简短通知 → 日常对话。每题答完有中文解析、关键词和**回到基础课**的按钮。\n\n这里的对错只帮你找薄弱点，**不换算为任何官方成绩**。已经很熟的可以直接跳过。");
    body.appendChild(intro);
    body.appendChild(kjBtn("跳过衔接，去 TOPIK II →", "kj-link", () => kjOpen("kj-topik", { tab: "home" })));
    let cur = "";
    KJ_BRIDGE.forEach(([cat, ex]) => {
      if (cat !== cur) { cur = cat; body.appendChild(kjEl("div", "kj-h2", BRIDGE_LABEL[cat])); }
      const wrap = kjEl("div", "kj-card");
      wrap.appendChild(buildExerciseFromData(ex, `zone-topik::bridge::${ex.id}`));
      const foot = kjEl("div", "kj-row");
      foot.appendChild(kjEl("span", "kj-sub", "🔑 关键词：" + ex.key));
      const L = getAllLessonsFlat().find(l => l.id === ex.lesson);
      if (L) foot.appendChild(kjBtn(`↩ 回到基础课：${L.titleZh}`, "kj-link", () => showLessonScreen(L.id)));
      wrap.appendChild(foot);
      body.appendChild(wrap);
    });
  }

  /* ---------- 学习模式 ---------- */
  function openStudy(params) {
    const p = KJ_TOPIK_PAPERS.find(x => x.id === params.paper); if (!p) return kjOpen("kj-topik", { tab: "home" });
    const sec = params.sec || "listening";
    const body = kjScreen("kj-topik", p.title, "学习模式：可看解析、翻译、拆句，不计时、不计分", "TOPIK 备考中心", () => kjOpen("kj-topik", { tab: "home" }));
    kjSavePos("kj-topik", { tab: "study", paper: p.id, sec });
    const tabs = kjEl("div", "scene-tabs");
    [["listening", "听力"], ["reading", "阅读"], ["writing", "写作"]].forEach(([id, t]) => tabs.appendChild(kjBtn(`${t} (${(p[id] || []).length})`, "scene-tab" + (id === sec ? " is-active" : ""), () => kjOpen("kj-topik", { tab: "study", paper: p.id, sec: id }))));
    body.appendChild(tabs);
    if (sec === "writing") { (p.writing || []).forEach(w => body.appendChild(writingCard(p, w, { study: true }))); return; }
    let lastShared = null;
    (p[sec] || []).forEach(q => {
      const card = kjEl("div", "kj-card");
      const shared = q.aud || q.psg;
      if (sec === "listening") {
        const lines = q.aud ? p.audios[q.aud] : q.audio;
        if (!shared || shared !== lastShared) {
          const a = kjEl("div", "kj-sub", "🔊 合成语音"); a.appendChild(makeSpeakButton(lines.map(l => l[1]).join(" "))); card.appendChild(a);
          const det = document.createElement("details"); det.appendChild(Object.assign(document.createElement("summary"), { textContent: "看原文和翻译" }));
          lines.forEach(([sp, ko, zh]) => { const d = kjEl("div", "kj-dlg-line"); d.appendChild(kjEl("span", "kj-code", sp)); const k = kjEl("span", "kj-ko", ko); d.appendChild(k); if (zh) d.appendChild(kjEl("div", "kj-sub", zh)); const bb = kjBreakdownButton(ko); if (bb) d.appendChild(bb); det.appendChild(d); });
          card.appendChild(det);
        }
      } else if (!shared || shared !== lastShared) {
        const txt = q.psg ? p.passages[q.psg] : q.text;
        if (txt) { const t = kjEl("div", "kj-ko kj-passage"); setRichText(t, txt); card.appendChild(t); }
        if (q.psgZh || (q.psg && p.passagesZh && p.passagesZh[q.psg])) { const det = document.createElement("details"); det.appendChild(Object.assign(document.createElement("summary"), { textContent: "看翻译" })); det.appendChild(kjEl("div", "kj-sub", q.psgZh || p.passagesZh[q.psg])); card.appendChild(det); }
        const bl = txt && kjBreakdownList(txt); if (bl) card.appendChild(bl);
      }
      lastShared = shared;
      card.appendChild(studyQuestion(p, sec, q));
      body.appendChild(card);
    });
  }
  function studyQuestion(p, sec, q) {
    const box = kjEl("div", "exercise-box");
    setRichText(box.appendChild(kjEl("div", "exercise-prompt-zh", "")), `${q.n}. ${q.stem}`);
    const opts = kjEl("div", "mc-options"); box.appendChild(opts);
    const exp = kjEl("div", "exercise-explanation"); exp.style.display = "none"; box.appendChild(exp);
    let done = false;
    q.opts.forEach((o, i) => {
      const b = kjBtn(`${"①②③④"[i]} ${o}`, "mc-option", () => {
        if (done) return; done = true;
        const ok = i === q.ans;
        b.classList.add(ok ? "is-correct" : "is-wrong");
        if (!ok) opts.children[q.ans].classList.add("is-correct");
        setRichText(exp, (ok ? "✅ 正确。" : `❌ 正确答案是 ${"①②③④"[q.ans]}。`) + "\n" + explainText(p, sec, q));
        exp.style.display = "block";
        const key = `zone-topik::${p.id}::${p.id}-${sec}-${q.n}`;
        recordAnswerResult("zone-topik", key, sec === "listening" ? "listening-choice" : "multiple-choice", ok, { given: o, expected: q.opts[q.ans], prompt: `TOPIK ${sec === "listening" ? "听力" : "阅读"} ${q.n}. ${q.stem}`, explanation: explainText(p, sec, q) });
        kjTopikMarkPracticed(key);
      });
      opts.appendChild(b);
    });
    return box;
  }

  /* ---------- 模考引擎 ---------- */
  function startExam(paperId, mode, secId) {
    const s = S();
    if (s.active && !s.active.submitted) {
      if (!confirm("还有一场没交卷的考试。开始新考试会放弃那一场（不计分）。确定吗？")) { runExam(); return; }
    }
    const P = KJ_TOPIK_CONFIG.PBT;
    const secs = mode === "full" ? P.sections.map(x => x.id) : [secId];
    s.active = { id: "att-" + Date.now(), paperId, mode, sections: secs, idx: 0, answers: {}, writing: {}, plays: {}, times: {}, endsAt: null, startedAt: Date.now(), submitted: false, finished: [] };
    W(s); runExam();
  }
  let ticker = null;
  function runExam() {
    clearInterval(ticker);
    const s = S(); const a = s.active; if (!a || a.submitted) return kjOpen("kj-topik", { tab: "home" });
    const p = KJ_TOPIK_PAPERS.find(x => x.id === a.paperId); if (!p) { delete s.active; W(s); return kjOpen("kj-topik", { tab: "home" }); }
    const P = KJ_TOPIK_CONFIG.PBT;
    const secId = a.sections[a.idx]; const sec = P.sections.find(x => x.id === secId);
    if (!a.endsAt) { a.endsAt = Date.now() + sec.minutes * 60000; a.secStart = Date.now(); W(s); }
    KJ_EXAM_MODE = true;
    const body = kjScreen("kj-topik", p.title, `${a.mode === "full" ? "完整模考" : "单项计时"} · ${sec.label}（${a.idx + 1}/${a.sections.length}）`, "暂离（进度保留）", () => { KJ_EXAM_MODE = false; clearInterval(ticker); kjOpen("kj-topik", { tab: "home", resume: false }); });
    kjSavePos("kj-topik", { tab: "exam" });
    const timer = kjEl("div", "kj-timer"); body.appendChild(timer);
    body.appendChild(kjEl("div", "kj-note", "考试中：提示、翻译、拆句、答案都已隐藏。刷新或暂离后回来，已答内容和剩余时间都会恢复；时间到会自动交卷。" + (secId === "listening" ? "\n" + P.playRule : "")));
    /* 每个计时器只属于「这一场的这一科」：科目一换，旧计时器立即停，不会把下一科也交掉 */
    const myIdx = a.idx, myId = a.id; let myTicker = null;
    const tick = () => {
      const cur = S().active;
      if (!cur || cur.submitted || cur.id !== myId || cur.idx !== myIdx) { clearInterval(myTicker); return; }
      const left = Math.max(0, a.endsAt - Date.now());
      timer.textContent = `⏱ 剩余 ${String(Math.floor(left / 60000)).padStart(2, "0")}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")}`;
      timer.classList.toggle("is-low", left < 5 * 60000);
      if (left <= 0) { clearInterval(myTicker); finishSection(true); }
    };
    if (Date.now() >= a.endsAt) { finishSection(true); return; }
    tick(); myTicker = ticker = setInterval(tick, 1000);
    const save = () => { const x = S(); x.active = a; W(x); };
    if (secId === "writing") {
      (p.writing || []).forEach(w => body.appendChild(writingCard(p, w, { exam: a, save })));
    } else {
      let lastShared = null;
      (p[secId] || []).forEach(q => {
        const card = kjEl("div", "kj-card");
        const shared = q.aud || q.psg;
        if (!shared || shared !== lastShared) {
          if (secId === "listening") {
            const pk = q.aud || ("q" + q.n);
            const used = a.plays[pk] || 0;
            const btn = kjBtn(used ? "已播放（每段 1 次）" : "▶ 播放（只能播放 1 次）", "kj-btn", () => {
              if ((a.plays[pk] || 0) >= 1) return;
              a.plays[pk] = 1; save(); btn.disabled = true; btn.textContent = "播放中……";
              const lines = q.aud ? p.audios[q.aud] : q.audio;
              examPlay(lines, () => { btn.textContent = "已播放（每段 1 次）"; });
            });
            btn.disabled = !!used; card.appendChild(btn);
            if (!pickKoreanVoice()) card.appendChild(kjBtn("设备没有韩语语音 → 显示原文（本题记为阅读替代）", "kj-link", (e) => { const lines = q.aud ? p.audios[q.aud] : q.audio; e.target.replaceWith(kjEl("div", "kj-ko", lines.map(l => l[1]).join(" "))); a.textFallback = true; save(); }));
          } else {
            const txt = q.psg ? p.passages[q.psg] : q.text;
            if (txt) { const t = kjEl("div", "kj-ko kj-passage"); setRichText(t, txt); card.appendChild(t); }
          }
        }
        lastShared = shared;
        const box = kjEl("div", "exercise-box");
        setRichText(box.appendChild(kjEl("div", "exercise-prompt", "")), `${q.n}. ${q.stem}`);
        const opts = kjEl("div", "mc-options");
        const k = `${secId}-${q.n}`;
        q.opts.forEach((o, i) => {
          const b = kjBtn(`${"①②③④"[i]} ${o}`, "mc-option" + (a.answers[k] === i ? " is-picked" : ""), () => {
            a.answers[k] = i;
            if (a.times[k] == null) { a.times[k] = Math.round((Date.now() - (a.lastAt || a.secStart)) / 1000); a.lastAt = Date.now(); }
            save();
            opts.querySelectorAll(".mc-option").forEach(x => x.classList.remove("is-picked")); b.classList.add("is-picked");
          });
          opts.appendChild(b);
        });
        box.appendChild(opts); card.appendChild(box); body.appendChild(card);
      });
    }
    const n = secId === "writing" ? null : (p[secId] || []).length;
    body.appendChild(kjBtn(a.idx + 1 < a.sections.length ? `交本科，进入下一科 →` : "交卷", "check-btn", () => {
      const unanswered = n ? n - Object.keys(a.answers).filter(x => x.startsWith(secId + "-")).length : 0;
      if (!confirm(unanswered ? `还有 ${unanswered} 题没答。确定交${a.idx + 1 < a.sections.length ? "本科" : "卷"}吗？交了就不能改。` : "确定交卷吗？交了就不能改。")) return;
      finishSection(false);
    }));
  }
  function examPlay(lines, done) {
    kjSound.seq(lines.map(l => l[1]), { exam: true, quiet: true, plain: true, rate: 0.95, gap: 0.5, onfail: () => done() }).then(r => { if (r === "end") done(); });
  }
  /* 交一科。auto=true 表示时间到。整场只在最后一科结束时写一次历史记录。 */
  function finishSection(auto) {
    clearInterval(ticker);
    const s = S(); const a = s.active; if (!a || a.submitted) return;
    const secId = a.sections[a.idx];
    if (!a.finished.includes(secId)) a.finished.push(secId);
    if (auto) a.autoSubmitted = (a.autoSubmitted || []).concat([secId]);
    if (a.idx + 1 < a.sections.length) {
      a.idx++; a.endsAt = null; a.lastAt = null; W(s);
      if (auto) showToast("时间到，本科已自动交卷。");
      return runExam();
    }
    a.submitted = true;
    const res = scoreAttempt(a);
    s.history = s.history || [];
    if (!s.history.some(h => h.id === a.id)) s.history.push(res);   /* 同一场只记一次 */
    delete s.active; W(s);
    KJ_EXAM_MODE = false;
    if (auto) showToast("时间到，已自动交卷。");
    kjOpen("kj-topik", { tab: "result", attemptId: a.id });
  }
  function scoreAttempt(a) {
    const p = KJ_TOPIK_PAPERS.find(x => x.id === a.paperId);
    const score = {}; const byType = {}; const wrong = [];
    ["listening", "reading"].forEach(sec => {
      if (!a.sections.includes(sec)) return;
      let pts = 0;
      (p[sec] || []).forEach(q => {
        const k = `${sec}-${q.n}`; const ok = a.answers[k] === q.ans;
        if (ok) pts += 2;
        const t = byType[sec + ":" + q.type] = byType[sec + ":" + q.type] || { sec, type: q.type, n: 0, ok: 0, sec_time: 0 };
        t.n++; if (ok) t.ok++; t.sec_time += a.times[k] || 0;
        if (!ok) wrong.push({ sec, n: q.n, picked: a.answers[k], ans: q.ans });
        recordAnswerResult("zone-topik", `zone-topik::${p.id}::${p.id}-${sec}-${q.n}`, sec === "listening" ? "listening-choice" : "multiple-choice", ok);
      });
      score[sec] = pts;
    });
    return { id: a.id, date: kjToday(), paperId: p.id, paperTitle: p.title, mode: a.mode, sections: a.sections.slice(), score, byType: Object.values(byType), wrong, writing: a.writing || {}, writingSelf: null, autoSubmitted: a.autoSubmitted || [], textFallback: !!a.textFallback, minutes: Math.round((Date.now() - a.startedAt) / 60000) };
  }

  /* ---------- 结果 ---------- */
  const TYPE_ZH = { picture: "看图 / 图表", next: "接话", action: "接下来的行动", match: "内容一致", main: "中心思想", purpose: "目的", attitude: "态度", detail: "细节", inference: "推断", "blank-grammar": "语法填空", synonym: "同义表达", topic: "说明的对象", order: "排序", blank: "上下文填空", headline: "新闻标题", insert: "插入句子", main_r: "主旨", feeling: "心情 / 态度" };
  const TYPE_REVIEW = { next: ["听力实验室：求助句与接话", () => kjOpen("kj-listening", { tab: "help" })], "blank-grammar": ["易混语法库", () => kjOpen("kj-confusables")], synonym: ["易混语法库", () => kjOpen("kj-confusables")], attitude: ["敬语学院 H19：拒绝、催促、表达异议", () => showLessonScreen("hon-h19")], purpose: ["职场韩语 BK06 会议", () => showLessonScreen("biz-bk06")] };
  function openResult(id) {
    const h = (S().history || []).find(x => x.id === id); if (!h) return kjOpen("kj-topik", { tab: "home" });
    const p = KJ_TOPIK_PAPERS.find(x => x.id === h.paperId);
    const body = kjScreen("kj-topik", "결과", `${h.paperTitle} · ${h.date}`, "TOPIK 备考中心", () => kjOpen("kj-topik", { tab: "home", resume: false }));
    kjSavePos("kj-topik", { tab: "result", attemptId: id });
    const sc = kjEl("div", "kj-card"); sc.appendChild(kjEl("div", "kj-h2", "分项"));
    if (h.score.listening != null) sc.appendChild(kjEl("div", "kj-sub", `听力 ${h.score.listening} / 100`));
    if (h.score.reading != null) sc.appendChild(kjEl("div", "kj-sub", `阅读 ${h.score.reading} / 100`));
    const obj = (h.score.listening || 0) + (h.score.reading || 0);
    const hasW = h.sections.includes("writing");
    if (h.mode === "full") {
      if (h.writingSelf == null) {
        sc.appendChild(kjEl("div", "kj-h2", `客观题小计 ${obj} / 200，写作待评`));
        sc.appendChild(kjEl("div", "kj-sub", "写作还没有评分，所以不显示总分和等级（不会把写作当 0 分）。可以在下面按评分维度自评，得到一个**估算**。"));
      } else {
        const est = obj + h.writingSelf; const lv = kjTopikLevel(est);
        sc.appendChild(kjEl("div", "kj-h2", `估算总分 ${est} / 300（写作为自评估算）`));
        sc.appendChild(kjEl("div", "kj-sub", lv ? `估算等级：${lv} 级（自评，非官方成绩）` : "估算：未达 3 级（120 分以下）——这是自评估算，非官方成绩"));
      }
    } else if (hasW) {
      sc.appendChild(kjEl("div", "kj-sub", h.writingSelf == null ? "写作待评" : `写作自评估算 ${h.writingSelf} / 100`));
    }
    if (h.autoSubmitted.length) sc.appendChild(kjEl("div", "kj-note", "⏰ 时间到自动交卷：" + h.autoSubmitted.join("、")));
    if (h.textFallback) sc.appendChild(kjEl("div", "kj-note", "本场有听力题用了「显示原文」替代，听力分数偏高，仅供参考。"));
    body.appendChild(sc);
    if (h.byType.length) {
      const tc = kjEl("div", "kj-card"); tc.appendChild(kjEl("div", "kj-h2", "题型正确率与耗时（耗时为两次作答之间的估算）"));
      h.byType.forEach(t => {
        const line = kjEl("div", "kj-sub", `${t.sec === "listening" ? "听" : "读"} · ${TYPE_ZH[t.type] || t.type}：${t.ok}/${t.n}　约 ${Math.round(t.sec_time / 60)} 分钟`);
        tc.appendChild(line);
        if (t.ok < t.n && TYPE_REVIEW[t.type]) tc.appendChild(kjBtn("　↳ 建议复习：" + TYPE_REVIEW[t.type][0], "kj-link", TYPE_REVIEW[t.type][1]));
      });
      body.appendChild(tc);
    }
    if (h.wrong.length && p) {
      const wc = kjEl("div", "kj-card"); wc.appendChild(kjEl("div", "kj-h2", `错题与错因（${h.wrong.length} 题）`));
      h.wrong.forEach(w => {
        const q = p[w.sec].find(x => x.n === w.n); if (!q) return;
        const d = document.createElement("details");
        d.appendChild(Object.assign(document.createElement("summary"), { textContent: `${w.sec === "listening" ? "听力" : "阅读"} ${q.n}（${TYPE_ZH[q.type] || q.type}）：你选 ${w.picked == null ? "未答" : "①②③④"[w.picked]}，正确 ${"①②③④"[q.ans]}` }));
        const e = kjEl("div", "kj-sub"); setRichText(e, `${q.stem}\n正确：${q.opts[q.ans]}\n` + explainText(p, w.sec, q)); d.appendChild(e);
        wc.appendChild(d);
      });
      wc.appendChild(kjEl("div", "kj-note", "这些题已经加进错题本（TOPIK 备考中心），会按间隔复习出现。"));
      body.appendChild(wc);
    }
    if (hasW && p) {
      const wc = kjEl("div", "kj-card"); wc.appendChild(kjEl("div", "kj-h2", "写作：原稿、参考与自评"));
      (p.writing || []).forEach(w => wc.appendChild(writingCard(p, w, { review: h })));
      body.appendChild(wc);
    }
  }

  /* ---------- 写作卡 ---------- */
  const RUBRIC = {
    51: [["内容（两空都符合上下文）", 6], ["语体与语法（与前后句一致）", 4]],
    52: [["内容（两空都符合逻辑）", 6], ["书面体语法正确", 4]],
    53: [["内容与任务完成（数据全部说明）", 7], ["结构（引入 → 数据 → 原因/展望）", 7], ["语言（书面 -다 体、对比/变化表达准确）", 16]],
    54: [["内容与任务（回答了所有问题）", 12], ["结构（序论 → 本论 → 结论，段落清楚）", 12], ["语言（词汇、语法多样准确，书面体）", 26]]
  };
  function charCount(s) { return String(s || "").replace(/\r?\n/g, "").length; }
  function gridEl(text) {
    const g = kjEl("div", "kj-wongo");
    const chars = [...String(text || "").replace(/\r?\n/g, "")];
    const cells = Math.max(200, Math.ceil(chars.length / 20) * 20);
    for (let i = 0; i < cells; i++) { const c = kjEl("span", "kj-wongo-c" + ((i + 1) % 100 === 0 ? " is-100" : ""), chars[i] || ""); g.appendChild(c); }
    return g;
  }
  function writingCard(p, w, ctx) {
    const card = kjEl("div", "kj-card kj-wcard");
    card.appendChild(kjEl("div", "kj-h2", `${w.n}. （${KJ_TOPIK_CONFIG.PBT.writingPoints[w.n]} 分）${w.title || ""}`));
    const prm = kjEl("div", "kj-ko kj-passage"); setRichText(prm, w.prompt); card.appendChild(prm);
    if (w.chart) card.appendChild(chartEl(w.chart));
    const ex = ctx.exam; const rv = ctx.review;
    const store = ex ? ex.writing : (rv ? rv.writing : (S().writingDrafts || {})[p.id] || {});
    const saveDraft = (k, v) => {
      if (ex) { ex.writing[k] = v; ctx.save(); return; }
      if (rv) return;
      const s = S(); s.writingDrafts = s.writingDrafts || {}; s.writingDrafts[p.id] = s.writingDrafts[p.id] || {}; s.writingDrafts[p.id][k] = v; W(s);
    };
    if (w.n <= 52) {
      ["㉠", "㉡"].forEach((m, i) => {
        const k = `${w.n}-${i}`;
        const row = kjEl("div", "kj-row"); row.appendChild(kjEl("span", "kj-code", m));
        const inp = document.createElement("input"); inp.className = "kj-input"; inp.lang = "ko"; inp.value = store[k] || ""; inp.disabled = !!rv;
        inp.addEventListener("input", () => saveDraft(k, inp.value)); row.appendChild(inp); card.appendChild(row);
      });
    } else {
      const k = `${w.n}`;
      const [lo, hi] = w.n === 53 ? [200, 300] : [600, 700];
      const ta = document.createElement("textarea"); ta.className = "kj-textarea"; ta.rows = w.n === 53 ? 6 : 12; ta.lang = "ko"; ta.value = store[k] || ""; ta.disabled = !!rv;
      const cnt = kjEl("div", "kj-sub"); const grid = kjEl("div", "");
      const upd = () => { const c = charCount(ta.value); cnt.textContent = `字数（含空格，不含换行）：${c}　要求 ${lo}–${hi}` + (c < lo ? "　· 不够" : c > hi ? "　· 超出" : "　· ✓"); grid.innerHTML = ""; grid.appendChild(gridEl(ta.value)); };
      ta.addEventListener("input", () => { saveDraft(k, ta.value); upd(); });
      card.appendChild(kjEl("div", "kj-sub", "原稿纸规则：每格一个字；空格、标点各占一格；段首空一格；数字和英文两个一格（本站预览按一格一字显示）。必须用书面体 -다。"));
      card.appendChild(ta); card.appendChild(cnt);
      const det = document.createElement("details"); det.appendChild(Object.assign(document.createElement("summary"), { textContent: "原稿纸预览（每行 20 格）" })); det.appendChild(grid); card.appendChild(det);
      upd();
    }
    if (ex) return card;  /* 考试中不显示任何提示和参考 */
    /* 学习 / 复盘：审题、示范、逐处修改原因、自评 */
    if (w.steps) { const d = document.createElement("details"); d.appendChild(Object.assign(document.createElement("summary"), { textContent: "🧭 审题步骤" })); const t = kjEl("div", "kj-sub"); setRichText(t, w.steps); d.appendChild(t); card.appendChild(d); }
    (w.models || []).forEach(([label, text, why]) => {
      const d = document.createElement("details"); d.appendChild(Object.assign(document.createElement("summary"), { textContent: label }));
      const t = kjEl("div", "kj-ko kj-pre", text); d.appendChild(t);
      const bl = kjBreakdownList(text); if (bl) d.appendChild(bl);
      if (why) { const y = kjEl("div", "kj-note"); setRichText(y, why); d.appendChild(y); }
      if (w.n >= 53) d.appendChild(kjEl("div", "kj-sub", `字数：${charCount(text)}`));
      card.appendChild(d);
    });
    if (rv || ctx.study) {
      const rub = RUBRIC[w.n];
      const box = kjEl("div", "kj-cf-sec"); box.appendChild(kjEl("div", "kj-cf-h", "自评（估算，非官方评分）"));
      const vals = (rv && rv.writingSelfDetail && rv.writingSelfDetail[w.n]) || [];
      rub.forEach(([lab, max], i) => {
        const row = kjEl("div", "kj-row"); row.appendChild(kjEl("span", "kj-sub", `${lab}（0–${max}）`));
        const inp = document.createElement("input"); inp.type = "number"; inp.min = 0; inp.max = max; inp.className = "kj-input kj-num"; inp.value = vals[i] != null ? vals[i] : "";
        inp.addEventListener("change", () => {
          let v = Math.max(0, Math.min(max, Math.round(Number(inp.value) || 0))); inp.value = v;
          if (!rv) { const tot = [...box.querySelectorAll("input")].reduce((x, el) => x + (Number(el.value) || 0), 0); sum.textContent = `本题估算：${tot} / ${KJ_TOPIK_CONFIG.PBT.writingPoints[w.n]}（自评，非官方）`; return; }
          const s = S(); const h = s.history.find(x => x.id === rv.id);
          h.writingSelfDetail = h.writingSelfDetail || {}; h.writingSelfDetail[w.n] = h.writingSelfDetail[w.n] || []; h.writingSelfDetail[w.n][i] = v;
          const nums = Object.keys(RUBRIC).map(n => (h.writingSelfDetail[n] || []));
          const complete = Object.keys(RUBRIC).every(n => (h.writingSelfDetail[n] || []).filter(x => x != null).length === RUBRIC[n].length);
          h.writingSelf = complete ? nums.flat().reduce((x, y) => x + (y || 0), 0) : null;
          W(s);
          if (complete) showToast(`四题自评完成：写作估算 ${h.writingSelf} / 100`);
        });
        row.appendChild(inp); box.appendChild(row);
      });
      const sum = kjEl("div", "kj-sub", ctx.study ? "填完各维度后显示本题估算分。" : ""); box.appendChild(sum);
      if (rv) box.appendChild(kjEl("div", "kj-sub", "四道写作题的每个维度都填完后，才会计算写作估算分（之前一直显示「写作待评」）。"));
      card.appendChild(box);
    }
    return card;
  }
  function chartEl(ch) {
    const box = kjEl("div", "kj-chart");
    box.appendChild(kjEl("div", "kj-sub", ch.title));
    const max = Math.max(...ch.rows.map(r => Math.max(...r.vals)));
    ch.rows.forEach(r => {
      const row = kjEl("div", "kj-chart-row"); row.appendChild(kjEl("span", "kj-chart-lab", r.label));
      r.vals.forEach((v, i) => { const bar = kjEl("span", "kj-chart-bar kj-s" + i, `${v}${ch.unit || ""}`); bar.style.width = Math.max(8, v / max * (72 / r.vals.length)) + "%"; row.appendChild(bar); });
      box.appendChild(row);
    });
    if (ch.legend) box.appendChild(kjEl("div", "kj-sub", ch.legend.map((l, i) => `■${i + 1} ${l}`).join("　")));
    if (ch.note) box.appendChild(kjEl("div", "kj-sub", ch.note));
    return box;
  }

  /* ---------- 写作专项入口 ---------- */
  /* ---------- 题型专项训练（MD §7.4）：两套卷 + 补充题，按题型分组 ---------- */
  function drillPool() {
    const srcs = KJ_TOPIK_PAPERS.concat(window.KJ_TOPIK_DRILL ? [window.KJ_TOPIK_DRILL] : []);
    const pool = {};
    srcs.forEach(p => ["listening", "reading"].forEach(sec => (p[sec] || []).forEach(q => {
      const k = sec + ":" + q.type; (pool[k] = pool[k] || []).push({ p, sec, q });
    })));
    return pool;
  }
  function openDrill(params) {
    const pool = drillPool();
    const type = params && params.type;
    if (!type || !pool[type]) {
      const body = kjScreen("kj-topik", "유형별 연습", "题型专项训练", "TOPIK 备考中心", () => kjOpen("kj-topik", { tab: "home" }));
      kjSavePos("kj-topik", { tab: "drill" });
      const intro = kjEl("div", "zone-intro");
      setRichText(intro, "把卷 A、卷 B 和补充题按**题型**重新分组。一次只练一种题型，最容易找到自己的弱点。\n不计时、不计分；每题答完立即显示解析和关键句，答错会进入错题本。\n**题库总数**是本站现有的题目数量；**已练**是你在本机答过的数量——两者分开显示。");
      body.appendChild(intro);
      [["listening", "听力 듣기"], ["reading", "阅读 읽기"]].forEach(([sec, label]) => {
        body.appendChild(kjEl("div", "kj-h2", label));
        Object.keys(pool).filter(k => k.startsWith(sec + ":")).sort((a, b) => pool[b].length - pool[a].length).forEach(k => {
          const items = pool[k];
          const done = items.filter(it => kjTopikAnswered(`zone-topik::${it.p.id}::${it.p.id}-${it.sec}-${it.q.n}`)).length;
          body.appendChild(kjBtn(`${TYPE_ZH[k.split(":")[1]] || k}　题库 ${items.length} 题 · 已练 ${done}`, "kj-lesson-row", () => kjOpen("kj-topik", { tab: "drill", type: k })));
        });
      });
      return;
    }
    const [sec, t] = type.split(":");
    const body = kjScreen("kj-topik", TYPE_ZH[t] || t, `题型专项 · ${sec === "listening" ? "听力" : "阅读"} · ${pool[type].length} 题`, "题型专项训练", () => kjOpen("kj-topik", { tab: "drill" }));
    kjSavePos("kj-topik", { tab: "drill", type });
    pool[type].forEach(({ p, q }) => {
      const card = kjEl("div", "kj-card");
      card.appendChild(kjEl("div", "kj-sub", p.title));
      if (sec === "listening") {
        const lines = q.aud ? p.audios[q.aud] : q.audio;
        const a = kjEl("div", "kj-sub", "🔊 合成语音"); a.appendChild(makeSpeakButton(lines.map(l => l[1]).join(" "))); card.appendChild(a);
        const det = document.createElement("details"); det.appendChild(Object.assign(document.createElement("summary"), { textContent: "看原文" }));
        lines.forEach(([sp, ko, zh]) => { const d = kjEl("div", "kj-dlg-line"); d.appendChild(kjEl("span", "kj-code", sp)); d.appendChild(kjEl("span", "kj-ko", ko)); if (zh) d.appendChild(kjEl("div", "kj-sub", zh)); const bb = kjBreakdownButton(ko); if (bb) d.appendChild(bb); det.appendChild(d); });
        card.appendChild(det);
      } else {
        const txt = q.psg ? p.passages[q.psg] : q.text;
        if (txt) { const el = kjEl("div", "kj-ko kj-passage"); setRichText(el, txt); card.appendChild(el); }
        const zh = q.psgZh || (q.psg && p.passagesZh && p.passagesZh[q.psg]);
        if (zh) { const det = document.createElement("details"); det.appendChild(Object.assign(document.createElement("summary"), { textContent: "看翻译" })); det.appendChild(kjEl("div", "kj-sub", zh)); card.appendChild(det); }
        const bl = txt && kjBreakdownList(txt); if (bl) card.appendChild(bl);
      }
      card.appendChild(studyQuestion(p, sec, q));
      body.appendChild(card);
    });
  }
  /* 只记"练过哪些题"（题目 key 列表），与错题本分开；新增的独立存储键，不动旧数据 */
  const PRACTICED_KEY = "kj-topik-practiced-v1";
  function kjTopikAnswered(key) { try { return !!(JSON.parse(localStorage.getItem(PRACTICED_KEY) || "{}"))[key]; } catch (e) { return false; } }
  function kjTopikMarkPracticed(key) { try { const m = JSON.parse(localStorage.getItem(PRACTICED_KEY) || "{}"); m[key] = Date.now(); localStorage.setItem(PRACTICED_KEY, JSON.stringify(m)); } catch (e) {} }

  function openWriting() {
    const body = kjScreen("kj-topik", "쓰기 연습", "写作专项：51 / 52 / 53 / 54", "TOPIK 备考中心", () => kjOpen("kj-topik", { tab: "home", resume: false }));
    kjSavePos("kj-topik", { tab: "writing" });
    const intro = kjEl("div", "zone-intro");
    setRichText(intro, "**51、52（各 10 分）**：根据前后句补写。51 多是通知、邮件等实用文，语体**跟着原文**（原文用 -습니다 就用 -습니다）；52 是说明文，用 -다 体。\n**53（30 分，200–300 字）**：把图表资料整理成一段说明文：引入 → 数据 / 变化 → 原因或展望。\n**54（50 分，600–700 字）**：议论文：审题 → 序论 → 分论点 + 例证 → 结论。\n\n草稿自动保存在本机。每题都有审题步骤、基础版 → 改进版 → 高水平示范，以及逐处修改原因。");
    body.appendChild(intro);
    const bank = (window.KJ_TOPIK_WRITING_BANK || []).concat(...KJ_TOPIK_PAPERS.map(p => (p.writing || []).map(w => Object.assign({ _paper: p }, w))));
    [51, 52, 53, 54].forEach(n => {
      const items = bank.filter(w => w.n === n);
      body.appendChild(kjEl("div", "kj-h2", `${n} 번 · ${items.length} 题`));
      items.forEach(w => body.appendChild(writingCard(w._paper || { id: "bank" }, w, { study: true })));
    });
  }
})();
