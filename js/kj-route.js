/* =====================================================================
   kj-route.js — 统一路线引擎（课程重排 §1、§2、§5）
   1. 路线：下一课、阶段、首页显示、课尾预告、今日计划都从 KJ_ROUTE_STAGES 算
   2. 前置：每道题用到的语法形式 → 首次教学位置；没教过的先不考
        later  要自己写出 / 选出没教过的形式 → 收起，学到那一课时自动回来
        recog  题里出现没教过的形式，但只要求看懂 → 标「先认识」，答错不进错题本
   3. 题目 ID、答题记录、错题、隔日题一律不改，只改「什么时候出现」
   ===================================================================== */
(function () {
  "use strict";
  const STAGES = window.KJ_ROUTE_STAGES;
  const ORDER = STAGES.flatMap(s => s.ids), POS = {}, STAGE = {};
  STAGES.forEach(s => s.ids.forEach(id => { STAGE[id] = s; })); ORDER.forEach((id, i) => { POS[id] = i; });
  const pos = id => id in POS ? POS[id] : 1e9;
  const KEY = "kj_route_v1";
  /* maxPos 只是「旧路线学到哪」，用来决定从哪里接着学；它不代表中间的课都学过。
     known = 本人确认或短测通过的课，proof 记下依据 */
  const readR = () => Object.assign({ known: [], proof: {}, maxPos: -1, at: "" }, readJSON(KEY, {}));
  const LV = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];

  /* ---------- 语法形式 → 首次教学课 ----------
     t(s, n)：s = 去掉整块问候语后的原文，n = s 的 NFD（拆成字母，便于看收音） */
  const FIX = /안녕하세요|안녕하십니까|안녕하셨어요|안녕히 (가|계)(세요|십시오)|어서 오세요|처음 뵙겠습니다|(내일|다음에|나중에) (뵙겠습니다|봬요|봐요)|잘 부탁드립니다|잘 부탁드려요|(잘|많이) 먹(겠|었)습니다|실례합니다|죄송합니다|미안합니다|감사합니다|고맙습니다|반갑습니다|알겠습니다|알겠어요|여보세요|잠깐만요|괜찮습니다|만나서 (반갑습니다|반가워요|반가웠습니다)|오래 기다리셨습니다|괜찮아요|수고하셨습니다|수고하세요|고생하셨습니다|축하합니다|또 오세요|잘 지내세요|잘 지냈어요/g;
  const V = "[\u1161-\u1175]";
  const rx = (s, f) => { const r = new RegExp(s, f || ""); return (_, n) => r.test(n); };
  const N = s => s.normalize("NFD");
  const FE = [
    ["cop", "名词 + 이에요/예요", "a0-m2-l3", s => /(이에요|예요)[.?! ]?/.test(s) && !/거예요/.test(s)],
    ["formal", "-습니다 / -입니다", "a0-m2-l5", s => /(습|입|갑|옵|합|봅|삽|줍|만듭|압|됩|립|킵|깁|십|쉽|납|둡|냅|웁|집|릅|칩|핍|닙|롭|럽)니[다까]/.test(s)],
    ["neg", "안 / 못 / -지 않다", "a0-m2-l6", s => /(^|[ "「])(안|못) |지 (않|못)/.test(s)],
    ["past", "过去式 -았/었-", "a1-m1-l1", s => (s.match(/[가-힣]/g) || []).some(c => (c.charCodeAt(0) - 0xAC00) % 28 === 20 && !/[있겠]/.test(c))],
    ["fut", "将来 -(으)ㄹ 거예요", "a1-m3-l1", rx("\u11AF " + N("거") + "(" + N("예|야|에") + ")|\u11AF " + N("겁니|것입니"))],
    ["want", "-고 싶다", "a1-m3-l1", s => /고 싶/.test(s)],
    ["prog", "-고 있다", "a1-m1-l2", s => /고 (있|계)/.test(s)],
    ["go", "连接 -고", "a1-m1-l3", s => /[가-힣]고(?= (?!있|계|싶|나서))/.test(s.replace(/그리고|광고|최고|재고|참고|창고|보고 (드|메)|라고|다고|냐고|자고|[가-힣]+하고 (저|나|같이)|(친구|동료|커피|빵|물|엄마|아빠|언니|오빠|잔|개|하나|병|명)하고/g, ""))],
    ["aseo", "原因 -아서/어서", "a1-m1-l4", s => /(아|어|해|와|워|가|여|려|서|나|러|파|빠|커|라|봐|줘|져|펴|쳐|켜|려)서(?=[ ,.]|요|$)/.test(s.replace(/에서|그래서|어디서|따라서|혼자서|순서|부서|보고서|계약서|명세서|신청서|서서|비서|독서|답변서|증명서|견적서|제안서|이력서/g, ""))],
    ["jiman", "转折 -지만", "a1-m1-l5", s => /지만/.test(s.replace(/하지만|죄송하지만|미안하지만|실례지만/g, ""))],
    ["ikka", "助词 부터 / 까지", "a1-m1-l7", s => /부터|까지/.test(s)],
    ["can", "-(으)ㄹ 수 있다", "a1-m3-l3", rx("\u11AF " + N("수 ") + "(" + N("있") + "|" + N("없") + "|" + N("도") + ")")],
    ["promise", "承诺 -(으)ㄹ게요 / -겠습니다", "a1-m3-l3", (s, n) => new RegExp("\u11AF" + N("게") + "(" + N("요") + "|[.!?]|$)").test(n) || /[가-힣]겠(습니다|어요)/.test(s.replace(/시겠|모르겠|좋겠/g, ""))],
    ["shall", "提议 -(으)ㄹ까요? / -(으)ㅂ시다", "a1-m3-l3", (s, n) => new RegExp("\u11AF" + N("까") + "(" + N("요") + "|\\?)").test(n) || new RegExp("\u11B8" + N("시다")).test(n)],
    ["want2", "意向 -(으)ㄹ래요?", "a2-m1-l5", rx("\u11AF" + N("래"))],
    ["must", "-아/어야 하다", "a2-m1-l3", s => /야 (하|해|했|합|할|한|돼|되|됩|됐|된)/.test(s)],
    ["may", "-아/어도 되다", "a2-m1-l3", s => /도 (돼|되|됩|괜찮|될)/.test(s)],
    ["fav", "请求 -아/어 주세요", "a2-m1-l6", (s, n) => new RegExp("[\u1161\u1165\u1162\u1167\u116A\u116F] ?" + N("주") + "(" + N("세요") + "|" + N("시") + "|\u11AF|\u11B8)").test(N(s.replace(/(하나|이거|그거|저거|거|하나만|개|찌개|메뉴|종이컵|언니|여기|다시|안내|자료) 주/g, "주").replace(/어디 주|안 주/g, ""))) || /[아어해와워여려] ?(줘|주시|드려|드릴|드리)/.test(s)],
    ["si", "尊敬 -(으)시-", "hon-h04", s => /셨|으시|(하|가|오|보|계|바쁘|드|주무|아|모르|되|나오|들어가|읽으)(시는|시면|시나|시죠|신 |실 |십니|시지|시고)/.test(s)],
    ["seyo", "-(으)세요", "hon-h04", s => /(으|하|가|오|보|바쁘|앉으|읽으|쓰|기다리|드|주무|아|사|되|이|만드|쉬|타|내리|계|나|건너|지나|도|말씀하|편찮으)세요/.test(s.replace(/어떻게 되세요/g, ""))],
    ["dsi", "特殊敬语动词（드시다、계시다……）", "hon-h07", s => /드시|드세|드셨|드실|주무|계시|계세|계셨|계십|편찮|돌아가셨/.test(s)],
    ["hnoun", "尊敬名词（성함、연세……）", "hon-h08", s => /성함|연세|댁|생신|어떻게 되세요/.test(s)],
    ["humble", "谦让动词（드리다、여쭙다、뵙다）", "hon-h09", s => /드렸|드릴|드립|드려|드리|여쭤|여쭈|여쭙|뵙|봬요|뵈/.test(s.replace(/부탁드/g, ""))],
    ["kkeseo", "께서 / 께", "hon-h10", s => /께서|님께|분께/.test(s)],
    ["banmal", "半语句尾", "hon-h15", s => /(^|[.?!] ?|\/ ?)[^.?!/]*(했|었|았|갔|왔|셨|있|없|겠)어[.?!]?( \/|$)|(고마워|미안해|몰라|알았어|보자|가자|먹자|뭐 해|어디야|할게|갈게|줘|바쁘셔|이야)[.?!~]?( \/|$)/.test(s)],
    ["seem", "推测 -(으)ㄴ/는/ㄹ 것 같다", "a2-m2-l2", s => /(것|거) 같/.test(s)],
    ["than", "比较 보다 / 만큼", "a2-m2-l3", s => /[가-힣]보다 (더|덜|[가-힣]+)|만큼/.test(s)],
    ["ryeo", "目的 -(으)려고 / -(으)러", "a2-m2-l4", s => /려고|려면|(으|하|보|사|타|마시|만나|드시|놀|만들|받으|먹으)러 (가|오|왔|갔|갈|다|나|출|들)/.test(s)],
    ["exp", "经历 -아/어 본 적 / 봤다", "a2-m3-l1", s => /적(이|도)? ?(있|없)|[아어해가워와] (봤|본|보세|볼까|보고)/.test(s)],
    ["because", "-기 때문에", "a2-m3-l3", s => /때문/.test(s)],
    ["become", "变化 -아/어지다", "a2-m3-l4", s => /(해|아|어|워|커|빠|라|려|나|러)(졌|져|지고|질|지는|집니|진 )/.test(s.replace(/떨어|빠져|없어진 파일|강아지|할아버지/g, ""))],
    ["gedoe", "情况变成 V-게 되다", "biz-bk01", s => /게 (되|돼|됐|됩|될|된)/.test(s.replace(/(어떻|이렇|그렇|저렇)게 (되|돼|됐|됩|될|된)/g, ""))],
    ["dkirr", "ㄷ 不规则（듣다 → 들어요）", "a2-m5-l1", s => /들어(요|서|야|봤|보)|들었|걸어(요|서|야)|걸었|물어(봤|보|요)|들으|걸으/.test(s.replace(/들어(가|오|갔|왔|갈|올)|(힘|만|줄어|늘어|잠)들었|(힘|만|줄어|늘어|잠)들어/g, "")), "form"],
    ["reuirr", "르 不规则（모르다 → 몰라요）", "a2-m5-l2", s => /몰라|몰랐|빨라|빨랐|불러|불렀|골라|골랐|달라|달랐|눌러|눌렀|흘러/.test(s), "form"],
    ["mod", "动词 / 形容词修饰名词", "a2-m2-l2", s => /[가-힣](는|한|은|던|신) (사람|것(?! 같)|거(?!기|절| 같)|게(?!임)|곳|일(?![가-힣]*(해|하|합|했|어나|본|곱|요일|이 많))|음식|메일|자료|영화|책|날|회사|직원|내용|문제|동안|편(?!리|하|해|합)|때|부분|이유|분)(?![가-힣]*씨)/.test(s.replace(/(이|그|저|저는|나는|당신은|오늘은|은행은|다른|많은|같은) /g, " ").replace(/[가-힣]+(저는|나는|씨는|님은|님는|에는|우리는|회의는) /g, " "))],
    ["after", "-(으)ㄴ 후에", "a0-f-l10", rx("\u11AB (" + N("후") + "|" + N("다음") + "|" + N("뒤") + ")" + N("에"))],
    ["ifm", "条件 -(으)면", "b1-m1-l3", s => /(으|하|가|오|보|되|시|있으|없으|주|나|다니|기다리|마시|이|쓰|내|타|배우|사)면(?=[ ,]|$)/.test(s.replace(/그러면|라면|화면|방면|장면|표면|측면|반면|어떠면|이러면/g, ""))],
    ["evenif", "让步 -아/어도", "b1-m1-l5", s => /아무리|더라도/.test(s)],
    ["quote", "间接引语", "b1-m1-l7", s => /(다|냐|라|자)고 (하|했|합|해|말|들|물|전|요|생각|봅|부탁)|[ㄴ는]대요|(온|간|한|됐|왔|었|았|좋|신|없|있)대요?/.test(s)],
    ["nikka", "理由 -(으)니까", "b1-m2-l1", s => /니까(?!\?)/.test(s.replace(/(습|입|합|십|갑|옵|됩|립|봅)니까/g, ""))],
    ["neunde", "背景 / 转折 -는데", "b1-m2-l2", s => /[가-힣](는|은|한|인|픈|쁜|싼|운|큰|던)데(?=요|[ ,.]|$)/.test(s.replace(/그런데|죄송한데|미안한데|가운데|[가-힣]+인데요/g, ""))],
    ["geona", "选择 -거나 / -든지", "b1-m2-l3", s => /거나|든지/.test(s)],
    ["giro", "决定 -기로 하다", "b1-m2-l4", s => /기로 (하|했|해|합|결|약)/.test(s)],
    ["wihae", "目的 -기 위해", "b1-m2-l5", s => /위해|위한/.test(s)],
    ["surok", "-(으)ㄹ수록", "b1-m2-l6", s => /수록/.test(s)],
    ["neyo", "感叹 -네요", "b1-m3-l1", s => /네요/.test(s.replace(/반갑네요/g, ""))],
    ["deora", "回想 -더라고요", "b1-m3-l2", s => /더라고|더라\b/.test(s)],
    ["nabo", "推测 -나 보다", "b1-m3-l3", s => /(나|가) (보다|봐요|봅니다)/.test(s) && /[었았하있가오먹]나 (봐|보)|[ㄴ은인한픈쁜]가 (봐|보)/.test(s)],
    ["janha", "-잖아요", "b1-m3-l4", s => /잖아/.test(s)],
    ["tende", "-(으)ㄹ 텐데", "b1-m3-l5", s => /텐데/.test(s)]
  ].map(a => ({ id: a[0], label: a[1], lesson: a[2], t: a[3], form: a[4] === "form" }));
  const FMAP = {}; FE.forEach(f => { FMAP[f.id] = f; });
  const isKo = s => /[가-힣]/.test(s) && !/[一-鿿]/.test(s);
  const koOnly = s => String(s || "").replace(/[（(][^）)]*[一-鿿][^）)]*[）)]/g, "").split(/[一-鿿：:「」]+/).filter(x => /[가-힣]/.test(x)).join(" . ");
  const cache = new Map();
  function feats(text) {
    const raw = koOnly(text); if (!raw) return [];
    if (cache.has(raw)) return cache.get(raw);
    const s = raw.replace(FIX, " "), n = s.normalize("NFD");
    const r = FE.filter(f => { try { return f.t(s, n); } catch (e) { return false; } }).map(f => f.id);
    cache.set(raw, r); return r;
  }
  const untaught = (text, lessonId) => feats(text).filter(f => pos(FMAP[f].lesson) > pos(lessonId));

  /* ---------- 逐题判断 ---------- */
  const OUT = { typing: 1, correction: 1, production: 1, oral: 1 };
  const RULE = window.KJ_ROUTE_RULES || {};          /* 人工规则优先：题键 → { after:[课], recog, ok } */
  function exKey(l, ex, i) { return `${l.id}::practice::${ex.id || i}`; }
  const stC = new Map();
  function judge(lesson, ex, key) {
    if (stC.has(key)) return stC.get(key);
    const r = RULE[key]; let out;
    if (r) out = r.ok ? { mode: "ok", feats: [], after: [] } : { mode: r.recog ? "recog" : "later", feats: r.feats || [], after: r.after || [], why: r.why || "", manual: true };
    else {
      const need = new Set(), see = new Set(), id = lesson.id;
      if (pos(id) < pos("a0-f-l02")) { out = { mode: "ok", feats: [], after: [] }; out.home = null; stC.set(key, out); return out; }   /* 纯字母阶段 */
      const ans = Array.isArray(ex.answer) ? ex.answer : [ex.answer];
      if (OUT[ex.type]) { ans.slice(0, 1).forEach(a => untaught(a, id).forEach(f => need.add(f))); }
      else {
        ans.forEach(a => { if (isKo(String(a || ""))) untaught(a, id).forEach(f => need.add(f)); });
        /* 干扰项不算：正确答案学过就能选出来 */
        (ex.pairs || []).forEach(p => { if (isKo(String(p.left)) && isKo(String(p.right))) untaught(p.left + " " + p.right, id).forEach(f => need.add(f)); else untaught(p.left + " " + p.right, id).forEach(f => see.add(f)); });
        (ex.tokens || []).forEach(t => untaught(t, id).forEach(f => need.add(f)));
      }
      [ex.promptZh, ex.promptZh && ex.type !== "correction" ? "" : ex.prompt, ex.audioText].forEach(t => untaught(t, id).forEach(f => see.add(f)));
      if (ex.type === "correction") untaught(ex.prompt, id).forEach(f => (f === "banmal" ? see : need).add(f));   /* 把半语改礼貌：只要认得出 */
      /* 听辨原句（选项就是听到的句子）只考听音，不考语法 */
      if (ex.type === "listening-choice" && ex.audioText && ans.some(a => String(a).replace(/[.?! ]/g, "") === String(ex.audioText).replace(/[.?! ]/g, ""))) { need.forEach(f => see.add(f)); need.clear(); }
      const given = feats([ex.promptZh, ex.prompt].join(" . "));   /* 不规则形式：题目里已给出就不算要求会变 */
      [...need].forEach(f => { if (FMAP[f].form && (given.includes(f) || ex.type !== "typing" && ex.type !== "correction")) need.delete(f); });
      [...see].forEach(f => { if (FMAP[f].form) see.delete(f); });
      const all = [...new Set([...need, ...see])];
      out = need.size ? { mode: "later", feats: [...need], after: [...new Set([...need].map(f => FMAP[f].lesson))].sort((a, b) => pos(a) - pos(b)) }
        : all.length ? { mode: "recog", feats: all, after: [...new Set(all.map(f => FMAP[f].lesson))].sort((a, b) => pos(a) - pos(b)) } : { mode: "ok", feats: [], after: [] };
    }
    out.home = out.after.length ? out.after[out.after.length - 1] : null;
    stC.set(key, out); return out;
  }
  let homeIdx = null;
  function inherited(lessonId) {
    if (!homeIdx) {
      homeIdx = {};
      ORDER.forEach(id => { const l = LESSONS[id]; ((l && l.practice && l.practice.exercises) || []).forEach((ex, i) => { const k = exKey(l, ex, i), j = judge(l, ex, k); if (j.mode === "later" && j.home && pos(j.home) > pos(id)) (homeIdx[j.home] = homeIdx[j.home] || []).push({ lesson: l, ex, key: k }); }); });
    }
    return homeIdx[lessonId] || [];
  }

  /* ---------- 使用者状态 ---------- */
  function known(id) {
    const p = getProgress(), r = readR();
    return p.completedLessons.includes(id) || (p.skippedByTest || []).includes(id) || r.known.includes(id);
  }
  /* 可补学：旧位置之前、但没有任何学过证据的课 */
  const isGap = id => !known(id) && pos(id) <= readR().maxPos;
  const gaps = () => ORDER.slice(0, readR().maxPos + 1).filter(id => LESSONS[id] && !known(id));
  const missing = j => j.after.filter(id => !known(id));
  function markKnown(ids, by, score) { const r = readR(); ids.forEach(i => { if (!r.known.includes(i)) r.known.push(i); r.proof[i] = { by: by || "自己确认", at: kjToday(), score: score || "" }; }); writeJSON(KEY, r); }
  /* 旧账号升级（可重复执行）：只记住学到的位置，方便接着学；不写任何完成记录，也不把中间的课算成学过。
     每一级分别看：这一级的主线从头数，完成六成以上算「学到这里」；跳级的人不会被送回 A0 */
  const VER = 2;
  function migrate() {
    const raw = readJSON(KEY, null); if (raw && raw.v >= VER) return;
    const done = new Set(getProgress().completedLessons || []), r = readR(); let best = -1, all = 0, low = true;
    const main = ORDER.filter(id => LESSONS[id] && !LESSONS[id].optional && !inserted(id));
    main.forEach((id, i) => { if (done.has(id)) { all++; if (all / (i + 1) >= 0.6) best = Math.max(best, pos(id)); } });
    LV.forEach(lv => { const l = main.filter(id => STAGE[id].lv === lv); let n = 0; l.forEach((id, i) => { if (done.has(id)) { n++; if (n / (i + 1) >= 0.6 && (low || n >= 3)) best = Math.max(best, pos(id)); } }); low = l.length > 0 && n / l.length >= 0.6; });
    r.maxPos = Math.max(raw && raw.at ? r.maxPos : -1, best); r.grandfathered = r.maxPos >= 0; r.at = r.at || kjToday(); r.v = VER; writeJSON(KEY, r);
  }
  const inserted = id => !/^[abc][012]-m/.test(id);
  function nextLesson(afterId) {
    const p = getProgress(), r = readR(), done = new Set([...(p.completedLessons || []), ...(p.skippedByTest || [])]);
    const todo = id => LESSONS[id] && id !== afterId && !done.has(id), open = id => todo(id) && pos(id) > r.maxPos;
    if (afterId != null) { const f = ORDER.slice(pos(afterId) + 1).find(open); if (f) return f; }
    return ORDER.find(open) || ORDER.find(id => todo(id) && !r.known.includes(id)) || null;   /* 后面都学完了，才回头推荐可补学的 */
  }
  const curPos = () => { const n = nextLesson(); return n ? pos(n) : ORDER.length; };
  const curLevel = () => { const n = nextLesson(); return n ? STAGE[n].lv : "C2"; };

  /* ---------- 练习区 ---------- */
  const labels = j => j.feats.map(f => FMAP[f] ? FMAP[f].label : f).join("、");
  const goLesson = (id, from) => showLessonScreen(id, from ? { returnTo: from } : undefined);
  let retLesson = null;
  function remedial(j, fromId) {
    const w = kjEl("div", "kj-remedy"); const m = missing(j); if (!m.length) return null;
    w.appendChild(kjEl("div", "", `这题用到还没学的内容${j.feats.length ? "：" + labels(j) : ""}。**先不计错。**`));
    const row = kjEl("div", "kj-row");
    m.slice(0, 3).forEach(id => { if (LESSONS[id]) row.appendChild(kjBtn("📖 补课：" + LESSONS[id].titleZh, "kj-chip", () => { retLesson = { id: fromId, sec: currentSectionIndex, y: window.scrollY }; goLesson(id); })); });
    row.appendChild(kjBtn("这些我已经会了", "kj-link", () => { markKnown(m); showToast("好，以后按「学过」处理。"); w.remove(); }));
    w.appendChild(row); return w;
  }
  function laterCard(lesson, ex, key, j) {
    const box = kjEl("div", "exercise-box kj-later");
    box.appendChild(kjEl("div", "kj-ex-tag", "⏳ 稍后练"));
    const m = missing(j).filter(id => LESSONS[id]);
    box.appendChild(kjEl("div", "kj-sub", `${ex.promptZh ? "" : "这题"}要用到${labels(j) ? "「" + labels(j) + "」" : "后面的内容"}。学完「${m.map(id => LESSONS[id].titleZh).join("」「")}」后，这题会自动出现。`));
    box.appendChild(kjBtn("提前看看（不计错）", "kj-link", () => box.replaceWith(buildExerciseFromData(ex, key))));
    return box;
  }
  const taggedEx = (ex, key, j) => {
    const el = buildExerciseFromData(ex, key);
    if (j.mode === "recog" && missing(j).length) { const t = kjEl("div", "kj-ex-tag kj-recog", "👀 先认识：" + (labels(j) || "整句记") + "，只要看懂，答错不计错"); el.insertBefore(t, el.firstChild); }
    return el;
  };
  window.renderPractice = function (lesson) {
    const wrap = document.getElementById("practice-exercises"); wrap.innerHTML = "";
    const exs = (lesson.practice && lesson.practice.exercises) || [], groups = {}, later = [], opt = []; let shown = 0, delayed = 0;
    exs.forEach((ex, idx) => {
      const key = exKey(lesson, ex, idx), j = judge(lesson, ex, key);
      if (j.mode === "later" && missing(j).length) { (ex.phase !== "delayed" && missing(j).every(isGap) ? opt : later).push([ex, key, j]); return; }
      if (ex.phase === "delayed") { delayed++; wrap.appendChild(kjDelayedCard(lesson, ex, key)); return; }
      if (ex.group && !groups[ex.group]) { groups[ex.group] = true; wrap.appendChild(kjEl("div", "kj-ex-group", ex.group)); }
      wrap.appendChild(taggedEx(ex, key, j)); shown++;
    });
    const back = inherited(lesson.id);
    if (back.length) {
      const det = document.createElement("details"); det.className = "kj-later-box"; det.open = back.length <= 6;
      const s = document.createElement("summary"); s.textContent = `🔓 前面留到这里的题（${back.length}）——学完本课讲解，现在可以做了`; det.appendChild(s);
      back.forEach(b => { const j = judge(b.lesson, b.ex, b.key); const other = missing(j).filter(id => id !== lesson.id); det.appendChild(kjEl("div", "kj-sub", "来自：" + b.lesson.titleZh)); det.appendChild(other.length ? laterCard(b.lesson, b.ex, b.key, j) : buildExerciseFromData(b.ex, b.key)); });
      wrap.appendChild(det);
    }
    if (opt.length) {   /* 旧位置跳过了前置课：给支架，当选做，不计错 */
      const det = document.createElement("details"); det.className = "kj-later-box kj-opt-box"; det.appendChild(Object.assign(document.createElement("summary"), { textContent: `🧩 选做（${opt.length} 题）：要用到你跳过的课，答错不计错` }));
      const g = [...new Set(opt.flatMap(x => missing(x[2])))]; const row = kjEl("div", "kj-row"); g.forEach(id => row.appendChild(kjBtn("补学 / 短测：" + LESSONS[id].titleZh, "kj-chip", () => kjOpen("kj-gaps", { id, from: lesson.id })))); det.appendChild(kjEl("div", "kj-sub", "先补这几课会轻松很多：")); det.appendChild(row);
      opt.forEach(([ex, key, j]) => { const el = buildExerciseFromData(ex, key); el.insertBefore(kjEl("div", "kj-ex-tag kj-recog", "🧩 选做：用到" + (labels(j) ? "「" + labels(j) + "」" : "「" + missing(j).map(id => LESSONS[id].titleZh).join("、") + "」")), el.firstChild); det.appendChild(el); });
      wrap.appendChild(det);
    }
    if (later.length) {
      const det = document.createElement("details"); det.className = "kj-later-box"; const s = document.createElement("summary"); s.textContent = `⏳ 稍后练（${later.length} 题）：要用到后面的语法，现在不用做`; det.appendChild(s);
      later.forEach(([ex, key, j]) => det.appendChild(laterCard(lesson, ex, key, j))); wrap.appendChild(det);
    }
    if (exs.length) wrap.insertBefore(kjEl("div", "kj-sub", `现在练 ${shown} 题${delayed ? `，隔日新场景 ${delayed} 题` : ""}${opt.length ? `，选做 ${opt.length} 题` : ""}${later.length ? `，稍后练 ${later.length} 题` : ""}。做错的题会进错题本；标「先认识」的不会。`), wrap.firstChild);
  };

  /* 语法深讲「自己试试」：同样先看有没有教过 */
  const _build = buildExerciseFromData;
  window.buildExerciseFromData = function (ex, key) {
    const el = _build(ex, key), id = (/^grammar::([^:]+)::/.exec(String(key)) || [])[1]; if (!id || !LESSONS[id]) return el;
    const f = [...new Set([].concat(ex.answer || "").slice(0, 1).flatMap(a => untaught(String(a), id)))].filter(x => !FMAP[x].form && !known(FMAP[x].lesson)); if (!f.length) return el;
    el.insertBefore(kjEl("div", "kj-ex-tag kj-recog", "👀 答案会用到「" + f.map(x => FMAP[x].label).join("、") + "」，以后才教。现在选做，看懂范例就好，不计错"), el.firstChild); return el;
  };

  /* 答错时：前置没学 → 不进错题本，给补课入口 */
  const locate = key => { const p = String(key).split("::"); if (p[0] === "kj-starter") { const ex = kjFindExercise(key); return ex && ex.need && LESSONS[ex.need] ? { l: LESSONS[ex.need], ex, j: { mode: "recog", feats: [], after: [ex.need] } } : null; } if (p[1] !== "practice" || !LESSONS[p[0]]) return null; const ex = kjFindExercise(key); return ex ? { l: LESSONS[p[0]], ex, j: judge(LESSONS[p[0]], ex, key) } : null; };
  const _rec = recordAnswerResult;
  window.recordAnswerResult = function (lessonId, key, type, ok, detail) {
    if (/::skip::/.test(String(key))) return;   /* 短测 / 测验跳过：不会是正常的，不进错题本 */
    const x = ok ? null : locate(key);
    if (x && x.j.after.length && missing(x.j).length) {
      if (window.kjLastExBox && window.kjLastExBox.isConnected) { const r = remedial(x.j, x.l.id); if (r && !window.kjLastExBox.querySelector(".kj-remedy")) window.kjLastExBox.appendChild(r); }
      return;
    }
    return _rec(lessonId, key, type, ok, detail);
  };
  document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest(".exercise-box"); if (b) window.kjLastExBox = b; }, true);
  document.addEventListener("keydown", e => { const b = e.target.closest && e.target.closest(".exercise-box"); if (b) window.kjLastExBox = b; }, true);
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".exercise-box"); if (b) window.kjLastExBox = b; }, true);
  const held = key => { const x = locate(key); return !!(x && x.j.mode === "later" && missing(x.j).some(id => !isGap(id))); };
  const _due = kjWrongDue; window.kjWrongDue = () => _due().filter(w => !held(w.key));
  const _dd = kjDelayedDue; window.kjDelayedDue = () => _dd().filter(d => !held(d.key));

  /* ---------- 下一课 ---------- */
  window.kjNextLessonId = () => nextLesson() || ORDER[0];
  const catalogNext = id => { const flat = []; LEVELS.forEach(l => l.modules.forEach(m => m.lessonIds.forEach(x => flat.push(x)))); let i = flat.indexOf(id); if (i >= 0) return flat[i + 1]; for (const c of window.KJ_COURSES || []) { i = c.lessonIds.indexOf(id); if (i >= 0) return c.lessonIds[i + 1]; } return null; };
  const _wrap = renderWrapReview;
  window.renderWrapReview = function (lesson) {
    _wrap(lesson);
    const el = document.getElementById("wrap-next"), box = el.querySelector(".grammar-tip-box"); if (!box) return;
    const n = nextLesson(lesson.id); box.innerHTML = "";
    if (retLesson && retLesson.id !== lesson.id && LESSONS[retLesson.id]) { const b = retLesson; box.appendChild(kjBtn("↩ 回到刚才那题所在的课：" + LESSONS[b.id].titleZh, "kj-btn", () => { retLesson = null; showLessonScreen(b.id); if (b.sec) setTimeout(() => { showSection(b.sec); window.scrollTo(0, b.y || 0); }, 60); })); }
    if (!n) { box.appendChild(kjEl("div", "", "🎉 主线都学完了。接下来做延迟复测和选修，不用从第一课重来。")); const r = kjEl("div", "kj-row"); if (KJ_ROUTES["kj-grad"]) r.appendChild(kjBtn("🎓 毕业任务与复测", "kj-chip", () => kjOpen("kj-grad"))); if (KJ_ROUTES["kj-worksim"]) r.appendChild(kjBtn("🗣 职场连续对话", "kj-chip", () => kjOpen("kj-worksim"))); box.appendChild(r); return; }
    const same = catalogNext(lesson.id) === n && pos(n) === pos(lesson.id) + 1;
    if (same && lesson.wrapReview.nextTouchpoint && !/全部完成/.test(lesson.wrapReview.nextTouchpoint)) box.appendChild(kjEl("div", "", "➡️ " + lesson.wrapReview.nextTouchpoint));
    const st = STAGE[n], cur = STAGE[lesson.id];
    box.appendChild(kjEl("div", "", `➡️ 你的下一课：**${LESSONS[n].titleZh}**${st !== cur ? `（进入新阶段：${st.lv} · ${st.t}）` : ""}`));
    box.appendChild(kjBtn("打开下一课", "kj-chip", () => showLessonScreen(n)));
  };

  /* ---------- 首页 ---------- */
  let catalogView = false;
  window.kjRouteModules = function (level) {
    if (catalogView || !level) return level ? level.modules : [];
    const mf = level.modules.find(m => m.id === "MF");
    return STAGES.filter(s => s.lv === level.id).map((s, i) => Object.assign({ id: String(i + 1), name: s.t, nameZh: s.t, lessonIds: s.ids }, s.id === "s02" && mf ? { tag: "MF", skipTest: mf.skipTest } : {}));
  };
  const swap = fn => function () { const lv = LEVELS.find(l => l.id === currentLevelId); if (!lv || lv.isSkeleton) return fn.apply(this, arguments); const keep = lv.modules; lv.modules = kjRouteModules(lv); try { return fn.apply(this, arguments); } finally { lv.modules = keep; } };
  window.renderModuleMap = swap(renderModuleMap);
  const _path = swap(renderModulePath);
  window.renderModulePath = function () {
    _path();
    const c = document.getElementById("module-path-container"); const bar = kjEl("div", "kj-row kj-route-view");
    const ids = STAGES.filter(s => s.lv === currentLevelId).flatMap(s => s.ids), n = nextLesson();
    bar.appendChild(kjEl("span", "kj-sub", catalogView ? "现在按原模块显示，只供查阅。" : `学习路线：本级 ${ids.length} 节，已学 ${ids.filter(isLessonComplete).length} 节。敬语和职场课已插进合适的位置。`));
    bar.appendChild(kjBtn(catalogView ? "回到学习路线" : "按原模块查看", "kj-link", () => { catalogView = !catalogView; showDashboard(); }));
    c.insertBefore(bar, c.firstChild);
    const gp = gaps(); if (gp.length && !catalogView) c.insertBefore(gapBox(gp), bar.nextSibling);
    if (n && !catalogView) { const b = kjBtn(`▶ 继续：${STAGE[n].lv} · ${LESSONS[n].titleZh}`, "kj-btn kj-continue", () => showLessonScreen(n)); c.insertBefore(b, bar); }
  };

  /* 主入口直接写出漏了哪些课：课号、课名，一点就去。不改位置，也不要求重学已通过的 */
  const shortName = id => { const t = LESSONS[id].titleZh, m = /^([A-Z]{1,2}\d{2}) (.+)/.exec(t); return m ? m[1] + " " + m[2] : t; };
  window.kjGapNames = () => gaps().map(id => ({ id, name: shortName(id) }));
  function gapBox(gp) {
    const d = document.createElement("details"); d.className = "kj-gap-box"; const sm = document.createElement("summary");
    const codes = gp.map(id => (/^([A-Z]{1,2}\d{2}) /.exec(LESSONS[id].titleZh) || [])[1]).filter(Boolean);
    sm.textContent = `🧩 前面有 ${gp.length} 节没学过${codes.length ? "：" + codes.slice(0, 8).join("、") + (codes.length > 8 ? " 等" : "") : ""}`; d.appendChild(sm);
    d.appendChild(kjEl("div", "kj-sub", "你的学习位置不变，学过的不用重来。会的做短测跳过，不会的点进去补。"));
    const box = kjEl("div", "kj-gap-list"); d.appendChild(box); const LIM = 8;
    const add = l => l.forEach(id => box.appendChild(kjBtn(shortName(id), "kj-chip", () => showLessonScreen(id)))); add(gp.slice(0, LIM));
    if (gp.length > LIM) { const m = kjBtn(`再列出其余 ${gp.length - LIM} 节`, "kj-link", () => { m.remove(); add(gp.slice(LIM)); }); d.appendChild(m); }
    d.appendChild(kjBtn("🧪 用短测跳过会的", "kj-link kj-gap-link", () => kjOpen("kj-gaps"))); return d;
  }

  /* ---------- 可补学清单与短测 ---------- */
  const quizOf = id => { const l = LESSONS[id], ex = (l.practice && l.practice.exercises) || []; if (l.skipTest) return l.skipTest.map(x => ex.find(e => e.id === x)).filter(Boolean);
    const ok = ex.filter((e, i) => e.id && e.phase !== "delayed" && judge(l, e, exKey(l, e, i)).mode === "ok"), ty = ok.filter(e => e.type === "typing"), mc = ok.filter(e => e.type === "multiple-choice" || e.type === "multi-select"), a = ty.slice(0, 2); return a.concat(mc.slice(0, 4 - a.length)); };
  kjRegisterRoute("kj-gaps", function (p) {
    p = p || {}; const one = p.id && LESSONS[p.id] ? p.id : null, back = p.from && LESSONS[p.from] ? p.from : null;
    const body = kjScreen("kj-gaps", "빠진 내용 확인", one ? "短测 · " + LESSONS[one].titleZh : "可补学的课", one ? "可补学的课" : "首页", () => one ? kjOpen("kj-gaps") : showDashboard()); kjSavePos("kj-gaps", p);
    if (!one) {
      const l = gaps(); body.appendChild(kjEl("div", "zone-intro", "这些课排在你旧进度的前面，但没有学过的记录。你可以继续往下学，**不用全部重来**：会的做短测跳过，不会的挑着补。\n短测只算**那一课**，不会连带别的课。"));
      if (!l.length) { body.appendChild(kjEl("div", "review-empty-box", "没有要补的课。")); return; }
      body.appendChild(kjBtn("🧪 从第一节开始短测", "kj-btn", () => kjOpen("kj-gaps", { id: l[0] })));
      l.forEach(id => { const r = kjEl("div", "kj-card"); r.appendChild(kjEl("div", "kj-h2", LESSONS[id].titleZh)); const w = kjEl("div", "kj-row"); if (quizOf(id).length >= 3) w.appendChild(kjBtn("🧪 短测", "kj-chip", () => kjOpen("kj-gaps", { id }))); w.appendChild(kjBtn("📖 去学", "kj-chip", () => showLessonScreen(id))); w.appendChild(kjBtn("这一课我会了", "kj-link", () => { markKnown([id], "自己确认"); kjOpen("kj-gaps"); })); r.appendChild(w); body.appendChild(r); });
      return;
    }
    const q = quizOf(one), res = {}; const nextGap = () => gaps().find(id => id !== one && pos(id) > pos(one)), row = kjEl("div", "kj-row"), out = kjEl("div", "kj-note");
    const foot = () => { row.innerHTML = ""; if (back) row.appendChild(kjBtn("↩ 回到刚才的课", "kj-btn", () => showLessonScreen(back))); row.appendChild(kjBtn("📖 去学这一课", "kj-chip", () => showLessonScreen(one, back ? { returnTo: back } : undefined))); const n = nextGap(); if (n) row.appendChild(kjBtn("下一节短测 →", "kj-chip", () => kjOpen("kj-gaps", { id: n }))); };
    body.appendChild(kjEl("div", "zone-intro", known(one) ? "这一课已经算学过了，再做一次当复习。" : q.length >= 3 ? `${q.length} 题，**第一次就全部答对**才算学过这一课。答错不计错，也不进错题本。` : "这一课没有适合短测的题，请直接去学。"));
    q.forEach(ex => { const el = buildExerciseFromData(Object.assign({}, ex), `${one}::skip::${ex.id}`); el.addEventListener("kj-answer", e => { if (ex.id in res) return; res[ex.id] = !!e.detail.ok; if (Object.keys(res).length < q.length) return; const c = Object.values(res).filter(Boolean).length; if (c === q.length) { if (!known(one)) markKnown([one], "短测", c + "/" + q.length); setRichText(out, "✅ 全对：这一课算学过了。别的课不受影响。"); } else setRichText(out, `答对 ${c}/${q.length}。建议去学这一课。`); if (!out.parentNode) body.insertBefore(out, row); foot(); }); body.appendChild(el); });
    body.appendChild(row); foot();
  });

  /* ---------- 今日计划：按程度派内容 ---------- */
  const doneIn = ids => ids.filter(known);
  window.kjPlanFor = function (kind) {
    const lv = curLevel(), i = LV.indexOf(lv);
    if (kind === "work") {
      if (i >= 3) return { label: "💼 职场：薪资质疑多轮模拟", open: () => KJ_ROUTES["kj-payroll-sim"] ? kjOpen("kj-payroll-sim") : kjOpen("kj-course", { courseId: "business" }) };
      return { label: ["💼 职场起步：问候、数字辨听、确认姓名", "💼 职场起步：短消息、确认时间", "💼 职场起步：确认资料、简短邮件"][i], open: () => kjOpen("kj-starter", { set: "work" + lv }) };
    }
    if (kind === "topik") return i >= 3 ? { label: "📝 每周 TOPIK 专练", open: () => kjOpen("kj-topik") } : { label: "📝 TOPIK I 微练（只考学过的）", open: () => kjOpen("kj-starter", { set: "topik" + lv }) };
    return null;
  };
  const _ba = kjBlockAction;
  window.kjBlockAction = kind => { const p = kjPlanFor(kind); if (p) return p.open; if (kind === "grammar") { const n = nextLesson(); return n ? () => showLessonScreen(n) : () => kjOpen("kj-grad"); } if (LV.indexOf(curLevel()) < 1 && (kind === "speak" || kind === "listen")) { const n = nextLesson(); return () => kjOpen("kj-starter", { set: "workA0" }); } return _ba(kind); };

  kjRegisterRoute("kj-starter", function (p) {
    const S = (window.KJ_STARTERS || {})[p.set]; if (!S) { showDashboard(); return; }
    const body = kjScreen("kj-starter", S.ko, S.zh, "今日计划", () => kjOpen("kj-today")); kjSavePos("kj-starter", p);
    body.appendChild(kjEl("div", "zone-intro", S.intro));
    const cp = curPos(); let n = 0, hid = 0;
    S.ex.forEach(ex => { const gap = ex.need && !known(ex.need); if (gap && pos(ex.need) >= cp) { hid++; return; } n++; const el = buildExerciseFromData(ex, `kj-starter::${p.set}::${ex.id}`); if (gap) el.insertBefore(kjEl("div", "kj-ex-tag kj-recog", "🧩 选做：用到「" + LESSONS[ex.need].titleZh + "」，你还没学过，答错不计错"), el.firstChild); body.appendChild(el); });
    if (!n) body.appendChild(kjEl("div", "review-empty-box", "这一组要用的内容你还没学到。先学今天的新课，学完再来。"));
    else if (hid) body.appendChild(kjEl("div", "kj-sub", `还有 ${hid} 题要用到后面的内容，学到以后会自动出现。`));
    if (S.sims && KJ_ROUTES["kj-worksim"] && LV.indexOf(curLevel()) >= 2) body.appendChild(kjBtn("🗣 职场连续对话", "kj-chip", () => kjOpen("kj-worksim")));
  });
  window.KJ_EXTRA_EXERCISE_SOURCES = window.KJ_EXTRA_EXERCISE_SOURCES || {};
  window.KJ_EXTRA_EXERCISE_SOURCES["kj-starter"] = () => Object.values(window.KJ_STARTERS || {}).flatMap(s => s.ex);
  const _fe = kjFindExercise;
  window.kjFindExercise = key => { const q = String(key).split("::"); if (q[0] === "kj-starter") { const s = (window.KJ_STARTERS || {})[q[1]]; return s ? s.ex.find(e => e.id === q[2]) || null : null; } if (q[1] === "step") { const st = ((window.KJ_STEPS || {})[q[0]] || []).flatMap(s => s.ex || []); return st.find(e => e.id === q[2]) || null; } return _fe(key); };

  /* ---------- 课内短步骤（有独立进度） ---------- */
  const SK = "kj_steps_v1";
  function stepsEl(lesson) {
    const ST = (window.KJ_STEPS || {})[lesson.id]; if (!ST) return null;
    const w = kjEl("div", "kj-steps"); const prog = () => readJSON(SK, {})[lesson.id] || {};
    w.appendChild(kjEl("div", "kj-h2", "一步一步学"));
    w.appendChild(kjEl("div", "kj-sub", "一次只学一个新动作，做对这一步的题再往下。会的步骤可以直接跳过。"));
    let first = true;
    ST.forEach((s, i) => {
      const det = document.createElement("details"); det.className = "kj-step"; const done = !!prog()[s.id]; if (!done && first) { det.open = true; first = false; }
      const sm = document.createElement("summary"); const head = () => { sm.textContent = `${prog()[s.id] ? "✓" : i + 1 + "."} ${s.t}`; }; head(); det.appendChild(sm);
      (s.teach || []).forEach(t => { if (typeof t === "string") det.appendChild(kjEl("p", "", t)); else det.appendChild(kjExampleEl(t)); });
      const res = {};
      (s.ex || []).forEach(ex => { const el = buildExerciseFromData(ex, `${lesson.id}::step::${ex.id}`); el.addEventListener("click", () => setTimeout(() => { if (el.querySelector(".is-correct-fb") || el.querySelector(".kj-open-h")) res[ex.id] = 1; if (!prog()[s.id] && Object.keys(res).length === s.ex.length) finish(true); }, 60)); det.appendChild(el); });
      const finish = auto => { const a = readJSON(SK, {}); a[lesson.id] = Object.assign({}, a[lesson.id], { [s.id]: { at: kjToday(), by: auto ? "题目做完" : "自己标记" } }); writeJSON(SK, a); head(); btn.remove(); if (auto) showToast("这一步完成 ✓"); const nx = det.nextElementSibling; if (nx && nx.classList.contains("kj-step")) nx.open = true; };
      const btn = kjBtn("这一步我会了 →", "kj-link", () => finish(false)); if (!done) det.appendChild(btn);
      w.appendChild(det);
    });
    return w;
  }

  /* 对话 / 跟读里没教过的形式：标「整句记」 */
  function noteFor(texts, id) { const f = [...new Set(texts.flatMap(t => untaught(t, id)))].filter(x => !known(FMAP[x].lesson)); return f.length ? "👀 " + f.slice(0, 4).map(x => FMAP[x].label).join("、") + (f.length > 4 ? "……" : "") + "：现在整句记，稍后学变化。" : ""; }
  const _show = showLessonScreen;
  window.showLessonScreen = function (id, opts) {
    _show(id, opts); const l = LESSONS[id]; if (!l) return;
    const sec = document.getElementById("section-learn"); document.querySelectorAll(".kj-steps,.kj-route-note").forEach(e => e.remove());
    if (sec) {
      const L = l.learn || {}, t = noteFor([...(L.dialogue || []).map(d => d.ko || d.text || ""), ...(L.keyPatterns || []).map(p => p.example || "")], id);
      const st = stepsEl(l); const anchor = sec.querySelector("#learn-intro") || sec.firstElementChild;
      if (st && anchor) anchor.parentNode.insertBefore(st, anchor.nextSibling);
      if (t && anchor) anchor.parentNode.insertBefore(kjEl("div", "kj-note kj-route-note", t), anchor.nextSibling);
    }
    const sp = document.getElementById("section-speaking"), t2 = noteFor(((l.speaking || {}).exchanges || []).flatMap(x => [(x.speakerLine || {}).ko, (x.userPrompt || {}).expectedKo]), id);
    if (sp && t2) sp.insertBefore(kjEl("div", "kj-note kj-route-note", t2 + "跟读只练声音，不要求自己变形。"), sp.children[1] || null);
  };

  /* 挑战和毕业任务的示范：用到以后才教的形式时讲明白，并给出现在就能用的说法 */
  const NOWSAY = { shall: "想提议时，用学过的「…… 어때요?」就行，例如「금요일은 어때요?」", promise: "用学过的说法就行，例如「네, 카드예요.」", juseyo: "「계산해 주세요」整句记" };
  function modelNote(text, id) {
    const f = [...new Set(untaught(text, id))].filter(x => !FMAP[x].form); if (!f.length) return "";
    const n = f.map(x => NOWSAY[x]).filter(Boolean); return "👀 参考答案里的「" + f.map(x => FMAP[x].label).join("、") + "」以后才教：看懂就好，你自己写时**不用也完全可以**。" + (n.length ? n.join("；") + "。" : "");
  }
  window.kjModelNote = (text, id) => LESSONS[id] ? modelNote(text, id) : "";
  window.kjChallengeNote = l => l && l.challenge ? modelNote(l.challenge.sampleAnswerKo, l.id) : "";
  window.kjGradNote = (text, lv) => { const id = ORDER.filter(x => STAGE[x].lv === lv).pop(); return id ? modelNote(text, id) : ""; };
  const _chal = renderChallenge;
  window.renderChallenge = function (lesson) {
    _chal(lesson); document.querySelectorAll(".kj-chal-note").forEach(e => e.remove()); const t = kjChallengeNote(lesson), el = document.getElementById("challenge-scenario");
    if (t && el && el.parentNode) el.parentNode.insertBefore(kjEl("div", "kj-note kj-chal-note", t), el.nextSibling);
  };

  /* 推荐：后面才学的课注明「以后学」 */
  const _rel = relatedLessonsForLesson;
  window.relatedLessonsForLesson = (lesson, lim) => _rel(lesson, 8).filter(r => pos(r.parsed.lessonId) <= pos(lesson.id) + 12 || known(r.parsed.lessonId)).slice(0, lim || 2);

  if (typeof BACKUP_STORAGE_KEYS !== "undefined") [KEY, SK].forEach(k => { if (!BACKUP_STORAGE_KEYS.includes(k)) BACKUP_STORAGE_KEYS.push(k); });
  try { migrate(); } catch (e) { console.warn("route migrate", e); }
  window.kjRoute = { ORDER, STAGES, pos, stage: id => STAGE[id], FE, FMAP, feats, untaught, judge, exKey, inherited, known, missing, next: nextLesson, level: curLevel, readR, migrate, KEY, held, gaps, isGap, markKnown, quizOf };
})();
