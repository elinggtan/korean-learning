/* =====================================================================
   kj-morph.js — 第三轮审核 05：动词 / 形容词变化引擎 + 反查原形
   · 不规则类别来自人工列出的词表（IRR），不靠猜；没列出的按规则变化。
   · 变化在「字母（jamo）」层面拼接：갑니다 = 가 + ㅂ니다。
   · 反查 = 用同一套规则反向匹配；只有「重新拼一遍得到原字」才算候选；多个候选全部列出。
   · 只处理词库里已有的词；词库没有的词返回空，不猜。
   ===================================================================== */
(function () {
  const L0 = 0x1100, V0 = 0x1161, T0 = 0x11A7;
  const nfd = (s) => s.normalize("NFD"), nfc = (s) => s.normalize("NFC");
  const last = (s) => { const c = s.charCodeAt(s.length - 1) - 0xac00; return c < 0 || c > 11171 ? null : { l: Math.floor(c / 588), v: Math.floor((c % 588) / 28), t: c % 28 }; };
  const syl = (l, v, t) => String.fromCharCode(0xac00 + l * 588 + v * 28 + (t || 0));
  const V = { ㅏ: 0, ㅐ: 1, ㅑ: 2, ㅒ: 3, ㅓ: 4, ㅔ: 5, ㅕ: 6, ㅖ: 7, ㅗ: 8, ㅘ: 9, ㅙ: 10, ㅚ: 11, ㅛ: 12, ㅜ: 13, ㅝ: 14, ㅞ: 15, ㅟ: 16, ㅠ: 17, ㅡ: 18, ㅢ: 19, ㅣ: 20 };
  const T = { "": 0, ㄱ: 1, ㄴ: 4, ㄷ: 7, ㄹ: 8, ㅁ: 16, ㅂ: 17, ㅄ: 18, ㅅ: 19, ㅆ: 20, ㅇ: 21, ㅎ: 27 };

  /* ---------- 不规则词表（人工列出；复合词按词尾匹配，RX 里的词必须是完整词或明确词尾） ---------- */
  const IRR = {
    ㄷ: "걷다 듣다 묻다 싣다 깨닫다 알아듣다 되묻다 엿듣다 일컫다 긷다 캐묻다 귀담아듣다 따져묻다 치닫다".split(" "),
    ㅂ: "얄밉다 따갑다 아쉽다 놀랍다 돕다 눕다 굽다 줍다 깁다 덥다 춥다 맵다 쉽다 어렵다 가볍다 무겁다 귀엽다 고맙다 반갑다 무섭다 아름답다 가깝다 외롭다 부끄럽다 즐겁다 시끄럽다 더럽다 두껍다 새롭다 조심스럽다 갑작스럽다 자연스럽다 부드럽다 그립다 아깝다 안타깝다 괴롭다 해롭다 번거롭다 까다롭다 자유롭다 평화롭다 날카롭다 매끄럽다 미끄럽다 부럽다 싱겁다 뜨겁다 차갑다 무덥다 밉다 곱다 역겹다 지겹다 정겹다 흥미롭다 자랑스럽다 사랑스럽다 만족스럽다 고통스럽다 부담스럽다 의심스럽다 혼란스럽다 여쭙다 가렵다 어지럽다 간지럽다 징그럽다 두렵다 서럽다 버겁다 향기롭다 지혜롭다 슬기롭다 다채롭다 순조롭다 여유롭다 이롭다 외롭다 촌스럽다 당황스럽다 걱정스럽다 유감스럽다 고급스럽다 실망스럽다 감격스럽다 우스꽝스럽다 자연스럽다 부자연스럽다 어른스럽다 새삼스럽다 수다스럽다 변덕스럽다 의아스럽다 너그럽다 싱그럽다 껄끄럽다 보드랍다 쑥스럽다 눈부시다 아니꼽다 비롭다 신비롭다 위태롭다 풍요롭다 명예롭다 까탈스럽다 익살스럽다 먹음직스럽다 성스럽다 짐스럽다 거추장스럽다 어둡다 메스껍다 손쉽다 가엽다 사납다 미덥다 껄끄럽다 정답다 참답다 시답다 남부럽다 호들갑스럽다 갑갑스럽다 고집스럽다 능청스럽다 조화롭다 단조롭다 경이롭다 권위롭다 영광스럽다 불명예스럽다 불만스럽다 고생스럽다 탐스럽다 소란스럽다 곤혹스럽다 의문스럽다 굽다 드높다 공교롭다 매섭다 드러눕다 을씨년스럽다".split(" ").filter(x => /[ㅂ]$/.test(nfcFinal(x))),
    ㅅ: "짓다 낫다 붓다 잇다 긋다 젓다 짝짓다 매듭짓다 잣다 퍼붓다 비웃다_ 결정짓다 특징짓다 마무리짓다 관련짓다 연결짓다 내젓다 휘젓다 덧긋다 그어붓다 쏟아붓다 결론짓다".split(" ").filter(x => !/_/.test(x)),
    르: "가파르다 모르다 부르다 고르다 빠르다 다르다 흐르다 누르다 자르다 오르다 기르다 서두르다 마르다 바르다 이르다 게으르다 서투르다 머무르다 저지르다 찌르다 떠오르다 앞지르다 타오르다 배부르다 문지르다 벼르다 구르다 조르다 나르다 거르다 가르다 어지르다 추스르다 무르다 두르다 에두르다 뒤따르다_ 거스르다 짓누르다 주무르다 내지르다 억누르다 남다르다 색다르다 올바르다 재빠르다 휘두르다 엇가르다 판가르다 차오르다 달아오르다 끓어오르다 솟아오르다 얼버무르다_ 아우르다 간추르다_ 타이르다 윽박지르다 피어오르다".split(" ").filter(x => !/_/.test(x)),
    러: ["이르다#到达", "푸르다", "누르다#黄"],
    ㅎ: "그렇다 이렇다 저렇다 어떻다 빨갛다 파랗다 노랗다 하얗다 까맣다 커다랗다 동그랗다 기다랗다 퍼렇다 뻘겋다 허옇다 시퍼렇다 누렇다 뿌옇다 높다랗다 아무렇다 말갛다 멀겋다 발갛다 조그맣다 자그맣다 둥그렇다 좁다랗다".split(" ")
  };
  function nfcFinal(x) { const b = last(x.slice(0, -1)); return b ? Object.keys(T).find(k => T[k] === b.t) || "" : ""; }
  const irrOf = (ko) => { for (const k of ["ㄷ", "ㅂ", "ㅅ", "르", "ㅎ"]) if (IRR[k].includes(ko)) return k; if (ko === "푸르다") return "러"; return ""; };
  /* 尊敬 / 谦让的特殊词（主体敬语不是机械加 -시-） */
  const HON = { 먹다: "드시다", 마시다: "드시다", 자다: "주무시다", 있다: "계시다（人在）/ 있으시다（拥有）", 죽다: "돌아가시다", 아프다: "편찮으시다 / 아프시다（身体部位）", 말하다: "말씀하시다" };
  const HUMBLE = { 주다: "드리다", 보다: "뵙다 / 뵈다（见人）", 만나다: "뵙다 / 뵈다", 묻다: "여쭙다 / 여쭤보다（询问）", 물어보다: "여쭤보다", 말하다: "말씀드리다", 데리다: "모시다", 전화하다: "전화드리다", 연락하다: "연락드리다", 알리다: "알려 드리다" };

  /* ---------- 三个词基：c 直接接 / e 接 -(으) / a 接 -아/어 ---------- */
  function harmony(s) { const b = last(s); return b && (b.v === V.ㅏ || b.v === V.ㅗ || b.v === V.ㅑ) ? "아" : "어"; }
  /* 名词 / -적 ＋ 이다：현실적이다、다행이다。按 이다 变化，不是动词 -이다（모이다） */
  const isCop = (ko) => /[가-힣]적이다$/.test(ko) && !/(끄적이다|들먹이다)$/.test(ko) || /^(다행|사실|유감)이다$/.test(ko);
  function aoBase(stem, irr, ko) {
    if (isCop(ko)) return stem + "어";
    if (ko === "이다") return "이어"; if (ko === "아니다") return "아니어";
    if (stem === "하" || (/하$/.test(stem) && ko.length > 1 && !irr)) return stem.slice(0, -1) + "해";
    const b = last(stem), head = stem.slice(0, -1);
    if (irr === "ㄷ") return head + syl(b.l, b.v, T.ㄹ) + harmony(stem);
    if (irr === "ㅂ") return head + syl(b.l, b.v, 0) + (/^(돕|곱)$/.test(stem) ? "와" : "워");
    if (irr === "ㅅ") return head + syl(b.l, b.v, 0) + harmony(stem);
    if (irr === "ㅎ") { const pv = b.v; const nv = (ko === "하얗다") ? V.ㅒ : (ko === "허옇다" || ko === "뿌옇다") ? V.ㅖ : (/^(퍼렇|뻘겋|시퍼렇|누렇|멀겋|둥그렇)$/.test(stem)) ? V.ㅔ : V.ㅐ; return head + syl(b.l, nv, 0); }
    if (irr === "러") return stem + "러";
    if (irr === "르") { const h = last(head), pre = head.slice(0, -1); return pre + syl(h.l, h.v, T.ㄹ) + (harmony(head) === "아" ? "라" : "러"); }
    if (b.t) return stem + harmony(stem);
    if (b.v === V.ㅡ) { const h = head ? harmony(head) : "어"; return head + syl(b.l, h === "아" ? V.ㅏ : V.ㅓ, 0); }
    if (b.v === V.ㅏ || b.v === V.ㅓ || b.v === V.ㅐ || b.v === V.ㅔ || b.v === V.ㅕ) return stem;
    if (b.v === V.ㅗ) return head + syl(b.l, V.ㅘ, 0);
    if (b.v === V.ㅜ) return stem.endsWith("푸") ? head + "퍼" : head + syl(b.l, V.ㅝ, 0);
    if (b.v === V.ㅣ) return /(띄|희)$/.test(stem) ? stem + "어" : head + syl(b.l, V.ㅕ, 0);
    if (b.v === V.ㅚ) return head + syl(b.l, V.ㅙ, 0);
    return stem + "어";               /* ㅟ ㅢ ㅞ：쉬어 */
  }
  function eBase(stem, irr) {
    const b = last(stem), head = stem.slice(0, -1);
    if (irr === "ㄷ") return { s: head + syl(b.l, b.v, T.ㄹ), eu: true };
    if (irr === "ㅂ") return { s: head + syl(b.l, b.v, 0) + "우", eu: false };
    if (irr === "ㅅ") return { s: head + syl(b.l, b.v, 0), eu: true };
    if (irr === "ㅎ") return { s: head + syl(b.l, b.v, 0), eu: false };
    if (!b.t) return { s: stem, eu: false };
    if (b.t === T.ㄹ) return { s: stem, eu: false, rieul: true };
    return { s: stem, eu: true };
  }
  const dropL = (s) => { const b = last(s); return b && b.t === T.ㄹ ? s.slice(0, -1) + syl(b.l, b.v, 0) : s; };
  const JT = { ㄴ: "\u11ab", ㄹ: "\u11af", ㅁ: "\u11b7", ㅂ: "\u11b8", ㅆ: "\u11bb" };
  const join = (s, end) => { const c = end[0]; return JT[c] ? nfc(nfd(s) + JT[c] + nfd(end.slice(1))) : s + end; };
  /* end 写法："c:지만"  "e:면"  "a:요"  "c:ㅂ니다|습니다"(收音选择) "n:는" */
  function attach(ko, end, irrForce) {
    if (ko === "뵙다" && /^[ae]:/.test(end)) ko = "뵈다"; /* 뵙다 只接辅音语尾，元音语尾用 뵈다：봬요、뵐게요 */
    const stem = ko.slice(0, -1), irr = irrForce !== undefined ? irrForce : irrOf(ko);
    const [t, body] = [end[0], end.slice(2)];
    if (t === "a") {
      if (isCop(ko) && body === "요") return ko.slice(0, -1) + "에요"; if (isCop(ko) && body === "서") return ko.slice(0, -1) + "어서";
      if (body === "요" && ko === "이다") return "이에요"; if (body === "요" && ko === "아니다") return "아니에요";
      return join(aoBase(stem, irr, ko), body);
    }
    if (t === "s") { /* ㅂ니다 / 습니다 类：c 基，按收音二选一 */
      const [v, cns] = body.split("|"); const b = last(stem);
      if (!b.t) return join(stem, v); if (b.t === T.ㄹ) return join(dropL(stem), v); return stem + cns;
    }
    if (t === "e") {
      const e = eBase(stem, irr); let s = e.s;
      if (e.rieul && /^[ㄴㄹㅂㅅ오니세시십]/.test(body)) s = dropL(s);
      return e.eu ? (JT[body[0]] ? join(s + "으", body) : s + "으" + body) : join(s, body);
    }
    const b = last(stem);
    if (b && b.t === T.ㄹ && /^[느는네니나]/.test(body)) return dropL(stem) + body;
    return join(stem, body);
  }
  window.kjAttach = attach; window.kjIrrOf = irrOf;

  /* ---------- 变化表：每格 = 名称 / 语尾 / 限制 / 说明 ---------- */
  const isExist = (ko) => /(^|[^가-힣])?(있다|없다)$/.test(ko);
  const isAdj = (e) => /^形/.test(e.pos || "");
  const G = [
    ["现在", "해요体（日常礼貌）", (e) => attach(e.ko, "a:요")], ["现在", "半语", (e) => e.ko === "이다" ? "이야 / 야" : e.ko === "아니다" ? "아니야" : isCop(e.ko) ? e.ko.slice(0, -1) + "야" : attach(e.ko, "a:")], ["现在", "하십시오体（正式）", (e) => attach(e.ko, "s:ㅂ니다|습니다")], ["现在", "书面 -다 体", (e) => isAdj(e) || isExist(e.ko) || /^(이|아니)다$/.test(e.ko) ? e.ko : attach(e.ko, "s:ㄴ다|는다")],
    ["过去", "해요体", (e) => attach(e.ko, "a:ㅆ어요")], ["过去", "半语", (e) => attach(e.ko, "a:ㅆ어")], ["过去", "하십시오体", (e) => attach(e.ko, "a:ㅆ습니다")],
    ["将来 / 推测", "-(으)ㄹ 거예요", (e) => attach(e.ko, "e:ㄹ 거예요")], ["将来 / 推测", "-겠어요", (e) => attach(e.ko, "c:겠어요")],
    ["主体敬语", "-(으)세요", (e) => HON[e.ko] ? "→ 用特殊词：" + HON[e.ko] : attach(e.ko, "e:세요")], ["主体敬语", "过去 -(으)셨어요", (e) => HON[e.ko] ? "→ 用特殊词：" + HON[e.ko] : attach(e.ko, "e:셨어요")], ["主体敬语", "正式 -(으)십니다", (e) => HON[e.ko] ? "→ 用特殊词：" + HON[e.ko] : attach(e.ko, "e:십니다")],
    ["否定", "안", (e) => isCop(e.ko) ? "✗ 「……이다」不用 안，说 " + e.ko.slice(0, -1) + "지 않아요" : e.ko === "있다" ? "✗「没有」说 없어요；「不待着」才说 안 있어요" : /^(알다|모르다|없다|이다|아니다)$/.test(e.ko) ? "✗ 不用 안（" + ({ 알다: "「不知道」= 모르다", 모르다: "本身已是否定", 없다: "本身已是否定", 이다: "否定 = 아니다", 아니다: "本身已是否定" })[e.ko] + "）" : /하다$/.test(e.ko) && !isAdj(e) && e.sep !== false && e.ko.length > 2 ? e.ko.slice(0, -2) + " 안 해요" : "안 " + attach(e.ko, "a:요")], ["否定", "-지 않아요", (e) => e.ko === "이다" ? "✗ 名词否定用 이/가 아니에요" : attach(e.ko, "c:지 않아요")], ["否定", "-지 못해요（不能）", (e) => isAdj(e) ? "✗ 形容词不表示能力" : attach(e.ko, "c:지 못해요")],
    ["进行", "-고 있어요", (e) => isAdj(e) ? "✗ 形容词是状态，没有「正在」" : /^(있다|없다|계시다|이다)$/.test(e.ko) ? "✗ 本身就是状态，不用 -고 있다" : attach(e.ko, "c:고 있어요")],
    ["意愿", "-고 싶어요", (e) => isAdj(e) ? "✗ 形容词不直接接；要说「想变得……」用 -아/어지고 싶어요" : attach(e.ko, "c:고 싶어요")], ["意愿", "-(으)ㄹ게요", (e) => isAdj(e) ? "✗ 形容词不能承诺" : attach(e.ko, "e:ㄹ게요")], ["意愿", "-(으)려고 해요", (e) => isAdj(e) ? "✗ 形容词没有意图" : attach(e.ko, "e:려고 해요")],
    ["能力", "-(으)ㄹ 수 있어요", (e) => attach(e.ko, "e:ㄹ 수 있어요") + (isAdj(e) ? "（形容词：表示「可能会」，不是能力）" : "")],
    ["允许", "-아/어도 돼요", (e) => attach(e.ko, "a:도 돼요") + (isAdj(e) ? "（形容词：「……也没关系」）" : "")], ["禁止", "-(으)면 안 돼요", (e) => attach(e.ko, "e:면 안 돼요") + (isAdj(e) ? "（形容词：「不可以太……」）" : "")], ["禁止", "-지 마세요", (e) => isAdj(e) ? "✗ 形容词不能命令" : attach(e.ko, "c:지 마세요")],
    ["义务", "-아/어야 해요", (e) => attach(e.ko, "a:야 해요")],
    ["条件", "-(으)면", (e) => attach(e.ko, "e:면")], ["原因", "-아/어서", (e) => attach(e.ko, "a:서")], ["原因", "-(으)니까", (e) => attach(e.ko, "e:니까")], ["原因", "-기 때문에", (e) => attach(e.ko, "c:기 때문에")],
    ["转折", "-지만", (e) => attach(e.ko, "c:지만")], ["转折", "-는데 / -(으)ㄴ데", (e) => isAdj(e) && !isExist(e.ko) || /^(이|아니)다$/.test(e.ko) ? attach(e.ko, "e:ㄴ데") : attach(e.ko, "c:는데")],
    ["请求", "-아/어 주세요", (e) => isAdj(e) ? "✗ 形容词不能请求" : /^(주다)$/.test(e.ko) ? "주세요" : e.ko === "돕다" ? "도와주세요" : attach(e.ko, "a: 주세요")], ["提议", "-(으)ㄹ까요?", (e) => attach(e.ko, "e:ㄹ까요?") + (isAdj(e) ? "（形容词：推测「会……吗」，不是提议）" : "")], ["提议", "-자（半语）", (e) => isAdj(e) ? "✗ 形容词不能提议" : attach(e.ko, "c:자")], ["提议", "-(으)ㅂ시다", (e) => isAdj(e) ? "✗ 形容词不能提议" : attach(e.ko, "e:ㅂ시다")],
    ["修饰名词", "现在", (e) => isAdj(e) && !isExist(e.ko) || /^(이|아니)다$/.test(e.ko) ? attach(e.ko, "e:ㄴ") : attach(e.ko, "c:는")], ["修饰名词", "过去", (e) => isAdj(e) || isExist(e.ko) ? attach(e.ko, "a:ㅆ던") : attach(e.ko, "e:ㄴ")], ["修饰名词", "将来", (e) => attach(e.ko, "e:ㄹ")],
    ["间接引用", "陈述 -다고 해요", (e) => /^(이|아니)다$/.test(e.ko) || isCop(e.ko) ? e.ko.slice(0, -1) + "라고 해요" : isAdj(e) || isExist(e.ko) ? attach(e.ko, "c:다고 해요") : attach(e.ko, "s:ㄴ다고 해요|는다고 해요")], ["间接引用", "疑问 -냐고 해요", (e) => attach(e.ko, "c:냐고 해요")], ["间接引用", "命令 -(으)라고 해요", (e) => isAdj(e) ? "✗ 形容词不能命令" : attach(e.ko, "e:라고 해요")], ["间接引用", "提议 -자고 해요", (e) => isAdj(e) ? "✗ 形容词不能提议" : attach(e.ko, "c:자고 해요")]
  ];
  /* 个别词的整类限制（说明原因，不生成不成立的形式） */
  const NOIMP = /^(있다|알다|모르다|없다|이다|아니다|되다|생기다|나다|들리다|보이다|늘다|줄다|떨어지다|느끼다|잘되다|안되다|마르다|깨지다|막히다|끊기다|열리다|닫히다|놀라다|바뀌다|쌓이다|남다|녹다|얼다|익다|시들다|상하다|퍼지다|부러지다|부서지다|쓰러지다|미끄러지다|벌어지다|쏟아지다|새다|흐르다|닿다|닮다|기울다|물들다|스며들다|비치다|존재하다|성립하다|잇따르다|떨리다|끌리다|질리다|뽑히다|부풀다|유행하다|망하다|눈에 띄다|충돌하다|밝혀지다|유발하다|데다|토하다|혼나다|빼앗기다)$|(되다|아지다|어지다|해지다)$/;
  const IMPN = /-지 마세요|-\(으\)ㄹ게요|-아\/어 주세요|-자（|ㅂ시다|命令|提议 -자고|-고 싶어요|-\(으\)려고/;
  function table(e) {
    if (!/다$/.test(e.ko) || !/^[动形]/.test(e.pos || "")) return null;
    if (/\s/.test(e.ko)) { const p = e.ko.split(" "), h = p.slice(0, -1).join(" ") + " "; const t = table({ ko: p[p.length - 1], pos: e.pos }); return t && Object.assign(t, { rows: t.rows.map(r => Object.assign({}, r, { form: r.ok ? (/^안 /.test(r.form) ? h + r.form : h + r.form) : r.form })) }); }
    const irr = irrOf(e.ko);
    const rows = G.map(([g, n, f]) => {
      let form = f(e); let ok = !/^[✗→]/.test(form);
      if (ok && NOIMP.test(e.ko) && !isAdj(e) && IMPN.test(n)) { if (e.ko === "있다" || e.ko === "되다" || e.ko === "알다") { /* 있을게요 / 되고 싶어요 / 알고 싶어요 成立 */ if (!(/-고 싶어요|려고/.test(n) || (e.ko === "있다" && /게요|-자|ㅂ시다|命令|주세요/.test(n)))) { form = "✗ 通常不用：这个词不是自己能控制的动作"; ok = false; } } else { form = "✗ 通常不用：表示自然发生或状态变化，主语不能自己控制，所以不说命令 / 承诺 / 请求"; ok = false; } }
      return { group: g, name: n, form, ok };
    });
    const b = last(e.ko.slice(0, -2) + e.ko.slice(-2, -1));
    const note = ({ ㄷ: "ㄷ 不规则：后面接元音（-아/어、-(으)）时 ㄷ → ㄹ", ㅂ: "ㅂ 不规则：接元音时 ㅂ → 우（只有 돕다、곱다 接 -아 时变 와）", ㅅ: "ㅅ 不规则：接元音时 ㅅ 脱落，而且不再缩约（지어요，不是 져요）", 르: "르 不规则：接 -아/어 时变成 ㄹ라 / ㄹ러", ㅎ: "ㅎ 不规则：接元音时 ㅎ 脱落，-아/어 → ㅐ（어때요、빨개요）", 러: "러 不规则：-어 变成 -러（푸르러요）" })[irr]
      || (isCop(e.ko) ? "按 이다 变化：现在 이에요，过去 이었어요，引用 이라고" : /하다$/.test(e.ko) ? "하다 → 해（하 + 여 → 해）" : b && b.t === T.ㄹ ? "ㄹ 脱落：在 ㄴ、ㅂ、ㅅ 前面去掉 ㄹ（만듭니다、만드는、만드세요），-(으) 系列不加 으" : b && !b.t && b.v === V.ㅡ ? "ㅡ 脱落：接 -아/어 时去掉 ㅡ" : "规则变化");
    return { stem: e.ko.slice(0, -1), irr, note, rows, hon: HON[e.ko] || "", humble: HUMBLE[e.ko] || "", adj: isAdj(e) };
  }
  window.kjConjTable = table;
  window.kjHonOf = (ko) => HON[ko] || ""; window.kjHumbleOf = (ko) => HUMBLE[ko] || "";
  window.kjAoBase = (ko) => aoBase(ko.slice(0, -1), irrOf(ko), ko);

  /* ---------- 语尾表（反查用）：类型 | 形式 | 说明 | 标签（时态 / 句尾语体 / 用于） ---------- */
  const EN = [];
  const E = (t, forms, zh, tag, only) => forms.split(" ").forEach(f => EN.push({ t, f: f.replace(/_/g, " "), zh, tag: tag || "", only: only || "" }));
  E("a", "요 요.", "해요体：日常礼貌语尾（陈述 / 疑问看语调）", "해요体");
  E("a", "∅", "半语语尾，或连接后面的辅助动词（-아/어 ～）", "半语 / 连接");
  E("s", "ㅂ니다|습니다", "正式体陈述（합쇼体）", "합쇼体"); E("s", "ㅂ니까|습니까", "正式体疑问（합쇼体）", "합쇼体");
  E("s", "ㄴ다|는다", "书面 / 自言自语的陈述（해라体），动词现在", "书面体", "动"); E("c", "다", "书面体陈述（形容词 / 过去），或词典形", "书面体");
  E("e", "십시오", "正式请求 / 命令", "합쇼体", "动"); E("e", "ㅂ시다", "提议（咱们……吧），对上级不用", "提议", "动");
  E("c", "자", "半语提议（……吧）", "半语", "动"); E("c", "자고", "转述提议：说一起……", "", "动"); E("c", "네요 네", "发现、感叹（……呢）", "感叹"); E("c", "군요 구나 군", "刚知道的感叹", "感叹"); E("c", "는군요 는구나 는군", "刚知道的感叹（动词）", "感叹", "动");
  E("c", "지요 죠 지", "确认（……吧 / 对吧）", "确认"); E("c", "고", "并列 / 先后（……然后、而且）", ""); E("c", "고요 고서", "补充说明 / 先做完再……", ""); E("c", "거나", "或者", ""); E("c", "지만 지만요", "转折（但是）", "");
  E("c", "는데 는데요 는데도", "铺垫背景 / 转折（动词、있다/없다、-겠-/-었- 后）", ""); E("e", "ㄴ데 ㄴ데요 ㄴ데도", "铺垫背景 / 转折（形容词、이다 后）", "", "形"); E("c", "은데 은데요", "铺垫背景 / 转折（있다/없다 以外的形容词）", "", "_");
  E("c", "는", "修饰后面的名词（动词现在：正在 / 平时……的）", "冠形", "动"); E("e", "ㄴ", "修饰后面的名词（动词 = 已经……的；形容词 = ……的）", "冠形"); E("e", "ㄹ", "修饰后面的名词（将要 / 可能……的）", "冠形"); E("c", "던", "修饰名词（回想过去、未完成）", "冠形");
  E("e", "면 면은", "条件：如果……", ""); E("e", "니까 니까요 니", "原因 / 发现（因为……、一……才发现）", ""); E("a", "서 서요", "原因，或先后（做完带着结果再……）", ""); E("e", "므로", "书面原因（由于）", "书面"); E("e", "며 면서 면서도", "同时 / 并列（一边……一边、既……又）", ""); E("e", "러", "移动的目的（去 / 来做……）", "", "动"); E("e", "려고 려고요 려는 려면 려다가 려다", "打算……", "", "动"); E("e", "고자", "", "", "_");
  E("c", "고자", "书面目的（为了……）", "书面", "动"); E("c", "도록", "目标 / 程度（使……、以便……）", ""); E("c", "게 게요", "……地 / 使得……", ""); E("a", "도 도요", "让步：即使……也", ""); E("a", "야 야만 야지 야지요 야죠", "必须（只有……才 / 应该……）", ""); E("a", "라", "半语 / 书面命令", "半语", "动"); E("a", "줘 줘요", "帮我……", "", "_");
  E("c", "기 기가 기는 기도 기를 기만 기에 기에는 기로 기까지 기보다 기보다는 기와 기부터", "把动作变成名词（……这件事）", "名词化"); E("e", "ㅁ ㅁ을 ㅁ이 ㅁ은 ㅁ에 ㅁ으로 ㅁ과", "书面名词化（……这一事实 / 简洁记录体）", "名词化");
  E("e", "ㄹ게요 ㄹ게", "说话人承诺（我来……）", "承诺", "动"); E("e", "ㄹ까요 ㄹ까 ㄹ까봐", "询问意见 / 推测（……好吗、会……吗）", ""); E("e", "ㄹ래요 ㄹ래", "口语意愿（要……吗 / 我要……）", "", "动"); E("e", "ㄹ지 ㄹ지도 ㄹ지는 ㄹ지를", "是否 / 会不会（不确定）", ""); E("c", "는지 는지도 는지는 는지를 는지요", "间接疑问（……是否、怎样）", ""); E("e", "ㄴ지 ㄴ지도 ㄴ지는 ㄴ지를", "间接疑问（形容词）／动词 = 自从……以来", ""); E("e", "ㄹ수록", "越……越……", ""); E("e", "ㄹ걸요 ㄹ걸", "推测 / 后悔（早知道……就好了）", ""); E("e", "ㄹ뿐더러 ㄹ지라도", "书面递进 / 让步", "书面"); E("e", "ㄴ들", "书面让步", "书面");
  E("c", "거든요 거든", "说明对方不知道的理由（因为……嘛）", ""); E("c", "잖아요 잖아", "提醒对方已知的事（不是……嘛）", ""); E("c", "더라고요 더라고 더라", "回想自己亲身见闻（……呢、……来着）", ""); E("c", "더라도", "即使……也", ""); E("c", "더니 더니만", "观察到的前后变化 / 对比", ""); E("c", "다가 다가도", "动作中途转换（……着……着就）", ""); E("c", "자마자", "一……就……", "", "动"); E("c", "느라 느라고", "因为忙着做……（负面结果）", "", "动"); E("c", "든지 든 든가", "无论 / 或者", ""); E("c", "기에 길래", "因为（看到……所以）", ""); E("c", "되", "……，但是（附条件）", "书面"); E("c", "듯이 듯", "像……一样", ""); E("c", "나요 나", "柔和的疑问（……吗）", "疑问"); E("e", "ㄴ가요 ㄴ가", "柔和的疑问（形容词 / 名词）", "疑问"); E("c", "는가 는가요", "书面疑问", "疑问"); E("c", "니 냐", "半语疑问", "半语"); E("c", "냐고 냐는", "转述疑问：问……", ""); E("e", "라고 라는 라며", "转述命令：叫……做", "", "动"); E("e", "라", "命令（书面）", "", "_");
  E("s", "ㄴ다고|는다고", "转述陈述：说……", "引用", "动"); E("s", "ㄴ다는|는다는", "说……的（引用修饰名词）", "引用", "动"); E("s", "ㄴ다면|는다면", "假设：如果真的……", "", "动"); E("s", "ㄴ다며|는다며", "一边说……一边；听说……来着？", "引用", "动"); E("s", "ㄴ대요|는대요", "听说……（转述陈述，口语）", "引用", "动"); E("s", "ㄴ대|는대", "听说……（半语）", "引用", "动"); E("c", "다고 다는 다며 다면 대요 대 다고요 다던데", "转述 / 假设（形容词、过去、있다/없다 后）", "引用"); E("e", "래요 래", "转述命令 / 「是……」（口语）", "引用"); E("c", "재요 재", "转述提议（说一起……吧）", "引用", "动");
  E("c", "지는 지도 지를 질", "接否定（不……）", "", "_2"); E("c", "거니와 건만 건대", "书面连接", "书面"); E("c", "나마 으나", "", "", "_"); E("e", "나", "书面转折（但）", "书面"); E("e", "나마", "虽说……（也算）", "书面"); E("c", "는다는", "", "", "_"); E("c", "답니다 단다", "告诉对方一个事实", ""); E("c", "더라면 던데 던데요 던가요 던가", "回想 / 与事实相反的假设", "");
  E("e", "ㄴ지라 ㄴ바", "书面原因 / 背景", "书面"); E("c", "는바", "书面背景", "书面"); E("e", "ㅂ니다만", "", "", "_"); E("s", "ㅂ니다만|습니다만", "正式转折（……不过）", "합쇼体"); E("e", "십시다", "", "", "_"); E("c", "구요", "-고요 的口语发音", "口语"); E("e", "세요", "", "", "_");
  const END = new Map();
  EN.filter(x => x.only !== "_").forEach(x => {
    const reg = (type, f) => { const k = type + ":" + f; const a = END.get(k) || []; a.push(x); END.set(k, a); };
    const jam = (f) => f === "∅" ? "" : JT[f[0]] ? JT[f[0]] + nfd(f.slice(1)) : nfd(f);
    if (x.t === "s") { const [v, c] = x.f.split("|"); reg("V", jam(v)); reg("C", jam(c)); } else reg(x.t, jam(x.f));
  });
  /* 词干索引 */
  let IDX = null;
  function verbs() { const db = window.kjVocabDB ? window.kjVocabDB() : []; const m = new Map(); db.forEach(e => { if (/^[动形]/.test(e.pos || "") && /다$/.test(e.ko)) { const w = e.ko.split(" ").pop(); if (!/\s/.test(e.ko)) { const k = w + "|" + e.pos[0]; const irr = e.id === "이르다#2" ? "러" : e.id === "묻다#2" ? "" : irrOf(w); const kk = k + irr; const c2 = m.get(kk); if (!c2) m.set(kk, { ko: w, pos: e.pos, zh: e.zh, id: e.id, irr }); else if (!c2.zh.includes(e.zh)) c2.zh += " ／ " + e.zh; } } });
    (window.KJ_AUXWORDS || []).forEach(e => { const k = e.ko + "|" + e.pos[0] + irrOf(e.ko); if (!m.has(k)) m.set(k, Object.assign({ irr: irrOf(e.ko) }, e)); });
    /* 同形异义：묻다（问，ㄷ 不规则）/ 묻다（埋、沾，规则）；걷다（走）/ 걷다（卷起、收，规则）；이르다（早 / 到达） */
    [{ ko: "걷다", pos: "动", zh: "卷起、收起", irr: "", id: "걷다#2" }, { ko: "굽다", pos: "形", zh: "弯曲（规则）", irr: "", id: "굽다#2" }].forEach((e, i) => m.set(e.ko + "|x" + i, e));
    const bw = db.find(e => e.id === "뵙다"); if (bw) m.set("뵙다|뵈", { ko: "뵈다", base: "뵙다", pos: "动", zh: bw.zh, irr: "", id: "뵙다" });
    return [...m.values()]; }
  function buildIdx() {
    if (IDX) return IDX; IDX = new Map();
    const put = (s, type, v, st) => { const k = nfd(s); const a = IDX.get(k) || []; a.push({ type, v, st }); IDX.set(k, a); };
    const states = (v, stem, irr, ko, st, depth) => {
      const b = last(stem); if (!b) return;
      put(stem, "c", v, st); if (b.t === T.ㄹ) put(dropL(stem), "cL", v, st);
      if (!b.t) put(stem, "V", v, st); else if (b.t === T.ㄹ) put(dropL(stem), "V", v, st); else put(stem, "C", v, st);
      const e = eBase(stem, irr); if (e.eu) put(e.s + "으", "e", v, st); else { put(e.s, "e", v, st); if (e.rieul) put(dropL(e.s), "eL", v, st); }
      const past = /past/.test(st);
      if (!past || depth < 9) {
        if (depth === 0 && /[되하]$/.test(stem) || depth === 1 && /시$/.test(stem)) { const full = stem + (/하$/.test(stem) ? "여" : "어"); put(full, "a", v, st); if (depth === 0) { put(full + (""), "a", v, st); states(v, join(full, "ㅆ"), "", stem + "었다", "past", 2); } }
        const a = /(았|었|였|했|겠|ㅆ)$/.test(stem) || b.t === T.ㅆ && depth > 0 ? stem + "어" : aoBase(stem, irr, ko); put(a, "a", v, st);
        if (/시$/.test(stem) && (/hon/.test(st) || depth === 0 && /^(계시|드시|주무시|잡수시|돌아가시|편찮으시|말씀하시)$/.test(stem))) put(stem.slice(0, -1) + "세", "sey", v, st);
        if (depth === 0 && !/시다$/.test(v.ko)) states(v, e.eu ? e.s + "으시" : dropL(e.s) + "시", "", "시다", "hon", 1);
        if (!past && !/will/.test(st)) { const p = join(a, "ㅆ"); states(v, p, "", p + "다", (st + " past").trim(), 2); states(v, stem + "겠", "", stem + "겠다", (st + " will").trim(), 2); }
        else if (past && !/wil|dbl/.test(st)) { states(v, stem + "겠", "", stem + "겠다", st + " will", 3); states(v, stem + "었", "", stem + "었다", st + " dbl", 3); }
      }
    };
    verbs().forEach(v => states(v, v.ko.slice(0, -1), v.irr, v.ko, "", 0));
    return IDX;
  }
  window.kjMorphReset = () => { IDX = null; NIDX = null; CACHE.clear(); };
  const LDROP = new Set(["ᆫ", "ᆯ", "ᆸ", "ᄂ", "ᄉ"]);
  const allow = (v, x, st) => {
    const adj = /^形/.test(v.pos), exist = /(있|없|계시)다$/.test(v.ko);
    const stated = /past|will/.test(st);
    if (x.only === "动" && ((adj && !exist) || (stated && !/^(는데|는지)/.test(x.f)))) return false;
    if (x.only === "形" && !adj) return false;
    if (x.f === "는" && stated) return false;
    if (/^(는데|는지|는군|는가)/.test(x.f) && adj && !exist && !stated) return false;
    if (x.t === "e" && /^ㄴ(지|가)/.test(x.f) && !adj && x.f.startsWith("ㄴ가")) return false;
    if (x.t === "c" && /^다(고|는|며|면|던데)?|^대요?$/.test(x.f) && !/^다가/.test(x.f) && !adj && !exist && !stated && x.f !== "다") return false;
    if (/^(ㄴ|ㄹ|ㅁ|ㅂ)/.test(x.f) && x.t === "e" && stated && x.f === "ㄴ") return false;
    return true;
  };
  /* 助词（附在名词后），受收音限制 */
  const P = [["은", "话题 / 对比（有收音）", 1], ["는", "话题 / 对比（无收音）", 0], ["이", "主语（有收音）", 1], ["가", "主语（无收音）", 0], ["을", "宾语（有收音）", 1], ["를", "宾语（无收音）", 0], ["과", "和（有收音）", 1], ["와", "和（无收音）", 0], ["으로", "方向 / 手段 / 作为（有收音）", 2], ["로", "方向 / 手段 / 作为（无收音或 ㄹ）", 3], ["에", "时间 / 地点 / 到达点"], ["에서", "动作发生的地点 / 起点"], ["에게", "给、对（人，书面）"], ["한테", "给、对（人，口语）"], ["께", "给、对（尊敬）"], ["께서", "主语（尊敬）"], ["에게서", "从（人）"], ["한테서", "从（人，口语）"], ["의", "的"], ["도", "也"], ["만", "只"], ["까지", "到……为止、甚至"], ["부터", "从……开始"], ["보다", "比"], ["처럼", "像……一样"], ["같이", "像……一样"], ["마다", "每"], ["밖에", "只有（后接否定）"], ["조차", "连……都（负面）"], ["마저", "连最后的……也"], ["이나", "或者 / 多达（有收音）", 1], ["나", "或者 / 多达（无收音）", 0], ["이랑", "和（口语，有收音）", 1], ["랑", "和（口语，无收音）", 0], ["하고", "和（口语）"], ["이라고", "叫做 / 引用（有收音）", 1], ["라고", "叫做 / 引用（无收音）", 0], ["이라는", "叫做……的（有收音）", 1], ["라는", "叫做……的（无收音）", 0], ["이라도", "哪怕是（有收音）", 1], ["라도", "哪怕是（无收音）", 0], ["이란", "所谓……（有收音）", 1], ["란", "所谓……（无收音）", 0], ["으로서", "作为（身份，有收音）", 2], ["로서", "作为（身份）", 3], ["으로써", "用（手段，有收音）", 2], ["로써", "用（手段）", 3], ["만큼", "像……那么、程度"], ["대로", "按照"], ["뿐", "只有"], ["씩", "每次、各"], ["쯤", "大约"], ["정도", "左右"], ["들", "们、复数"], ["님", "尊称"], ["이야", "是（半语，有收音）", 1], ["야", "是（半语，无收音）", 0], ["이든", "无论（有收音）", 1], ["든", "无论（无收音）", 0], ["요", "礼貌助词 요（接在短回答后）"]];
  const P2 = [["에", "는"], ["에", "도"], ["에", "만"], ["에서", "는"], ["에서", "도"], ["에서", "만"], ["에서", "의"], ["으로", "는"], ["로", "는"], ["으로", "도"], ["로", "도"], ["으로", "의"], ["로", "의"], ["에게", "는"], ["에게", "도"], ["한테", "는"], ["한테", "도"], ["께", "는"], ["께", "도"], ["께서", "는"], ["께서", "도"], ["까지", "는"], ["까지", "도"], ["까지", "의"], ["까지", "만"], ["부터", "는"], ["부터", "의"], ["만", "이"], ["만", "을"], ["만", "으로"], ["만", "으로는"], ["만", "은"], ["만", "의"], ["과", "의"], ["와", "의"], ["과", "는"], ["와", "는"], ["과", "도"], ["와", "도"], ["보다", "는"], ["보다", "도"], ["들", "이"], ["들", "은"], ["들", "을"], ["들", "의"], ["들", "에게"], ["들", "과"], ["들", "도"], ["들", "이나"], ["뿐", "만"], ["님", "이"], ["님", "은"], ["님", "을"], ["님", "께"], ["님", "께서"], ["님", "께서는"], ["님", "과"], ["님", "도"], ["님", "한테"], ["님", "의"], ["마다", "의"], ["씩", "은"], ["쯤", "에"], ["정도", "는"], ["정도", "의"], ["정도", "로"], ["대로", "의"], ["만큼", "은"], ["만큼", "의"], ["처럼", "은"], ["같이", "는"], ["에서", "부터"], ["으로", "부터"], ["로", "부터"], ["으로", "만"], ["로", "만"], ["이라고", "는"], ["라고", "는"], ["이라고", "도"], ["에게", "만"]];
  const Pm = new Map(P.map(x => [x[0], x]));
  const PALL = P.map(x => ({ s: x[0], parts: [x], c: x[2] })).concat(P2.map(([a, b]) => { const A = Pm.get(a), rest = Pm.get(b) || [b, "话题 / 助词叠加"]; return { s: a + b, parts: [A, rest], c: A[2] }; }));
  const batOk = (n, c) => { if (c === undefined) return true; const b = last(n); if (!b) return true; if (c === 1) return !!b.t; if (c === 0) return !b.t; if (c === 2) return !!b.t && b.t !== T.ㄹ; return !b.t || b.t === T.ㄹ; };
  const COP = [["이에요", 1], ["예요", 0], ["입니다"], ["입니까"], ["이었어요", 1], ["였어요", 0], ["이었습니다", 1], ["였습니다", 0], ["이다", 1], ["다", 0], ["이고", 1], ["고", 0], ["이고요", 1], ["고요", 0], ["인데"], ["인데요"], ["인"], ["일"], ["이면", 1], ["면", 0], ["이라서", 1], ["라서", 0], ["이니까", 1], ["니까", 0], ["이지만", 1], ["지만", 0], ["이죠", 1], ["죠", 0], ["이지요", 1], ["지요", 0], ["이네요", 1], ["네요", 0], ["이세요", 1], ["세요", 0], ["이십니다", 1], ["십니다", 0], ["이신", 1], ["신", 0], ["이며", 1], ["며", 0], ["이었다", 1], ["였다", 0], ["이라면", 1], ["라면", 0], ["이거든요", 1], ["거든요", 0], ["이잖아요", 1], ["잖아요", 0], ["인가요"], ["인지"], ["일까요"], ["임을"], ["이래요", 1], ["래요", 0], ["이므로", 1], ["므로", 0], ["이자", 1], ["이었던", 1], ["였던", 0], ["이라"], ["라", 0], ["이었는데", 1], ["였는데", 0], ["이겠네요", 1], ["겠네요", 0], ["이시죠", 1], ["시죠", 0], ["이기", 1], ["이기도", 1], ["인가"]];
  let NIDX = null;
  function nouns() { if (NIDX) return NIDX; NIDX = new Map(); const put = (e) => { const k = e.ko.trim(); if (/\s/.test(k)) return; const a = NIDX.get(k) || []; a.push(e); NIDX.set(k, a); };
    (window.kjVocabDB ? window.kjVocabDB() : []).forEach(e => { if (e.pos && !/^[动形]/.test(e.pos)) put(e); }); (window.KJ_FUNCWORDS || []).forEach(put);
    (window.kjVocabDB ? window.kjVocabDB() : []).forEach(e => { const m = /^([\uac00-\ud7a3]{2,})(하다|되다)$/.exec(e.ko); if (m && /^动/.test(e.pos) && !NIDX.has(m[1]) && !/해지|깜빡|수고$/.test(m[1])) put({ id: m[1], ko: m[1], pos: "名", zh: e.zh + "（名词）" }); });
    return NIDX; }
  const CACHE = new Map();
  /* 分析一个语节，返回全部候选：[{base,pos,zh,parts:[{t,zh}],form,tag,st}] */
  function analyse(word) {
    const w = word.replace(/^[\s"'“”‘’「『(（\[<《·]+|[\s"'“”‘’」』)）\]>》.,!?~…:;·]+$/g, ""); if (!w) return [];
    if (CACHE.has(w)) return CACHE.get(w);
    const out = [], N = nouns(), seen = new Set();
    const push = (o) => { const k = o.id + "|" + o.pos + "|" + o.parts.map(p => p.t).join("+"); if (!seen.has(k)) { seen.add(k); out.push(o); } };
    const nounHit = (n, parts, tag) => { (N.get(n) || []).forEach(e => { if (parts.length && (/^冠/.test(e.pos) || /^(副|感|连)/.test(e.pos) && !/^(은|는|도|만|요)$/.test(parts[0].t))) return; push({ id: e.id || e.ko, base: e.ko, pos: e.pos, zh: e.zh, parts, tag: tag || "" }); }); };
    nounHit(w, []);
    PALL.forEach(p => { if (w.length > p.s.length && w.endsWith(p.s)) { const n = w.slice(0, -p.s.length); if (batOk(n, p.c)) nounHit(n, p.parts.map(x => ({ t: x[0], zh: x[1] }))); } });
    COP.forEach(([c, b]) => { if (w.length > c.length && w.endsWith(c)) { const n = w.slice(0, -c.length); if (batOk(n, b)) { const tag = /니다|니까$|습/.test(c) && !/^이?니까$/.test(c) ? "합쇼体" : /요$/.test(c) ? "해요体" : ""; nounHit(n, [{ t: c, zh: "이다「是」的变化：" + (/였|었/.test(c) ? "过去" : "") + ({ 인: "修饰名词", 일: "推测 / 修饰名词", 인데: "铺垫 / 转折", 이고: "并列", 고: "并列", 이라서: "原因", 라서: "原因", 이면: "条件", 면: "条件" }[c] || "名词谓语") }], tag); } } });
    const dg = /^([0-9][0-9,.~]*)(시간|주간|년간|일간|개월간|분간|개월|호선|년|월|일|시|분|초|주|명|개|원|번|회|층|세|살|건|차|점|배|호|조|장|쪽|인|억|만|천|%|km|kg|cm|만 원|퍼센트|단계|가지|페이지|번째|학년|박스|부|대|팀|위|차례)?(대|간|째|쯤|경|당|여|씩|내|부터|까지|마다)?(.*)$/.exec(w);
    if (dg) { const rest = dg[4], pm = PALL.find(p => p.s === rest) , cm = COP.find(x => x[0] === rest); if (!rest || pm || cm) push({ id: dg[1] + (dg[2] || ""), base: dg[1] + (dg[2] || ""), pos: "数", zh: dg[1] + ({ 년: "年", 월: "月", 일: "日 / 天", 시: "点", 분: "分", 초: "秒", 주: "周", 개월: "个月", 명: "人", 개: "个", 원: "韩元", 번: "次 / 号", 회: "次 / 届", 층: "楼", 세: "岁", 살: "岁", 건: "件", 차: "第…次", 점: "分", 배: "倍", 퍼센트: "%", 호선: "号线", 개월간: "个月（期间）", 분간: "分钟（期间）", 시간: "小时", 주간: "周（期间）", 년간: "年（期间）", 일간: "天（期间）", 번째: "第…个", "%": "%", 쪽: "页", 인: "人", 만: "万", 억: "亿", 조: "兆 / 条", 장: "张", 호: "号" }[dg[2]] || dg[2] || ""), parts: (dg[3] ? [{ t: dg[3], zh: { 대: "……多 / 年代", 간: "期间", 째: "第 / 持续", 쯤: "大约", 경: "左右", 당: "每", 여: "多", 씩: "各、每次", 내: "以内", 부터: "从", 까지: "到", 마다: "每" }[dg[3]] }] : []).concat(pm ? pm.parts.map(x => ({ t: x[0], zh: x[1] })) : cm ? [{ t: rest, zh: "이다「是」的变化" }] : []), tag: "" }); }
    const ANI = { 아니에요: "해요体", 아니예요: "", 아니라: "转折：不是……而是", 아니라고: "转述：说不是……", 아니라면: "如果不是……", 아니야: "半语", 아니죠: "确认：不是……吧", 아니었어요: "过去", 아니었다: "过去，书面", 아니면: "如果不是；或者" }; if (w in ANI && ANI[w]) push({ id: "아니다", base: "아니다", pos: "形", zh: "不是", parts: [{ t: w.slice(2), zh: ANI[w] }], tag: /요$/.test(w) ? "해요体" : "" });
    const idx = buildIdx(), d = nfd(w);
    for (let i = 1; i <= d.length; i++) {
      const hits = idx.get(d.slice(0, i)); if (!hits) continue; const r = d.slice(i);
      hits.forEach(h => {
        if (h.type === "sey") { if (r === nfd("요") || r === "") push(mk(h, { f: r ? "세요" : "세", zh: "尊敬主语 / 礼貌请求（-(으)세요）", tag: "해요体" })); return; }
        const types = h.type === "cL" ? ["c"] : h.type === "eL" ? ["e"] : [h.type];
        types.forEach(t => (END.get(t + ":" + r) || []).forEach(x => {
          if (!allow(h.v, x, h.st)) return;
          if (h.type === "cL" && !(r[0] === "\u1102")) return;
          if (h.type === "eL" && !LDROP.has(r[0])) return;
          if (h.type === "e" && LDROP.has(r[0]) && /[\u11af]$/.test(d.slice(0, i))) return;
          if (h.type === "c" && r[0] === "\u1102" && /\u11af$/.test(d.slice(0, i))) return;
          if (x.t === "c" && /^[\u11a8-\u11ff]/.test(r)) return;
          push(mk(h, x));
        }));
      });
    }
    const cp = /^(.+이)(에요|야|라고|라서|라는|라면)$/.exec(w); if (cp && isCop(cp[1] + "다")) verbs().filter(v => v.ko === cp[1] + "다").forEach(v => push({ id: v.id, base: v.ko, pos: v.pos, zh: v.zh, irr: "", parts: [{ t: "-" + cp[2], zh: { 에요: "이다 的礼貌体（……이에요）", 야: "이다 的半语（……이야）", 라고: "转述：说是……", 라서: "原因：因为是……", 라는: "说是……的", 라면: "如果是……" }[cp[2]] }], tag: { 에요: "해요体", 야: "半语" }[cp[2]] || "", st: "" }));
    if (!out.length) { /* 汉字词名词 + 하다 / 되다 / 시키다：规则派生 */
      for (let i = 2; i < w.length; i++) { const n = w.slice(0, i), hit = (N.get(n) || []).find(e => /^名/.test(e.pos)); if (!hit) continue; const rest = w.slice(i), an = analyse(rest).filter(a => /^(하다|되다|시키다|받다|당하다)$/.test(a.base) && /^动/.test(a.pos)); an.forEach(a => push(Object.assign({}, a, { id: n + a.base, base: n + a.base, zh: hit.zh + " ＋ " + ({ 하다: "하다（做）", 되다: "되다（被、变得）", 시키다: "시키다（使、让）", 받다: "받다（受到）", 당하다: "당하다（遭受）" }[a.base]) }))); }
    }
    if (!out.length && w.length > 2 && /요$/.test(w)) { /* 省略句：名词 + 助词 + 요、-(으)면요 等，요 只表示礼貌 */
      const base = w.slice(0, -1), cut = /이$/.test(base) ? [base, base.slice(0, -1)] : [base];
      analyse(base).filter(a => a.parts.length && !/^(아\/어|-아\/어)$/.test(a.parts[a.parts.length - 1].t)).forEach(a => push(Object.assign({}, a, { parts: a.parts.concat([{ t: "요", zh: "省略后半句时表示礼貌" }]), tag: "해요体" })));
      if (!out.length) cut.slice(1).forEach(n => nounHit(n, [{ t: "이요", zh: "简短回答时表示礼貌（有收音）" }], "해요体"));
      if (!out.length) nounHit(base, [{ t: "요", zh: "简短回答时表示礼貌" }], "해요体");
    }
    CACHE.set(w, out); return out;
  }
  function mk(h, x) {
    const parts = []; if (/hon/.test(h.st)) parts.push({ t: "-(으)시-", zh: "尊敬主语" }); if (/past/.test(h.st)) parts.push({ t: "-았/었-", zh: "过去" }); if (/dbl/.test(h.st)) parts.push({ t: "-었-", zh: "更早的过去 / 与现在断开" }); if (/will/.test(h.st)) parts.push({ t: "-겠-", zh: "意愿 / 推测 / 委婉" });
    parts.push({ t: x.f === "∅" ? (x.t === "a" ? "-아/어" : "-") : "-" + (x.t === "a" ? "아/어" : x.t === "e" ? "(으)" : "") + x.f.replace("|", "/"), zh: x.zh });
    return { id: h.v.id || h.v.ko, base: h.v.base || h.v.ko, pos: h.v.pos, zh: h.v.zh, irr: h.v.irr, parts, tag: x.tag, st: h.st };
  }
  window.kjAnalyse = analyse;
  /* 反查原形：合并同一原形的不同分析 */
  window.kjLemmas = (word) => { const m = new Map(); analyse(word).forEach(a => { const k = a.base + "|" + a.pos + "|" + (a.irr || "") + "|" + a.zh; if (!m.has(k)) m.set(k, Object.assign({ forms: [] }, a)); m.get(k).forms.push(a.parts); }); return [...m.values()]; };

  /* ---------- 标准发音（按《标准发音法》的主要规则推导） ---------- */
  window.kjPron = function (text) {
    if (window.KJ_PRON_EXC && window.KJ_PRON_EXC[text]) return window.KJ_PRON_EXC[text];
    const K = text.split(/(\s+)/), P = K.map(tok => /[\uac00-\ud7a3]/.test(tok) ? pron1(tok) : tok);
    /* 标准发音法第 27 条：-(으)ㄹ 后面的 ㄱ、ㄷ、ㅅ、ㅈ 读紧音 —— 갈 수 [갈 쑤]、할 거예요 [할 꺼예요]、할게요 [할께요] */
    const isL = t => /[\uac00-\ud7a3]$/.test(t) && (t.charCodeAt(t.length - 1) - 0xac00) % 28 === 8 && analyse(t).some(a => /^[动形]/.test(a.pos) && (a.parts[a.parts.length - 1] || {}).t === "-(으)ㄹ");
    K.forEach((t, i) => { if (i > 1 && /^(수|거|것|건|게|걸|줄|데|바|적|정도)/.test(t) && isL(K[i - 2])) P[i] = tense(P[i], 0);
      const g = /^(.+)(게|게요)[^\uac00-\ud7a3]*$/.exec(t); if (g && (g[1].charCodeAt(g[1].length - 1) - 0xac00) % 28 === 8 && analyse(g[1] + g[2]).some(a => /^-\(으\)ㄹ게/.test((a.parts[a.parts.length - 1] || {}).t || ""))) P[i] = P[i].replace(/게(요?[^\uac00-\ud7a3]*)$/, "께$1"); });
    return P.join("");
  };
  function tense(s, k) { const n = s.charCodeAt(k) - 0xac00, l = Math.floor(n / 588), to = { 0: 1, 3: 4, 9: 10, 12: 13 }[l]; return to === undefined ? s : s.slice(0, k) + String.fromCharCode(0xac00 + to * 588 + n % 588) + s.slice(k + 1); }
  function pron1(w) {
    if (window.KJ_PRON_EXC && window.KJ_PRON_EXC[w]) return window.KJ_PRON_EXC[w];
    const S = [...w].map(c => last(c) || c); const LI = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ".split(""), TI = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
    const REP = { ㄲ: "ㄱ", ㅋ: "ㄱ", ㄳ: "ㄱ", ㄺ: "ㄱ", ㅅ: "ㄷ", ㅆ: "ㄷ", ㅈ: "ㄷ", ㅊ: "ㄷ", ㅌ: "ㄷ", ㅎ: "ㄷ", ㅍ: "ㅂ", ㅄ: "ㅂ", ㄿ: "ㅂ", ㄼ: "ㄹ", ㄽ: "ㄹ", ㄾ: "ㄹ", ㄵ: "ㄴ", ㄻ: "ㅁ", ㄶ: "ㄴ", ㅀ: "ㄹ" };
    const SPL = { ㄳ: ["ㄱ", "ㅆ"], ㄵ: ["ㄴ", "ㅈ"], ㄺ: ["ㄹ", "ㄱ"], ㄻ: ["ㄹ", "ㅁ"], ㄼ: ["ㄹ", "ㅂ"], ㄽ: ["ㄹ", "ㅆ"], ㄾ: ["ㄹ", "ㅌ"], ㄿ: ["ㄹ", "ㅍ"], ㅄ: ["ㅂ", "ㅆ"], ㄶ: ["ㄴ", ""], ㅀ: ["ㄹ", ""] };
    const ASP = { ㄱ: "ㅋ", ㄷ: "ㅌ", ㅂ: "ㅍ", ㅈ: "ㅊ" }, TEN = { ㄱ: "ㄲ", ㄷ: "ㄸ", ㅂ: "ㅃ", ㅅ: "ㅆ", ㅈ: "ㅉ" };
    const a = S.map(x => typeof x === "string" ? x : { l: LI[x.l], v: x.v, t: TI[x.t] });
    for (let i = 0; i < a.length; i++) {
      const c = a[i]; if (typeof c === "string") continue; const n = a[i + 1]; let t = c.t;
      if (!n || typeof n === "string") { c.t = t ? (REP[t] || t) : ""; continue; }
      if (!t) continue;
      if (n.l === "ㅇ") {
        if (t === "ㅇ") continue; if (t === "ㅎ") { c.t = ""; continue; }
        if (SPL[t]) { c.t = SPL[t][0]; if (SPL[t][1]) n.l = SPL[t][1]; else { n.l = c.t; c.t = ""; } }
        else { c.t = ""; n.l = t; }
        if (n.v === V.ㅣ) { if (n.l === "ㄷ") n.l = "ㅈ"; if (n.l === "ㅌ") n.l = "ㅊ"; }
        continue;
      }
      if (/[ㅎㄶㅀ]/.test(t)) { const r = t === "ㅎ" ? "" : SPL[t][0]; if (ASP[n.l]) { n.l = ASP[n.l]; c.t = r; continue; } if (n.l === "ㅅ") { n.l = "ㅆ"; c.t = r; continue; } if (n.l === "ㄴ") { c.t = r || "ㄴ"; if (r === "ㄹ") n.l = "ㄹ"; continue; } c.t = r || "ㄷ"; t = c.t; if (!t) continue; }
      if (n.l === "ㅎ") { const full = t; let r = REP[t] || t; if (SPL[t] && ASP[SPL[t][1]]) { c.t = SPL[t][0]; n.l = ASP[SPL[t][1]]; continue; } if (full === "ㅈ") { c.t = ""; n.l = "ㅊ"; continue; } if (full === "ㄷ" && n.v === V.ㅣ) { c.t = ""; n.l = "ㅊ"; continue; } if (ASP[r]) { c.t = ""; n.l = ASP[r]; continue; } c.t = r; continue; }
      let r = REP[t] || t; if (t === "ㄼ" && w[i] === "밟") r = "ㅂ"; if (t === "ㄺ" && n.l === "ㄱ" && /다$|게|고|지/.test(w)) r = "ㄹ";
      const obs = /[ㄱㄷㅂ]/.test(REP[t] || t) || /[ㄺㄼㄾㄿㅄㄳ]/.test(t);
      if (obs && TEN[n.l]) n.l = TEN[n.l];
      if (/[ㄵㄻ]/.test(t) && TEN[n.l]) n.l = TEN[n.l];
      if (/[ㄱㄷㅂ]/.test(r) && /[ㄴㅁ]/.test(n.l)) r = { ㄱ: "ㅇ", ㄷ: "ㄴ", ㅂ: "ㅁ" }[r];
      else if (/[ㄱㄷㅂ]/.test(r) && n.l === "ㄹ") { r = { ㄱ: "ㅇ", ㄷ: "ㄴ", ㅂ: "ㅁ" }[r]; n.l = "ㄴ"; }
      else if (/[ㅁㅇ]/.test(r) && n.l === "ㄹ") n.l = "ㄴ";
      else if (r === "ㄴ" && n.l === "ㄹ") r = "ㄹ"; else if (r === "ㄹ" && n.l === "ㄴ") n.l = "ㄹ";
      c.t = r;
    }
    return a.map(x => typeof x === "string" ? x : syl(LI.indexOf(x.l), x.v, TI.indexOf(x.t))).join("");
  }
  /* 词典注音与规则推导不同的词（ㄴ 添加、词汇性紧音、-권/-성/-과 等），人工列出 */
  window.KJ_PRON_EXC = { 의견란: "의견난", 생산량: "생산냥", 결단력: "결딴녁", 설득력: "설뜽녁", 전달력: "전달력", 실행력: "실행녁", 등산로: "등산노", 추진력: "추진녁", 판단력: "판단녁", 문법: "문뻡", 헌법: "헌뻡", 사건: "사껀", 조건: "조껀", 물가: "물까", 안건: "안껀", 여권: "여꿘", 인권: "인꿘", 의사결정권: "의사결쩡꿘", 성과: "성꽈", 효과: "효과 / 효꽈", 내과: "내꽈", 외과: "외꽈", 치과: "치꽈", 일정: "일쩡", 결정: "결쩡", 발전: "발쩐", 발달: "발딸", 갈등: "갈뜽", 활동: "활똥", 출장: "출짱", 절대: "절때", 절차: "절차", 물질: "물찔", 실수: "실쑤", 결석: "결썩", 출석: "출썩", 실시: "실씨", 일시: "일씨", 열심히: "열씸히", 결심: "결씸", 열시: "열씨", 갈증: "갈쯩", 밀도: "밀또", 철도: "철또", 설득: "설뜩", 결단: "결딴", 할증: "할쯩", 실장: "실짱", 팀장: "팀장", 신뢰도: "실뢰도", 신뢰: "실뢰", 관련: "괄련", 연락: "열락", 연락처: "열락처", 권리: "궐리", 편리하다: "펼리하다", 원래: "월래", 곤란하다: "골란하다", 일자리: "일짜리", 발등: "발뜽", 물고기: "물꼬기", 눈길: "눈낄", 손등: "손뜽", 술집: "술찝", 빵집: "빵찝", 비빔밥: "비빔빱", 김밥: "김밥 / 김빱", 아침밥: "아침빱", 용돈: "용똔", 보름달: "보름딸", 바닷가: "바다까 / 바닫까", 햇빛: "해삗 / 핻삗", 깻잎: "깬닙", 나뭇잎: "나문닙", 꽃잎: "꼰닙", 식용유: "시굥뉴", 두통약: "두통냑", 한여름: "한녀름", 십육: "심뉵", 서울역: "서울력", 지하철역: "지하철력", 무슨일: "무슨닐", 할일: "할릴", 담요: "담뇨", 맛있다: "마싣따 / 마딛따", 멋있다: "머싣따 / 머딛따", 못하다: "모타다", 갈등하다: "갈뜽하다", 인기: "인끼", 평가: "평까", 대가: "대까", 주가: "주까", 유가: "유까", 단가: "단까", 원가: "원까", 정가: "정까", 고가: "고까", 저가: "저까", 가능성: "가능썽", 일관성: "일관썽", 중요성: "중요썽", 필요성: "피료썽", 생산성: "생산썽", 실효성: "실효썽", 특성: "특썽", 적성: "적썽", 신빙성: "신빙썽", 문자: "문짜", 한자: "한짜", 숫자: "수짜 / 숟짜", 글자: "글짜", 장점: "장쩜", 단점: "단쩜", 장단점: "장단쩜", 문제점: "문제쩜", 공통점: "공통쩜", 차이점: "차이쩜", 요점: "요쩜", 관점: "관쩜", 쟁점: "쟁쩜", 논점: "논쩜", 시점: "시쩜", 허점: "허쩜", 결점: "결쩜", 초점: "초쩜", 의사결정: "의사결쩡", 물건: "물건", 용건: "용껀", 요건: "요껀", 문맥: "문맥", 상담실: "상담실", 회의실: "회의실 / 훼이실", 회의: "회의 / 훼이", 밟다: "밥따", 넓다: "널따", 짧다: "짤따", 읽다: "익따", 앉다: "안따", 젊다: "점따", 신다: "신따", 안다: "안따", 삶: "삼", 닭: "닥", 값: "갑", 여덟: "여덜", 넋: "넉", 출생률: "출쌩뉼", 응답률: "응담뉼", 이용률: "이용뉼", 합격률: "합꼉뉼", 실업률: "시럼뉼", 환율: "화뉼" };
})();
