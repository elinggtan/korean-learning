/* =====================================================================
   content-phrasebook.js — MD §7.2
   ① 口语对照库：12 种意图 × ≥5 组，每组给 반말 / 해요体 / 합쇼体、中文语气、关系前提、
      容易失礼的情况；含义有变化时单独注明。可按意图、关系、关键词搜索。
   ② 变形查询：扩展原有「动词变化探索器」（不另建一个），
      加 ㅎ 不规则、词性（动词 / 形容词）、按用途分组的全部已教形式、反查原形、
      먹다 用途区分 + 드시다、듣다 vs 받다 对照。
      不成立的形式不生成（形容词不出命令 / 进行 / 意愿；알다 的否定直接用 모르다 等）。
   ===================================================================== */

/* ---------------------------------------------------------------------
   Part A · 变形引擎扩展
--------------------------------------------------------------------- */
(function () {
  /* ㅎ 不规则 + 规则对照 좋다（ㅎ 收音但规则） */
  VERB_TYPES.push({ id: "h", label: "ㅎ 불규칙" });
  VERB_TYPE_RULE.h = "ㅎ 不规则（形容词）：词干收音 ㅎ 遇到 -아/어 时，ㅎ 脱落、元音变成 ㅐ（그렇다→그래요，하얗다→하얘요）；遇到 -(으)면 / -(으)ㄴ 时 ㅎ 脱落且不加「으」（그러면，빨간）。接 -고 / -지만 / -습니다 时不变。**좋다 是规则词**：좋아요 · 좋으면 · 좋은。";
  VERBS.push(
    { dict: "그렇다", rr: "geu-reo-ta", zh: "那样", type: "h", present: "그래요", past: "그랬어요" },
    { dict: "어떻다", rr: "eo-tteo-ta", zh: "怎么样", type: "h", present: "어때요", past: "어땠어요" },
    { dict: "빨갛다", rr: "ppal-ga-ta", zh: "红", type: "h", present: "빨개요", past: "빨갰어요" },
    { dict: "하얗다", rr: "ha-ya-ta", zh: "白", type: "h", present: "하얘요", past: "하얬어요" },
    { dict: "좋다", rr: "jo-ta", zh: "好（ㅎ收音但规则）", type: "regular", present: "좋아요", past: "좋았어요" }
  );

  /* 原 vowelStem 不认识 ㅎ 类：그렇 → 그러（ㅎ 脱落）。conjIf / conjFuture 都经过它 */
  const _vs = vowelStem;
  window.vowelStem = function (v) { if (v.type === "h") { const s = v.dict.slice(0, -1); return s.slice(0, -1) + setJongseong(s[s.length - 1], 0); } return _vs(v); };

  /* 词性：只有标为 adj 的才会被当作形容词处理 */
  const ADJ = new Set(["바쁘다", "기쁘다", "슬프다", "아프다", "춥다", "덥다", "쉽다", "어렵다", "맵다", "가깝다", "외롭다", "다르다", "빠르다", "멀다", "그렇다", "어떻다", "빨갛다", "하얗다", "좋다"]);
  /* 可以以「人」为主语、所以可以加 -(으)시- 的形容词 */
  const ADJ_HUMAN = new Set(["바쁘다", "기쁘다", "슬프다", "아프다", "춥다", "덥다", "외롭다", "좋다", "그렇다", "어떻다"]);
  /* 主体尊敬用特殊动词 */
  const HON_SPECIAL = { "먹다": "드", "마시다": "드", "자다": "주무" };   /* 드시다 / 주무시다 的词干去掉「시」：드 + 세요 / 셨어요 / 십니다 */
  /* 不说「我会……/ 我要……」的动词（认知、状态变化） */
  const NO_WILL = new Set(["알다", "모르다", "낫다", "붓다"]);
  /* 否定特殊 */
  const NEG_SPECIAL = { "알다": "몰라요（알다 的否定直接用 모르다，不说 안 알아요）", "모르다": null };
  const HADA_NOUN = v => v.type === "hada" && v.dict.length > 3 ? v.dict.slice(0, -2) : null;

  const isAdj = v => ADJ.has(v.dict);
  const stemOf = v => v.dict.slice(0, -1);
  const A = v => v.present.replace(/요$/, "");             /* 먹어 / 가 / 해 / 추워 */
  const P = v => v.past.replace(/어요$/, "");              /* 먹었 / 갔 / 했 */
  const dropL = s => s.slice(0, -1) + setJongseong(s[s.length - 1], 0);  /* 만들 → 만드 */
  const addJ = (s, j) => s.slice(0, -1) + setJongseong(s[s.length - 1], j);
  function vStem(v) {                                        /* 元音语尾前的词干 */
    if (v.type === "h") return dropL(stemOf(v));             /* 그렇 → 그러 */
    return vowelStem(v);
  }
  /* -(으)X：X 以 ㄴ/ㄹ/ㅂ 收音形式接在开音节上（ㄴ=4，ㄹ=8，ㅂ=17）；以「으」开头的整音节语尾（면、니까、세요……） */
  function euJong(v, j) {
    const vs = vStem(v);
    if (v.type === "rieul") return j === 8 ? vs : addJ(dropL(vs), j);    /* 만들 / 만든 / 만듭 */
    if (v.type === "s") return vs + setJongseong("으", j);             /* 나은 / 나을 / 나읍 */
    if (lastJongseong(vs)) return vs + setJongseong("으", j);          /* 먹은 / 먹을 / 먹읍 */
    return addJ(vs, j);                                                 /* 간 / 갈 / 갑 */
  }
  function euSyl(v, rest, dropRieul) {
    const vs = vStem(v);
    if (v.type === "rieul") return (dropRieul ? dropL(vs) : vs) + rest; /* 만드세요 / 만들면 */
    if (v.type === "s") return vs + "으" + rest;
    return vs + (lastJongseong(vs) ? "으" : "") + rest;
  }
  function hapsho(v, q) {
    const s = stemOf(v); const end = q ? "니까?" : "니다.";
    if (v.type === "rieul") return addJ(dropL(s), 17) + end;
    if (lastJongseong(s)) return s + "습" + end;
    return addJ(s, 17) + end;
  }
  function hon(v, rest) {                                     /* rest: "세요" / "셨어요" / "십니다" */
    if (isAdj(v) && !ADJ_HUMAN.has(v.dict)) return null;
    if (HON_SPECIAL[v.dict]) return HON_SPECIAL[v.dict] + rest;
    return euSyl(v, rest, true);
  }
  function neg(v, prefix) {
    if (v.dict in NEG_SPECIAL) return NEG_SPECIAL[v.dict];
    const n = HADA_NOUN(v);
    if (n) return `${n} ${prefix} 해요`;
    return `${prefix} ${v.present}`;
  }
  const V = f => v => isAdj(v) ? null : f(v);

  /* 每个形式：组、标签、生成器、接续说明、例句、限制 */
  const FORMS = [
    ["时态", "现在 -아/어요", v => v.present, "词干 + -아/어요（看最后一个元音：ㅏ/ㅗ → 아요，其他 → 어요；하다 → 해요）", "저는 매일 아침을 먹어요.", ""],
    ["时态", "过去 -았/었어요", v => v.past, "词干 + -았/었어요", "어제 비빔밥을 먹었어요.", ""],
    ["时态", "将来 / 打算 -(으)ㄹ 거예요", v => conjFuture(v), "收音 → 을 거예요；无收音 → ㄹ 거예요；ㄹ 词干直接 + 거예요", "내일은 집에서 먹을 거예요.", "形容词用时表示推测：내일 추울 거예요（明天会冷）。"],
    ["时态", "进行 -고 있어요", V(v => stemOf(v) + "고 있어요"), "词干 + 고 있어요，词干永远不变", "지금 점심 먹고 있어요.", "只用于动作动词；形容词不用。"],
    ["语体", "반말 现在 -아/어", v => A(v), "해요体去掉 요", "나 지금 먹어.", "只对已约定半语的朋友 / 晚辈。"],
    ["语体", "반말 过去 -았/었어", v => P(v) + "어", "过去式去掉 요", "벌써 먹었어.", "同上。"],
    ["语体", "합쇼体 现在 -(스)ㅂ니다", v => hapsho(v, false), "收音 → 습니다；无收音 → ㅂ니다；ㄹ 词干去 ㄹ + ㅂ니다", "저는 한식을 자주 먹습니다.", "正式场合：会议发言、汇报、广播、面试。"],
    ["语体", "합쇼体 过去 -았/었습니다", v => P(v) + "습니다.", "过去词干 + 습니다", "점심을 먹었습니다.", ""],
    ["主体尊敬", "现在 -(으)세요", v => hon(v, "세요"), "收音 → 으세요；无收音 → 세요；ㄹ 词干去 ㄹ + 세요", "할머니께서 진지를 드세요.", "主语是需要尊敬的人时用；自己的动作不能加。먹다 / 마시다 → 드시다，자다 → 주무시다。"],
    ["主体尊敬", "过去 -(으)셨어요", v => hon(v, "셨어요"), "尊敬词干 + 셨어요", "부장님은 벌써 드셨어요.", ""],
    ["主体尊敬", "합쇼体 -(으)십니다", v => hon(v, "십니다."), "尊敬词干 + 십니다", "대표님께서 곧 도착하십니다.", ""],
    ["陈述", "发现 / 感叹 -네요", v => (v.type === "rieul" ? dropL(stemOf(v)) : stemOf(v)) + "네요", "词干 + 네요；ㄹ 词干去 ㄹ", "생각보다 잘 먹네요.", "表示「当场发现」，不用来说早就知道的事。"],
    ["陈述", "并列 -고", v => conjAnd(v), "词干 + 고，永远不变形", "밥 먹고 커피 마셔요.", ""],
    ["陈述", "转折 -지만", v => conjBut(v), "词干 + 지만，永远不变形", "맵지만 맛있어요.", ""],
    ["疑问", "합쇼体疑问 -(스)ㅂ니까?", v => hapsho(v, true), "收音 → 습니까；无收音 → ㅂ니까", "점심은 드셨습니까?", "해요体的疑问只要把句尾语调升高：먹어요?"],
    ["疑问", "推测 / 提议 -(으)ㄹ까요?", v => conjFuture(v).replace(/ 거예요$/, "까요?"), "将来形去掉「거예요」+ 까요", "같이 먹을까요? / 내일 추울까요?", "动词：提议「我们……好吗」；形容词：推测「会……吗」。"],
    ["请求", "命令 / 请 -(으)세요", V(v => ["알다", "모르다", "붓다"].includes(v.dict) ? null : (HON_SPECIAL[v.dict] ? HON_SPECIAL[v.dict] + "세요" : euSyl(v, "세요", true))), "同尊敬现在形", "많이 드세요.", "只用于动词。对上级直接下命令仍显强硬，更稳妥：-아/어 주시겠어요?"],
    ["请求", "请帮我 -아/어 주세요", V(v => NO_WILL.has(v.dict) ? null : A(v) + " 주세요"), "해요体去 요 + 주세요", "이것 좀 먹어 주세요.", "请对方为你做某事。"],
    ["请求", "请别 -지 마세요", V(v => NO_WILL.has(v.dict) ? null : stemOf(v) + "지 마세요"), "词干 + 지 마세요", "여기서 먹지 마세요.", "只用于动词。"],
    ["建议", "一起……吧 -(으)ㅂ시다", V(v => NO_WILL.has(v.dict) ? null : euJong(v, 17) + "시다"), "收音 → 읍시다；无收音 → ㅂ시다；ㄹ 词干去 ㄹ + ㅂ시다", "같이 먹읍시다.", "**不对上级用**——对上级说 -(으)시지요 或 같이 가시겠어요?"],
    ["建议", "반말提议 -자", V(v => NO_WILL.has(v.dict) ? null : stemOf(v) + "자"), "词干 + 자", "같이 먹자.", "只对朋友 / 晚辈。"],
    ["否定", "안 + 动词 / 形容词", v => neg(v, "안"), "안 放在动词前；名词하다 动词放在 하다 前（공부 안 해요）", "아침은 안 먹어요.", "短、口语。"],
    ["否定", "-지 않아요", v => v.dict === "알다" ? "몰라요（알다 的否定直接用 모르다）" : (v.dict === "모르다" ? null : stemOf(v) + "지 않아요"), "词干 + 지 않아요", "아침은 먹지 않아요.", "比 안 稍正式，书面也常用。"],
    ["否定", "做不到 못 + 动词", V(v => v.dict in NEG_SPECIAL ? null : neg(v, "못")), "못 放在动词前；名词하다 → 名词 못 해요", "매워서 못 먹어요.", "表示能力 / 条件不允许；形容词不用。注意发音：못 먹어요 [몬머거요]。"],
    ["能力", "能 -(으)ㄹ 수 있어요", V(v => v.dict === "모르다" ? null : conjFuture(v).replace(/ 거예요$/, " 수 있어요")), "将来形去「거예요」+ 수 있어요", "매운 음식도 먹을 수 있어요.", ""],
    ["能力", "不能 -(으)ㄹ 수 없어요", V(v => v.dict === "모르다" ? null : conjFuture(v).replace(/ 거예요$/, " 수 없어요")), "同上 + 수 없어요", "지금은 먹을 수 없어요.", ""],
    ["意愿", "想 -고 싶어요", V(v => NO_WILL.has(v.dict) && v.dict !== "알다" ? null : stemOf(v) + "고 싶어요"), "词干 + 고 싶어요", "떡볶이를 먹고 싶어요.", "说第三人称的愿望用 -고 싶어 해요。"],
    ["意愿", "我会（承诺）-(으)ㄹ게요", V(v => NO_WILL.has(v.dict) ? null : conjFuture(v).replace(/ 거예요$/, "게요")), "将来形去「거예요」+ 게요", "제가 먼저 먹을게요.", "只说自己的行动，考虑了对方；不能问对方（✗ 먹을게요?）。"],
    ["意愿", "意志 -겠어요", V(v => NO_WILL.has(v.dict) ? null : stemOf(v) + "겠어요"), "词干 + 겠어요", "잘 먹겠습니다.", "正式承诺常用 -겠습니다。"],
    ["义务 / 许可", "必须 -아/어야 해요", v => A(v) + "야 해요", "해요体去 요 + 야 해요", "약은 밥 먹고 먹어야 해요.", ""],
    ["义务 / 许可", "可以 -아/어도 돼요", V(v => NO_WILL.has(v.dict) ? null : A(v) + "도 돼요"), "해요体去 요 + 도 돼요", "이거 먹어도 돼요?", ""],
    ["义务 / 许可", "不可以 -(으)면 안 돼요", V(v => NO_WILL.has(v.dict) ? null : conjIf(v) + " 안 돼요"), "条件形 + 안 돼요", "수업 시간에 먹으면 안 돼요.", ""],
    ["义务 / 许可", "试试 -아/어 봐요", V(v => NO_WILL.has(v.dict) ? null : A(v) + " 봐요"), "해요体去 요 + 봐요", "한번 먹어 봐요.", ""],
    ["条件", "如果 -(으)면", v => conjIf(v), "收音 → 으면；无收音 / ㄹ 词干 → 면", "많이 먹으면 배가 아파요.", ""],
    ["条件", "即使 -아/어도", v => A(v) + "도", "해요体去 요 + 도", "많이 먹어도 살이 안 쪄요.", ""],
    ["原因", "因为（顺序/原因）-아/어서", v => A(v) + "서", "해요体去 요 + 서", "늦게 먹어서 배가 안 고파요.", "后面不能接命令、建议（✗ 늦어서 빨리 오세요）。"],
    ["原因", "因为（理由）-(으)니까", v => euSyl(v, "니까", true), "收音 → 으니까；无收音 → 니까；ㄹ 词干去 ㄹ + 니까", "방금 먹었으니까 나중에 먹을게요.", "后面可以接命令、建议。"],
    ["原因", "因为（书面）-기 때문에", v => stemOf(v) + "기 때문에", "词干 + 기 때문에", "아침을 안 먹기 때문에 일찍 배가 고파요.", "较正式、书面。"],
    ["修饰名词", "现在 动 -는 / 形 -(으)ㄴ", v => isAdj(v) ? euJong(v, 4) : (v.type === "rieul" ? dropL(stemOf(v)) : stemOf(v)) + "는", "动词：词干 + 는（ㄹ 词干去 ㄹ）；形容词：收音 → 은，无收音 → ㄴ", "지금 먹는 음식 / 매운 음식", ""],
    ["修饰名词", "过去（动词）-(으)ㄴ", V(v => euJong(v, 4)), "收音 → 은；无收音 → ㄴ；ㄹ 词干去 ㄹ + ㄴ", "어제 먹은 음식", "形容词的过去修饰用 -았/었던（B1）。"],
    ["修饰名词", "将来 -(으)ㄹ", v => conjFuture(v).replace(/ 거예요$/, ""), "收音 → 을；无收音 → ㄹ", "내일 먹을 음식 / 추울 때", ""],
    ["引用", "他说…… 现在", v => isAdj(v) ? stemOf(v) + "다고 해요" : (lastJongseong(stemOf(v)) && v.type !== "rieul" ? stemOf(v) + "는다고 해요" : addJ(v.type === "rieul" ? dropL(stemOf(v)) : stemOf(v), 4) + "다고 해요"), "动词：收音 → 는다고，无收音 / ㄹ 词干 → ㄴ다고；形容词：词干 + 다고", "민수 씨가 지금 먹는다고 해요.", ""],
    ["引用", "他说…… 过去", v => P(v) + "다고 해요", "过去词干 + 다고 해요", "벌써 먹었다고 해요.", ""]
  ];
  const COMMON = ["现在 -아/어요", "过去 -았/었어요", "将来 / 打算 -(으)ㄹ 거예요", "进行 -고 있어요", "반말 现在 -아/어", "합쇼体 现在 -(스)ㅂ니다", "想 -고 싶어요", "能 -(으)ㄹ 수 있어요", "不可以 -(으)면 안 돼요", "必须 -아/어야 해요", "试试 -아/어 봐요"];

  function cellNote(v, val) {
    if (!val) return "";
    const stem = stemOf(v);
    if (val.indexOf(stem) === 0) return "";
    return "变了：" + (VERB_TYPE_RULE[v.type] || "").split("。")[0].replace(/\*\*/g, "") + "。";
  }
  function allForms(v) {
    return FORMS.map(([group, label, fn, rule, example, limit]) => {
      let val = null; try { val = fn(v); } catch (e) { val = null; }
      return { group, label, val, rule, example, limit };
    });
  }
  window.kjAllVerbForms = allForms;

  /* 先显示的常用形（原来的 6 个保留在前，再加常用）——反查仍搜全部 */
  window.verbForms = function (v) {
    return allForms(v).filter(f => COMMON.includes(f.label) && f.val).map(f => ({ label: f.label, val: f.val.replace(/[.]$/, "") }))
      .concat([{ label: "并列 -고", val: conjAnd(v) }, { label: "转折 -지만", val: conjBut(v) }, { label: "条件 -(으)면", val: conjIf(v) }]);
  };

  const strip = s => String(s || "").replace(/[.?!\s]/g, "").replace(/（.*$/, "");
  window.renderVerbList = function () {
    const wrap = document.getElementById("vc-list");
    wrap.innerHTML = "";
    const q = verbSearchQuery.trim(); const qs = strip(q);
    const hits = [];
    const pool = VERBS.filter(v => currentVerbType === "all" || v.type === currentVerbType);
    /* 反查：先找完全相同的变形（들어요 → 듣다），没有才退回到包含匹配，避免「만들어요」也被当成 들어요 */
    const exact = qs.length >= 2 ? pool.filter(v => allForms(v).some(f => f.val && strip(f.val) === qs)) : [];
    const list = pool.filter(v => {
      if (!q) return true;
      if (v.dict.indexOf(q) >= 0 || v.zh.indexOf(q) >= 0 || v.rr.indexOf(q.toLowerCase()) >= 0) return true;
      const m = qs.length >= 2 && allForms(v).filter(f => f.val && (exact.length ? strip(f.val) === qs : strip(f.val).indexOf(qs) >= 0));
      if (m && m.length) { m.slice(0, 3).forEach(f => hits.push({ v, f })); return true; }
      return false;
    });
    document.getElementById("vc-count").textContent = `${list.length} 个词` + (q ? `（搜索「${q}」）` : "") + ` · 共 ${VERBS.length} 个（动词 ${VERBS.filter(v => !isAdj(v)).length} / 形容词 ${VERBS.filter(isAdj).length}）`;
    if (hits.length) {
      const box = document.createElement("div"); box.className = "kj-card kj-reverse";
      box.appendChild(kjEl("div", "kj-h2", "🔎 反查原形"));
      hits.slice(0, 8).forEach(({ v, f }) => box.appendChild(kjEl("div", "kj-sub", `${f.val.replace(/（.*$/, "")} ← ${v.dict}（${v.zh}）· ${f.group} · ${f.label}`)));
      wrap.appendChild(box);
    }
    if (!list.length) { wrap.innerHTML += `<div class="review-empty-box">没有找到。可以输入原形（먹다）、中文（吃）或任何变形（먹었어요、들으면）。</div>`; return; }
    list.forEach(v => wrap.appendChild(buildVerbRow(v)));
    if (list.length === 1 && q) wrap.lastChild.classList.add("is-open");
  };

  const MEOKDA_USES = [
    ["먹어", "对朋友：나 지금 밥 먹어.", "반말，只对已约定半语的人"],
    ["먹어요", "日常礼貌：저는 아침을 안 먹어요.", "最常用"],
    ["먹습니다", "正式：저희 팀은 12시에 점심을 먹습니다.", "汇报、广播、面试"],
    ["먹었어요", "过去：어제 삼겹살을 먹었어요.", ""],
    ["먹을 거예요", "打算：내일은 집에서 먹을 거예요.", "说计划；比 -(으)ㄹ게요 更客观"],
    ["먹고 있어요", "正在：지금 먹고 있어요. 이따 전화할게요.", ""],
    ["먹고 싶어요", "想：매운 거 먹고 싶어요.", "说别人想吃：먹고 싶어 해요"],
    ["먹을 수 있어요", "能：고수도 먹을 수 있어요.", ""],
    ["먹으면 안 돼요", "禁止：검사 전에는 먹으면 안 돼요.", ""],
    ["먹어야 해요", "必须：약은 식후에 먹어야 해요.", ""],
    ["먹어 봐요", "试试：이거 한번 먹어 봐요.", "对上级：한번 드셔 보세요"]
  ];
  const origRow = window.buildVerbRow;
  window.buildVerbRow = function (v) {
    const row = origRow(v);
    const badge = row.querySelector(".vc-badge");
    if (badge) badge.textContent += isAdj(v) ? " · 形容词" : " · 动词";
    const body = row.querySelector(".vc-body");
    if (v.dict === "먹다") {
      const box = kjEl("div", "kj-cf-sec");
      box.appendChild(kjEl("div", "kj-cf-h", "🍚 먹다 按用途区分"));
      MEOKDA_USES.forEach(([f, ex, lim]) => { const d = kjEl("div", "kj-sub", `${f} —— ${ex}${lim ? "（" + lim + "）" : ""}`); body && box.appendChild(d); });
      const note = kjEl("div", "kj-note"); setRichText(note, "**드시다**：吃 / 喝的人是长辈、上级、客人时用。할머니, 진지 드세요. · 부장님, 점심 드셨어요? · 커피 드시겠어요?\n✗ 부장님, 밥 먹었어요?（没有尊敬吃饭的人）\n✗ 저는 벌써 드셨어요.（自己吃饭不能用尊敬语 → 저는 벌써 먹었어요.）");
      box.appendChild(note); body.appendChild(box);
    }
    if (v.dict === "듣다" || v.dict === "받다") {
      const box = kjEl("div", "kj-cf-sec");
      box.appendChild(kjEl("div", "kj-cf-h", "⚠️ 不能见 ㄷ 就一律换成 ㄹ"));
      setRichText(box.appendChild(kjEl("div", "kj-sub", "")), "듣다 → **들어요**（ㄷ 不规则）· 받다 → **받아요**（规则）· 닫다 → 닫아요 · 믿다 → 믿어요\nㄷ 不规则的常用词只有少数：듣다、걷다、묻다（问）、싣다、깨닫다。其余 ㄷ 收音词按规则变化。");
      body.appendChild(box);
    }
    const det = document.createElement("details"); det.className = "kj-conj-all";
    const sum = document.createElement("summary"); sum.textContent = "展开全部已教形式（按用途分组，含接续规则、例句和限制）"; det.appendChild(sum);
    let filled = false;
    det.addEventListener("toggle", () => {
      if (!det.open || filled) return; filled = true;
      let g = "";
      allForms(v).forEach(f => {
        if (f.group !== g) { g = f.group; det.appendChild(kjEl("div", "kj-cf-h", g)); }
        const cell = kjEl("div", "kj-conj-cell" + (f.val ? "" : " is-na"));
        const top = kjEl("div", "kj-conj-top");
        top.appendChild(kjEl("span", "kj-conj-label", f.label));
        const val = kjEl("span", "vc-form" + (f.val && f.val.indexOf(stemOf(v)) !== 0 ? " is-changed" : ""), f.val || "—（不成立 / 不用）");
        if (f.val && !/（/.test(f.val)) val.appendChild(makeSpeakButton(f.val));
        top.appendChild(val); cell.appendChild(top);
        const info = [ "接续：" + f.rule, cellNote(v, f.val), "例：" + f.example, f.limit ? "限制：" + f.limit : "", !f.val ? (isAdj(v) ? "形容词不用这个形式。" : "这个词一般不这样用。") : "" ].filter(Boolean).join("\n");
        const d = kjEl("div", "kj-conj-info"); setRichText(d, info); cell.appendChild(d);
        det.appendChild(cell);
      });
    });
    body.appendChild(det);
    return row;
  };

  /* 介绍文案更新（原文说「六种」） */
  const intro = document.querySelector("#screen-conjugation .zone-intro");
  if (intro) intro.innerHTML = "输入<b>原形、中文或任何变形</b>都能找到（输入「들어요」会反查到 듣다）。每个词先显示<b>常用形</b>，展开后看<b>全部已教形式</b>：时态、语体、主体尊敬、陈述、疑问、请求、建议、否定、能力、意愿、义务、条件、原因、修饰名词、引用，每格写明接续、音变、例句和限制。形容词不会生成命令、进行、意愿这类不成立的形式。<b>-고 和 -지만 前面永远不变形</b>——不规则只在元音开头的语尾前触发。";
  const sub = document.querySelector("#screen-conjugation .lesson-title-zh");
  if (sub) sub.textContent = `变形查询 · ${VERBS.length} 个动词 / 形容词 · 可反查原形`;

  kjRegisterRoute("kj-conj", function (params) {
    if (params && params.q != null) verbSearchQuery = params.q;
    showConjugationZone(params && params.type || "all");
  });
})();

/* ---------------------------------------------------------------------
   Part B · 口语对照库
   每行：[반말, 해요体, 합쇼体, 中文语气, 关系前提, 容易失礼, 含义变化(可空)]
--------------------------------------------------------------------- */
const KJ_PHRASEBOOK = [
  { id: "greet", zh: "问候", items: [
    ["안녕.", "안녕하세요.", "안녕하십니까.", "你好", "안녕 只对朋友、晚辈", "对上级、长辈说「안녕」很失礼"],
    ["잘 지냈어?", "잘 지내셨어요?", "그동안 잘 지내셨습니까?", "最近好吗 / 好久不见", "对长辈用 -셨-（尊敬对方）", "对上级说「잘 지냈어요?」虽不算错，但没有尊敬，不如 잘 지내셨어요?"],
    ["밥 먹었어?", "식사하셨어요?", "식사하셨습니까?", "吃了吗（寒暄）", "对长辈：먹다 → 식사하다 / 드시다", "对上司说「밥 먹었어요?」不够尊敬", "这是寒暄，不是邀请吃饭，回答「네, 먹었어요」即可"],
    ["반가워.", "만나서 반가워요.", "처음 뵙겠습니다.", "很高兴见到你", "처음 뵙겠습니다 只用于初次见面", "第二次见面还说 처음 뵙겠습니다 会很奇怪", "합쇼体这一句的意思是「初次见面」，不是「很高兴」"],
    ["오랜만이야.", "오랜만이에요.", "오랜만에 뵙겠습니다.", "好久不见", "뵙다 = 见（谦让），用于上级、客户", "对上级用 오랜만이야 失礼"]
  ] },
  { id: "ask", zh: "询问", items: [
    ["이거 뭐야?", "이거 뭐예요?", "이것은 무엇입니까?", "这是什么", "", "指着别人的东西直接问「뭐야?」显得冲"],
    ["어디 가?", "어디 가세요?", "어디 가십니까?", "去哪儿", "问长辈要加 -시-", "对上级说「어디 가요?」没有尊敬"],
    ["몇 시에 끝나?", "몇 시에 끝나요?", "몇 시에 끝납니까?", "几点结束", "", ""],
    ["이거 얼마야?", "이거 얼마예요?", "이것은 얼마입니까?", "多少钱", "在店里一律用 해요体", "对店员用반말会被认为没礼貌"],
    ["혹시 시간 있어?", "혹시 시간 있으세요?", "혹시 시간 괜찮으십니까?", "你有空吗", "혹시 = 请问 / 不知道是否，让询问更委婉", "直接说「시간 있어요?」对上级太直接"]
  ] },
  { id: "confirm", zh: "确认", items: [
    ["확인했어.", "확인했어요.", "확인했습니다.", "已确认", "", "回复上级只说「네」不够清楚"],
    ["확인해 볼게.", "확인해 볼게요.", "확인해 보겠습니다.", "我确认一下（承诺）", "-(으)ㄹ게요 / -겠습니다 是自己的承诺", ""],
    ["이거 맞아?", "이거 맞아요?", "이 내용이 맞습니까?", "这个对吗", "", ""],
    ["내일까지 맞지?", "내일까지 맞죠?", "마감은 내일까지가 맞습니까?", "是明天截止对吧", "-죠 = 确认对方也知道的事", "✗ 마감이 맞으십니까（截止日期不是人，不加 -시-）"],
    ["그러니까 3시라는 거지?", "그러니까 3시라는 말씀이죠?", "3시로 이해하면 되겠습니까?", "所以是三点对吧", "复述确认，常用于电话和会议", ""],
    ["잘 못 들었어.", "잘 못 들었어요.", "죄송하지만 잘 못 들었습니다.", "暂时没听清", "", "正式场合加「죄송하지만」"]
  ] },
  { id: "thanks", zh: "感谢", items: [
    ["고마워.", "고마워요.", "감사합니다.", "谢谢", "감사합니다 日常也常用", ""],
    ["도와줘서 고마워.", "도와주셔서 감사해요.", "도와주셔서 감사합니다.", "谢谢你帮忙", "对方是长辈 → 도와주셔서", "✗ 도와줘서 감사합니다（对上级时少了 -시-）"],
    ["덕분에 살았어.", "덕분에 살았어요.", "덕분에 잘 마무리했습니다.", "多亏了你", "덕분에 = 多亏你", "", "「살았어」是口语夸张（你救了我），正式版改成「顺利完成了」，意思有变化"],
    ["신경 써 줘서 고마워.", "신경 써 주셔서 감사해요.", "신경 써 주셔서 감사합니다.", "谢谢你费心", "", ""],
    ["뭘, 별거 아니야.", "별말씀을요.", "아닙니다. 도움이 되어 다행입니다.", "不客气", "回应别人的感谢", "对上级说「별거 아니야」失礼", "합쇼体版本意思是「能帮上忙太好了」"]
  ] },
  { id: "sorry", zh: "道歉", items: [
    ["미안해.", "미안해요.", "죄송합니다.", "对不起", "죄송하다 比 미안하다 更郑重", "对上级、客户说「미안해요」偏轻"],
    ["늦어서 미안.", "늦어서 죄송해요.", "늦어서 죄송합니다.", "抱歉迟到了", "", ""],
    ["내가 착각했어.", "제가 착각했어요.", "제가 착각했습니다.", "是我搞错了", "나 → 저（对上级）", "✗ 제가 착각하셨어요（自己不加 -시-）"],
    ["불편하게 해서 미안해.", "불편을 드려서 죄송해요.", "불편을 드려 죄송합니다.", "给你添麻烦了", "드리다 = 주다 的谦让", ""],
    ["다음부터 조심할게.", "다음부터 조심할게요.", "앞으로 이런 일이 없도록 하겠습니다.", "下次注意", "", "", "합쇼体版本是「今后不会再发生」，承诺更重"]
  ] },
  { id: "request", zh: "请求", items: [
    ["다시 말해 줄래?", "다시 말씀해 주실래요?", "다시 한번 말씀해 주시겠습니까?", "请再说一遍", "말 → 말씀（尊敬对方的话）", "对上级说「다시 말해요」像命令"],
    ["이것 좀 봐 줄래?", "이것 좀 봐 주실 수 있어요?", "이것 좀 검토해 주시겠습니까?", "帮我看一下", "좀 让请求变软", "", "합쇼体换成 검토하다（审阅），更正式"],
    ["천천히 말해 줘.", "조금 천천히 말씀해 주세요.", "조금만 천천히 말씀해 주시겠습니까?", "请说慢一点", "", "只说「천천히!」很冲"],
    ["메일로 보내 줘.", "메일로 보내 주세요.", "메일로 보내 주시면 감사하겠습니다.", "请发邮件给我", "-(으)면 감사하겠습니다 是最委婉的请求", ""],
    ["펜 좀 빌려줄래?", "펜 좀 빌려주실래요?", "펜을 잠시 빌려주시겠습니까?", "借我一支笔", "", ""]
  ] },
  { id: "permit", zh: "允许", items: [
    ["들어가도 돼?", "들어가도 돼요?", "들어가도 되겠습니까?", "我可以进去吗", "-아/어도 되다 = 可以……吗", ""],
    ["여기 앉아도 돼?", "여기 앉아도 돼요?", "여기 앉아도 되겠습니까?", "可以坐这儿吗", "", ""],
    ["응, 해도 돼.", "네, 하셔도 돼요.", "네, 하셔도 됩니다.", "可以做（同意）", "同意长辈时加 -시-", "对客人说「해도 돼요」没有尊敬"],
    ["창문 좀 열어도 될까?", "창문 좀 열어도 될까요?", "창문을 열어도 괜찮으시겠습니까?", "可以开窗吗", "-(으)ㄹ까요 比 -돼요? 更客气", ""],
    ["먼저 가도 돼?", "먼저 가 봐도 될까요?", "먼저 들어가 보겠습니다.", "我可以先走吗", "下班先走时说", "", "합쇼体版本是「我先走了」（告知），不是询问"]
  ] },
  { id: "refuse", zh: "拒绝", items: [
    ["미안, 오늘은 안 돼.", "죄송한데 오늘은 좀 어려워요.", "죄송하지만 오늘은 어렵습니다.", "今天不行", "用 어렵다（有困难）代替 안 되다，更委婉", "对上级说「안 돼요」太直接"],
    ["괜찮아, 됐어.", "괜찮아요.", "괜찮습니다.", "不用了", "", "「됐어」语气很冲，只对很熟的人", "괜찮아요 既可以是「没关系」也可以是「不用了」，靠语境区分"],
    ["생각해 볼게.", "생각해 볼게요.", "검토해 보겠습니다.", "我考虑一下", "", "", "常常是委婉的拒绝，不一定会再回复"],
    ["그건 좀 힘들 것 같아.", "그건 좀 힘들 것 같아요.", "그 부분은 어려울 것 같습니다.", "那个恐怕有点难", "-(으)ㄹ 것 같다 让拒绝更软", ""],
    ["다음에 하자.", "다음에 같이 해요.", "다음 기회에 함께하겠습니다.", "下次吧", "", ""]
  ] },
  { id: "plan", zh: "约定", items: [
    ["내일 3시에 보자.", "내일 3시에 봬요.", "내일 3시에 뵙겠습니다.", "明天三点见", "봬요 = 뵈어요（见，谦让）", "✗ 내일 봐요（对上级不够尊敬）；✗ 뵈요（错字，应为 봬요）"],
    ["언제가 편해?", "언제가 편하세요?", "언제가 편하십니까?", "什么时候方便", "", ""],
    ["그럼 금요일로 하자.", "그럼 금요일로 해요.", "그럼 금요일로 하겠습니다.", "那就定周五", "N(으)로 하다 = 定为 N", ""],
    ["시간 바꿔도 돼?", "시간을 바꿔도 될까요?", "일정을 변경해도 괜찮으시겠습니까?", "可以改时间吗", "", ""],
    ["늦으면 연락해.", "늦으시면 연락 주세요.", "늦으시면 연락 주시기 바랍니다.", "迟到的话联系我", "", "-기 바랍니다 用于通知、公告，口头对上级用会显得生硬"]
  ] },
  { id: "nudge", zh: "催促", items: [
    ["그거 어떻게 됐어?", "그거 어떻게 됐어요?", "요청드린 건은 어떻게 진행되고 있습니까?", "那件事怎么样了", "", "对客户说「어떻게 됐어요?」显得在追责"],
    ["빨리 좀 해 줘.", "조금 서둘러 주실 수 있어요?", "오늘 중으로 부탁드려도 되겠습니까?", "请快一点", "给出具体时间比「빨리」更有礼貌", "对上级、客户说「빨리」很失礼"],
    ["아직이야?", "아직이에요?", "혹시 진행 상황을 여쭤봐도 될까요?", "还没好吗", "", "「아직이에요?」听起来不耐烦"],
    ["오늘까지 꼭 보내 줘.", "오늘까지 꼭 보내 주세요.", "오늘까지 송부 부탁드립니다.", "今天之内一定要发", "송부 = 发送（书面）", ""],
    ["답장 기다릴게.", "답장 기다릴게요.", "회신 기다리겠습니다.", "等你回复", "회신 = 回复（正式）", ""]
  ] },
  { id: "care", zh: "关心", items: [
    ["괜찮아?", "괜찮아요?", "괜찮으십니까?", "还好吗", "", ""],
    ["어디 아파?", "어디 아프세요?", "몸은 좀 괜찮으십니까?", "哪里不舒服吗", "对长辈 → 아프세요", ""],
    ["푹 쉬어.", "푹 쉬세요.", "푹 쉬시기 바랍니다.", "好好休息", "", "对上级说「푹 쉬십시오」像命令；口头用 푹 쉬세요 就很好"],
    ["힘들지?", "많이 힘드시죠?", "많이 힘드셨겠습니다.", "辛苦了吧", "", ""],
    ["조심히 가.", "조심히 가세요.", "조심히 들어가십시오.", "路上小心", "들어가다 在这里是「回家」", ""]
  ] },
  { id: "bye", zh: "告别", items: [
    ["잘 가.", "안녕히 가세요.", "안녕히 가십시오.", "再见（对离开的人）", "对方离开、你留下时", "说反了：自己离开时说 안녕히 가세요 是错的"],
    ["잘 있어.", "안녕히 계세요.", "안녕히 계십시오.", "再见（对留下的人）", "你离开、对方留下时", ""],
    ["내일 봐.", "내일 봬요.", "내일 뵙겠습니다.", "明天见", "", "✗ 내일 뵈요（错字）"],
    ["수고했어.", "수고하셨어요.", "수고하셨습니다.", "辛苦了", "对同级、晚辈自然", "按《표준 언어 예절》，对上级说 수고하셨습니다 有人觉得不妥；更稳妥：고생 많으셨습니다 / 먼저 들어가 보겠습니다"],
    ["먼저 갈게.", "먼저 갈게요.", "먼저 들어가 보겠습니다.", "我先走了", "下班先走时", ""]
  ] }
];

(function () {
  const COLS = [["ban", "已约定半语的朋友", 0], ["haeyo", "普通同事 / 日常礼貌", 1], ["hapsho", "正式工作场景", 2]];
  const all = [];
  KJ_PHRASEBOOK.forEach(g => g.items.forEach((r, i) => all.push({ id: `${g.id}-${i + 1}`, g, r })));
  window.KJ_OWNER_LABELS = window.KJ_OWNER_LABELS || {};
  window.KJ_OWNER_LABELS["zone-phrasebook"] = "口语对照库";
  window.KJ_EXTRA_EXERCISE_SOURCES = window.KJ_EXTRA_EXERCISE_SOURCES || {};
  /* 自测题：从数据生成（选项就是这一组的三种说法，不另造句子） */
  function quizFor(e, col) {
    const [ci, label] = [COLS[col][2], COLS[col][1]];
    const opts = [e.r[0], e.r[1], e.r[2]].map(x => [x, Math.random()]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    return { id: `${e.id}-${COLS[col][0]}`, type: "multiple-choice", prompt: "", promptZh: `「${e.r[3]}」（${e.g.zh}）——对象是：${label}。选最合适的说法。`, options: opts, answer: e.r[ci], explanation: [e.r[4], e.r[5] ? "注意：" + e.r[5] : "", e.r[6] ? "含义变化：" + e.r[6] : ""].filter(Boolean).join("　") };
  }
  window.KJ_EXTRA_EXERCISE_SOURCES["zone-phrasebook"] = () => { const out = []; all.forEach(e => [0, 1, 2].forEach(c => out.push(quizFor(e, c)))); return out; };

  kjRegisterRoute("kj-phrasebook", function (params) {
    params = params || {};
    const body = kjScreen("kj-phrasebook", "말투 비교 사전", `口语对照库 · ${KJ_PHRASEBOOK.length} 种意图 · ${all.length} 组`, "首页", () => showDashboard());
    kjSavePos("kj-phrasebook", params);
    const intro = kjEl("div", "zone-intro");
    setRichText(intro, "同一个意思，按**关系和场合**选说法。每组都写了中文语气、关系前提、容易失礼的情况；意思发生变化的地方单独标出。\n\n半语只在**双方已经约定说半语**（말 놓기）之后使用——见敬语学院 H15、H16。");
    body.appendChild(intro);
    const search = document.createElement("input"); search.className = "vc-search"; search.placeholder = "搜索：韩语、中文或意图（例：확인 / 迟到 / 拒绝）"; search.value = params.q || "";
    body.appendChild(search);
    const tabs = kjEl("div", "scene-tabs"); body.appendChild(tabs);
    const rel = kjEl("div", "scene-tabs"); body.appendChild(rel);
    const list = kjEl("div", ""); body.appendChild(list);
    let intent = params.intent || "all", relSel = params.rel || "all";
    function drawTabs() {
      tabs.innerHTML = ""; rel.innerHTML = "";
      [["all", `全部 (${all.length})`]].concat(KJ_PHRASEBOOK.map(g => [g.id, `${g.zh} (${g.items.length})`])).forEach(([id, t]) => tabs.appendChild(kjBtn(t, "scene-tab" + (intent === id ? " is-active" : ""), () => { intent = id; draw(); })));
      [["all", "三种都看"]].concat(COLS.map(c => [c[0], c[1]])).forEach(([id, t]) => rel.appendChild(kjBtn("👤 " + t, "scene-tab" + (relSel === id ? " is-active" : ""), () => { relSel = id; draw(); })));
    }
    function draw() {
      drawTabs(); list.innerHTML = "";
      const q = search.value.trim();
      const rows = all.filter(e => (intent === "all" || e.g.id === intent) && (!q || e.g.zh.includes(q) || e.r.some(x => x && x.includes(q))));
      list.appendChild(kjEl("div", "vc-count", `${rows.length} 组`));
      rows.forEach(e => {
        const card = kjEl("div", "kj-card kj-pb-card");
        card.appendChild(kjEl("div", "kj-h2", `${e.g.zh} · ${e.r[3]}`));
        COLS.forEach(([cid, label, ci]) => {
          if (relSel !== "all" && relSel !== cid) return;
          const line = kjEl("div", "kj-pb-line");
          line.appendChild(kjEl("span", "kj-pb-rel", label));
          const ko = kjEl("span", "kj-ko", e.r[ci]); ko.appendChild(makeSpeakButton(e.r[ci])); line.appendChild(ko);
          card.appendChild(line);
        });
        if (e.r[4]) card.appendChild(kjEl("div", "kj-sub", "🧭 关系前提：" + e.r[4]));
        if (e.r[5]) card.appendChild(kjEl("div", "kj-sub kj-pb-warn", "⛔ 容易失礼：" + e.r[5]));
        if (e.r[6]) card.appendChild(kjEl("div", "kj-note", "🔀 含义变化：" + e.r[6]));
        const qb = kjBtn("✍️ 自测这一组", "kj-link", () => {
          qb.remove();
          const col = relSel === "all" ? Math.floor(Math.random() * 3) : COLS.findIndex(c => c[0] === relSel);
          const ex = quizFor(e, col);
          card.appendChild(buildExerciseFromData(ex, `zone-phrasebook::${e.g.id}::${ex.id}`));
        });
        card.appendChild(qb);
        list.appendChild(card);
      });
      if (!rows.length) list.appendChild(kjEl("div", "review-empty-box", "没有找到。换个关键词，或点「全部」。"));
    }
    search.addEventListener("input", draw);
    draw();
  });
})();
