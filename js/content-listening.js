/* =====================================================================
   content-listening.js — MD §4.1 听力实验室
   · 音源：全部为浏览器语音合成（TTS，合成语音），**不是真人录音**；脚本为本课程原创。
   · 训练顺序：盲听 → 主旨 → 关键词 → 听写 → 对照 → 跟读 → 复述（每步进度存本机）。
   · 单句循环、语速 0.6–1.2、缩约音（뭘 / 전 / 이건……、어떻게 해요 vs 어떡해요）。
   · 本地音频库见 kj-audio-lab.js（IndexedDB，不上传）。
   · 没有韩语语音（离线 / 系统未装）或麦克风被拒时，提供文字和书写替代路径。
   · A1+ 求助句：没听清 / 请说慢点 / 确认截止时间 / 请发邮件 / 复述关键数字。
   ===================================================================== */
const KJ_LISTEN_TRACKS = [
  { id: "t01", level: "A1", topic: "日常", title: "카페에서 주문하기", titleZh: "在咖啡店点单",
    lines: [["직원", "어서 오세요. 주문하시겠어요?", "欢迎光临。您要点什么？"], ["손님", "아이스 아메리카노 한 잔하고 치즈 케이크 하나 주세요.", "请给我一杯冰美式和一块芝士蛋糕。"], ["직원", "드시고 가세요, 아니면 포장해 드릴까요?", "在这儿吃，还是给您打包？"], ["손님", "포장해 주세요.", "请打包。"], ["직원", "네, 모두 구천오백 원입니다.", "好的，一共九千五百韩元。"]],
    gist: ["顾客在点什么、怎么拿？", ["冰美式 + 芝士蛋糕，打包带走", "热美式 + 芝士蛋糕，在店里吃", "冰美式两杯，打包"], 0],
    keys: [["아이스 아메리카노", "치즈 케이크", "포장", "구천오백 원", "따뜻한 라테", "만 원"], ["아이스 아메리카노", "치즈 케이크", "포장", "구천오백 원"]],
    dict: 2, retell: ["用 2 句话复述：点了什么、怎么拿、多少钱。", "손님은 아이스 아메리카노 한 잔하고 치즈 케이크를 포장했어요. 모두 구천오백 원이에요."] },
  { id: "t02", level: "A1", topic: "公告", title: "지하철 안내 방송", titleZh: "地铁广播",
    lines: [["방송", "이번 역은 시청, 시청역입니다.", "本站是市厅站。"], ["방송", "내리실 문은 왼쪽입니다.", "下车门在左侧。"], ["방송", "1호선으로 갈아타실 분은 이번 역에서 내리시기 바랍니다.", "换乘一号线的乘客请在本站下车。"]],
    gist: ["这段广播主要告诉你什么？", ["到站站名、开门方向、换乘", "列车晚点", "末班车时间"], 0],
    keys: [["시청", "왼쪽", "1호선", "갈아타다", "오른쪽", "2호선"], ["시청", "왼쪽", "1호선", "갈아타다"]],
    dict: 1, retell: ["用一句话说：哪一站、哪边开门、在这里能换几号线。", "이번 역은 시청역이고, 왼쪽 문이 열려요. 1호선으로 갈아탈 수 있어요."] },
  { id: "t03", level: "A2", topic: "日常", title: "약속 변경 음성 메시지", titleZh: "改约的语音留言",
    lines: [["하준", "민지 씨, 저 하준이에요.", "敏智，我是夏俊。"], ["하준", "내일 저녁 일곱 시에 만나기로 했잖아요.", "我们不是约好明晚七点见吗。"], ["하준", "그런데 회의가 늦게 끝날 것 같아서요.", "可是会议好像会晚结束。"], ["하준", "여덟 시로 바꿔도 괜찮아요?", "改到八点可以吗？"], ["하준", "문자로 답장 주세요.", "请发短信回复我。"]],
    gist: ["夏俊为什么打电话？", ["会议晚结束，想把约会改到八点", "想取消约会", "想提前到六点"], 0],
    keys: [["일곱 시", "여덟 시", "회의", "문자", "전화", "아홉 시"], ["일곱 시", "여덟 시", "회의", "문자"]],
    dict: 2, retell: ["用 2–3 句话复述原因、新时间、要怎么回复。", "하준 씨가 회의가 늦게 끝날 것 같아서 약속을 여덟 시로 바꾸고 싶어 해요. 문자로 답장해 달라고 했어요."] },
  { id: "t04", level: "A2", topic: "生活", title: "병원 접수", titleZh: "医院挂号",
    lines: [["직원", "처음 오셨어요?", "您是第一次来吗？"], ["환자", "네, 처음이에요.", "是，第一次。"], ["직원", "그럼 이 종이에 이름하고 연락처를 써 주세요.", "那请在这张纸上写名字和联系方式。"], ["직원", "어디가 불편하세요?", "哪里不舒服？"], ["환자", "어제부터 목이 아프고 열이 나요.", "从昨天开始喉咙疼、发烧。"]],
    gist: ["病人的症状是什么？", ["从昨天起喉咙痛、发烧", "今天开始头疼", "肚子疼了三天"], 0],
    keys: [["처음", "이름", "연락처", "목", "열", "배"], ["처음", "이름", "연락처", "목", "열"]],
    dict: 4, retell: ["复述：第一次来、要写什么、症状。", "환자는 처음 왔어요. 종이에 이름하고 연락처를 썼어요. 어제부터 목이 아프고 열이 나요."] },
  { id: "t05", level: "B1", topic: "职场", title: "업무 전화：자료 요청", titleZh: "工作电话：催资料",
    lines: [["김서연", "안녕하세요, 한빛상사 인사팀 김서연입니다.", "您好，我是韩光商社人事组金瑞妍。"], ["김서연", "지난주에 요청드린 교육 자료 건으로 연락드렸습니다.", "为上周请您准备的培训资料一事联系您。"], ["김서연", "혹시 이번 주 목요일까지 보내 주실 수 있을까요?", "请问能在本周四前发给我吗？"], ["김서연", "금요일 오전에 내부 회의가 있어서 그 전에 검토해야 하거든요.", "因为周五上午有内部会议，需要在那之前审阅。"], ["김서연", "파일은 제 메일로 보내 주시면 됩니다. 메일 주소는 문자로 남겨 드리겠습니다.", "文件发我邮箱就行。邮箱地址我用短信发给您。"]],
    gist: ["对方要你做什么、什么时候？", ["周四前把培训资料发到她的邮箱", "周五上午参加会议", "周四打电话给她"], 0],
    keys: [["교육 자료", "목요일까지", "금요일 오전", "메일", "수요일", "팩스"], ["교육 자료", "목요일까지", "금요일 오전", "메일"]],
    dict: 3, retell: ["用 3 句话复述：谁、要什么、截止、原因、怎么发。", "한빛상사 김서연 씨가 교육 자료를 목요일까지 보내 달라고 했습니다. 금요일 오전에 내부 회의가 있기 때문입니다. 파일은 메일로 보내면 되고, 메일 주소는 문자로 보내 준다고 했습니다."] },
  { id: "t06", level: "B1", topic: "公告", title: "사내 공지：출입 카드 교체", titleZh: "公司公告：换门禁卡",
    lines: [["공지", "직원 여러분께 안내드립니다.", "通知各位员工。"], ["공지", "다음 주 월요일부터 사무실 출입 카드가 새 카드로 바뀝니다.", "从下周一起，办公室门禁卡换成新卡。"], ["공지", "기존 카드는 이번 주 금요일까지 사용하실 수 있습니다.", "旧卡可以用到本周五。"], ["공지", "새 카드는 인사팀에서 수요일과 목요일 오후 두 시부터 다섯 시까지 받으실 수 있습니다.", "新卡可在周三和周四下午两点到五点在人事组领取。"], ["공지", "신분증을 꼭 지참해 주시기 바랍니다.", "请务必携带身份证。"]],
    gist: ["这则公告的核心是？", ["下周一起换新门禁卡，周三周四去人事组领", "办公室下周搬家", "周五停电"], 0],
    keys: [["다음 주 월요일", "금요일까지", "인사팀", "두 시부터 다섯 시까지", "총무팀", "오전 열 시"], ["다음 주 월요일", "금요일까지", "인사팀", "두 시부터 다섯 시까지"]],
    dict: 3, retell: ["复述：什么时候换、旧卡用到哪天、在哪儿领、几点、带什么。", "다음 주 월요일부터 새 출입 카드를 써야 합니다. 기존 카드는 금요일까지 쓸 수 있고, 새 카드는 수요일과 목요일 오후 두 시부터 다섯 시까지 인사팀에서 받을 수 있습니다. 신분증이 필요합니다."] },
  { id: "t07", level: "B2", topic: "职场", title: "회의 정리", titleZh: "会议总结",
    lines: [["팀장", "오늘 회의에서 논의된 내용을 정리하겠습니다.", "我来总结今天会议讨论的内容。"], ["팀장", "첫째, 신입 사원 교육은 6월 둘째 주로 확정되었습니다.", "第一，新员工培训确定在六月第二周。"], ["팀장", "둘째, 교육 장소는 아직 정해지지 않았고, 다음 주까지 후보를 두 곳으로 좁히기로 했습니다.", "第二，培训地点还没定，决定下周前把候选缩小到两处。"], ["팀장", "셋째, 예산은 작년보다 10% 정도 줄어들 가능성이 있어서 재무팀과 다시 협의할 예정입니다.", "第三，预算可能比去年减少约 10%，将再与财务组协商。"], ["팀장", "결정되지 않은 사항은 금요일까지 메일로 공유하겠습니다.", "未决定的事项周五前用邮件共享。"]],
    gist: ["哪一项已经**确定**？", ["培训时间：六月第二周", "培训地点", "预算金额"], 0],
    keys: [["6월 둘째 주", "후보 두 곳", "10%", "재무팀", "7월", "확정된 장소"], ["6월 둘째 주", "후보 두 곳", "10%", "재무팀"]],
    dict: 2, retell: ["分「已确定 / 未确定」复述三点，再说下一步。", "신입 사원 교육은 6월 둘째 주로 확정됐습니다. 장소는 아직 정해지지 않아서 다음 주까지 두 곳으로 좁힐 예정이고, 예산은 10% 정도 줄 수 있어서 재무팀과 다시 협의합니다. 미정 사항은 금요일까지 메일로 공유됩니다."] },
  { id: "t08", level: "B2", topic: "新闻（虚构）", title: "생활 뉴스：버스 요금", titleZh: "生活新闻：公交票价（虚构，金额不是真实信息）",
    lines: [["앵커", "다음 달부터 시내버스 요금이 조정됩니다.", "从下个月起，市内公交票价将调整。"], ["앵커", "교통카드를 이용하면 성인 기준으로 현재보다 백오십 원 오른 천육백 원을 내게 됩니다.", "使用交通卡的成人，将比现在多付一百五十韩元，即一千六百韩元。"], ["앵커", "다만 청소년과 어린이 요금은 그대로 유지됩니다.", "不过青少年和儿童票价维持不变。"], ["앵커", "시는 요금 인상분을 버스 서비스 개선에 사용하겠다고 밝혔습니다.", "市政府表示，涨价部分将用于改善公交服务。"]],
    gist: ["这则新闻的重点？", ["成人票价上涨 150 韩元，青少年和儿童不变", "所有票价都下调", "公交停运"], 0],
    keys: [["다음 달", "백오십 원", "천육백 원", "청소년과 어린이", "이백 원", "지하철"], ["다음 달", "백오십 원", "천육백 원", "청소년과 어린이"]],
    dict: 1, retell: ["用新闻语气（-다고 했습니다）复述。", "다음 달부터 성인 버스 요금이 백오십 원 올라 천육백 원이 된다고 합니다. 청소년과 어린이 요금은 그대로이고, 시는 인상분을 서비스 개선에 쓰겠다고 밝혔습니다."] }
];

const KJ_CONTRACTIONS = [
  ["뭘 먹을까요?", "무엇을 먹을까요?", "뭘 = 무엇을", "口语里几乎都说 뭘"],
  ["전 괜찮아요.", "저는 괜찮아요.", "전 = 저는", "听到「전」先想「저는」，不是「前」"],
  ["이건 얼마예요?", "이것은 얼마예요?", "이건 = 이것은", "그건 = 그것은，저건 = 저것은"],
  ["그건 제 거예요.", "그것은 제 것이에요.", "그건 = 그것은 · 거예요 = 것이에요", "「거」是「것」的口语"],
  ["난 몰라.", "나는 몰라.", "난 = 나는", "반말"],
  ["그걸 왜 몰랐을까요?", "그것을 왜 몰랐을까요?", "그걸 = 그것을", "걸 = 것을"],
  ["이게 뭐예요?", "이것이 무엇이에요?", "이게 = 이것이 · 뭐 = 무엇", "게 = 것이"],
  ["뭐 해요?", "무엇을 해요?", "뭐 = 무엇（을）", "宾语助词也常常省略"]
];

(function () {
  const S = () => readJSON(STORAGE_LISTEN, {});
  const W = s => writeJSON(STORAGE_LISTEN, s);
  const rate = () => S().rate || 0.92;
  const say = (t, btn, r) => speak(t, btn, r || rate());
  const hasKoVoice = () => !!(window.speechSynthesis && pickKoreanVoice());

  window.KJ_OWNER_LABELS = window.KJ_OWNER_LABELS || {};
  window.KJ_OWNER_LABELS["zone-listening"] = "听力实验室";
  function gistEx(t) { return KJX.mc(t.id + "-gist", "② 主旨：" + t.gist[0], t.gist[1], t.gist[1][t.gist[2]], "原文：" + t.lines.map(l => l[2]).join(" ")); }
  function keyEx(t) { return KJX.ms(t.id + "-keys", "③ 关键词：你听到了哪些？（多选）", t.keys[0], t.keys[1], "听到的关键信息：" + t.keys[1].join(" / ")); }
  const contrEx = KJ_CONTRACTIONS.map((c, i) => KJX.ls("ct-" + (i + 1), c[0], "听，这句话的完整形式是？", [c[1]].concat(KJ_CONTRACTIONS.filter((x, j) => j !== i).slice(0, 2).map(x => x[1])), c[1], c[2] + "。" + c[3]));
  const eotteokEx = [
    KJX.mc("ct-ottok-1", "钱包丢了，着急地说「怎么办啊！」：", ["어떡해요!", "어떻게 해요?", "어떻해요!"], "어떡해요!", "어떡해요 = 어떻게 해요 的缩约，但用法已经分开：表达着急、感叹「怎么办」时用 어떡해요。✗ 어떻해요 是错字。"),
    KJX.mc("ct-ottok-2", "想问「这个怎么用 / 怎么做？」（问方法）：", ["이거 어떻게 해요?", "이거 어떡해요?", "이거 어떻해요?"], "이거 어떻게 해요?", "问方法用 어떻게 해요?（어떻게 = 怎样，修饰 해요）。"),
    KJX.ls("ct-ottok-3", "비가 너무 많이 와요. 우산도 없는데 어떡해요?", "听，说话人是在？", ["着急：没带伞怎么办", "问伞怎么用", "问天气预报"], "着急：没带伞怎么办", "어떡해요 = 着急「怎么办」。")
  ];
  const HELP = [
    KJX.or("hp-1", "내일 회의는 3층 대회의실에서 해요.", "（先只听）你没听清地点。请对方再说一遍。", ["죄송한데 잘 못 들었어요. 다시 한번 말씀해 주시겠어요?", "죄송하지만 어디에서 한다고 하셨어요?"], "没听清不丢人，关键是马上说。只问没听清的部分（어디에서）更自然。", { hideText: true }),
    Object.assign(KJX.or("hp-2", "주문하신 상품은 내일 오후 두 시에서 네 시 사이에 배송될 예정입니다.", "（先只听，语速很快）请对方说慢一点。", ["죄송한데 조금만 천천히 말씀해 주시겠어요?", "제가 한국어가 서툴러서요. 천천히 한 번만 더 말씀해 주세요."], "说明原因（한국어가 서툴러서요）对方会更配合。", { hideText: true }), { audioRate: 1.25 }),
    KJX.or("hp-3", "보고서는 다음 주 화요일까지 보내 주세요.", "（先只听）复述确认截止时间。", ["다음 주 화요일까지 맞죠?", "네, 다음 주 화요일까지 보내 드리겠습니다."], "复述 + -죠? 是最安全的确认。", { hideText: true }),
    KJX.or("hp-4", "자세한 내용은 나중에 다시 설명드릴게요.", "（先只听）请对方用邮件发详细内容。", ["혹시 자세한 내용을 메일로 보내 주실 수 있을까요?", "괜찮으시면 메일로도 한 번 보내 주세요."], "书面记录对母语非韩语的人特别重要。", { hideText: true }),
    KJX.or("hp-5", "제 번호는 공일공, 사칠팔이, 삼구일오예요.", "（先只听）复述电话号码确认。", ["공일공, 사칠팔이, 삼구일오 맞죠?", "010-4782-3915 맞으세요?"], "电话号码用汉字词数字，0 读 공。", { hideText: true }),
    KJX.ls("hp-6", "제 번호는 공일공, 사칠팔이, 삼구일오예요.", "听，号码是？", ["010-4782-3915", "010-4728-3195", "010-4782-3519"], "010-4782-3915", "사칠팔이 = 4782，삼구일오 = 3915。")
  ];
  window.KJ_EXTRA_EXERCISE_SOURCES = window.KJ_EXTRA_EXERCISE_SOURCES || {};
  window.KJ_EXTRA_EXERCISE_SOURCES["zone-listening"] = () => KJ_LISTEN_TRACKS.map(gistEx).concat(KJ_LISTEN_TRACKS.map(keyEx), contrEx, eotteokEx, HELP);

  /* 带语速的出题：hp-2 需要快速播放 */
  function buildEx(ex, key) {
    const el = buildExerciseFromData(ex, key);
    if (ex.audioRate) el.querySelectorAll(".speak-btn:not(.speak-btn-slow)").forEach(b => { const c = b.cloneNode(true); b.replaceWith(c); c.addEventListener("click", () => speak(ex.audioText, c, ex.audioRate)); });
    return el;
  }

  /* 音节级对照：返回带标记的 HTML 片段（只比较韩文和数字） */
  function diffSyl(target, typed) {
    const a = [...target.replace(/[^가-힣0-9]/g, "")], b = [...String(typed).replace(/[^가-힣0-9]/g, "")];
    const m = a.length, n = b.length, dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < m || j < n) {
      if (i < m && j < n && a[i] === b[j]) { out.push(["ok", a[i]]); i++; j++; }
      else if (j < n && (i >= m || dp[i][j + 1] >= dp[i + 1][j])) { out.push(["extra", b[j]]); j++; }
      else { out.push(["miss", a[i]]); i++; }
    }
    return { parts: out, score: m ? Math.round(dp[0][0] / m * 100) : 0 };
  }

  window.kjDiffSyl = diffSyl;
  function rateBar() {
    const bar = kjEl("div", "kj-row kj-rate");
    bar.appendChild(kjEl("span", "kj-sub", "语速："));
    [0.6, 0.8, 0.92, 1.1, 1.25].forEach(r => { const b = kjBtn(r === 0.92 ? "标准" : r + "×", "scene-tab" + (Math.abs(rate() - r) < 0.01 ? " is-active" : ""), () => { const s = S(); s.rate = r; W(s); bar.querySelectorAll(".scene-tab").forEach(x => x.classList.remove("is-active")); b.classList.add("is-active"); }); bar.appendChild(b); });
    return bar;
  }
  function voiceNote() {
    const n = kjEl("div", "kj-note");
    n.textContent = hasKoVoice()
      ? "🔊 音源说明：全部是浏览器的韩语语音合成（TTS），不是真人录音；脚本为本课程原创。合成语音的语调比真人平，建议同时用「本地音频」练真实材料。"
      : "⚠️ 这台设备现在没有可用的韩语合成语音（可能离线、或系统没装韩语语音）。听力题会自动提供「显示文字」按钮，改成阅读 + 朗读练习；装好韩语语音（Windows：设置 → 时间和语言 → 语音 → 添加韩语）后刷新即可。";
    return n;
  }
  function recorder(box, label) {
    box.appendChild(kjBtn("🎙 录音对比（可选，不上传）", "kj-link", (e) => {
      const ui = buildVoiceRecorderUI(label || "录下你的跟读");
      e.target.replaceWith(ui.childNodes.length ? ui : kjEl("div", "kj-note", "这个浏览器不能录音，或麦克风权限被拒。改为：跟读 3 遍 → 用下面的自评按钮记录。"));
    }));
  }

  /* ---------- 首页 ---------- */
  kjRegisterRoute("kj-listening", function (params) {
    params = params || {};
    if (params.track) return openTrack(params.track);
    if (params.tab === "contr") return openContr();
    if (params.tab === "help") return openHelp();
    if (params.tab === "local") return kjOpen("kj-audio");   /* 旧入口转到本机音频库 */
    const body = kjScreen("kj-listening", "듣기 실험실", "听力实验室", "首页", () => showDashboard());
    kjSavePos("kj-listening");
    const intro = kjEl("div", "zone-intro");
    setRichText(intro, "每段材料按固定顺序练：**盲听 → 主旨 → 关键词 → 听写 → 对照 → 跟读 → 复述**。先不看文字，听懂大意再抠细节，最后自己说出来。中途离开，回来会停在同一步。");
    body.appendChild(intro);
    body.appendChild(voiceNote());
    body.appendChild(rateBar());
    const st = S().tracks || {};
    const lv = {}; KJ_LISTEN_TRACKS.forEach(t => (lv[t.level] = lv[t.level] || []).push(t));
    Object.keys(lv).forEach(L => {
      body.appendChild(kjEl("div", "kj-h2", L));
      lv[L].forEach(t => {
        const s = st[t.id] || {};
        const row = kjBtn("", "kj-lesson-row", () => kjOpen("kj-listening", { track: t.id }));
        row.appendChild(kjEl("span", "kj-code", t.topic));
        row.appendChild(kjEl("span", "", `${t.title} · ${t.titleZh}`));
        row.appendChild(kjEl("span", "kj-pill" + (s.done ? " is-good" : ""), s.done ? "已完成" : (s.step ? `第 ${s.step}/7 步` : "未开始")));
        body.appendChild(row);
      });
    });
    body.appendChild(kjEl("div", "kj-h2", "专项"));
    [["🧩 缩约音：뭘 / 전 / 이건……、어떻게 해요 vs 어떡해요", "contr"], ["🆘 听不懂时怎么办（A1+）：没听清 / 请说慢点 / 确认截止 / 请发邮件 / 复述数字", "help"], ["📂 本地音频：导入自己的音频，单句循环、变速、A-B 复读", "local"]].forEach(([t, tab]) => body.appendChild(kjBtn(t, "kj-lesson-row", () => kjOpen("kj-listening", { tab }))));
  });

  /* ---------- 7 步训练 ---------- */
  const STEPS = ["盲听", "主旨", "关键词", "听写", "对照", "跟读", "复述"];
  function openTrack(id) {
    const t = KJ_LISTEN_TRACKS.find(x => x.id === id); if (!t) return kjOpen("kj-listening");
    const body = kjScreen("kj-listening", t.title, `${t.level} · ${t.titleZh}`, "听力实验室", () => kjOpen("kj-listening"));
    kjSavePos("kj-listening", { track: id });
    const all = S(); all.tracks = all.tracks || {}; const s = all.tracks[id] = all.tracks[id] || { step: 1 };
    const save = () => { const x = S(); x.tracks = x.tracks || {}; x.tracks[id] = s; W(x); };
    const go = n => { s.step = Math.max(s.step, n); if (n > 7) { s.done = true; s.doneAt = kjToday(); } save(); openTrack(id); };
    body.appendChild(voiceNote());
    body.appendChild(rateBar());
    const bar = kjEl("div", "kj-row");
    STEPS.forEach((n, i) => bar.appendChild(kjEl("span", "kj-pill" + (s.step > i + 1 || s.done ? " is-good" : s.step === i + 1 ? " is-on" : ""), `${i + 1} ${n}`)));
    body.appendChild(bar);
    const full = t.lines.map(l => l[1]).join(" ");
    const showText = s.step >= 5 || s.textFallback;

    /* ① 盲听 */
    const c1 = kjEl("div", "kj-card"); c1.appendChild(kjEl("div", "kj-h2", "① 盲听：不看文字，先听整段 2 遍"));
    const playAll = kjBtn("▶ 播放整段（合成语音）", "kj-btn", (e) => playSeq(t.lines.map(l => l[1]), e.target));
    c1.appendChild(playAll);
    if (!hasKoVoice() && !s.textFallback) c1.appendChild(kjBtn("听不到声音 → 改为阅读模式", "kj-link", () => { s.textFallback = true; save(); openTrack(id); }));
    if (s.textFallback) c1.appendChild(kjEl("div", "kj-note", "阅读模式：" + full));
    if (s.step === 1) c1.appendChild(kjBtn("听完了 → 主旨", "kj-btn kj-btn-ghost", () => go(2)));
    body.appendChild(c1);
    if (s.step < 2) return;

    /* ② 主旨 ③ 关键词 */
    const c2 = kjEl("div", "kj-card"); c2.appendChild(kjEl("div", "kj-h2", "② 主旨 · ③ 关键词"));
    c2.appendChild(buildEx(gistEx(t), `zone-listening::${t.id}::${t.id}-gist`));
    if (s.step >= 3) c2.appendChild(buildEx(keyEx(t), `zone-listening::${t.id}::${t.id}-keys`));
    if (s.step === 2) c2.appendChild(kjBtn("做完主旨 → 关键词", "kj-btn kj-btn-ghost", () => go(3)));
    if (s.step === 3) c2.appendChild(kjBtn("做完关键词 → 听写", "kj-btn kj-btn-ghost", () => go(4)));
    body.appendChild(c2);
    if (s.step < 4) return;

    /* ④ 听写（单句循环） */
    const target = t.lines[t.dict][1];
    const c4 = kjEl("div", "kj-card"); c4.appendChild(kjEl("div", "kj-h2", "④ 听写：这一句可以单句循环"));
    const row = kjEl("div", "kj-row");
    row.appendChild(kjBtn("▶ 播放这一句", "kj-btn", (e) => say(target, e.target)));
    let loopOn = false, loopTimer = null;
    const loopBtn = kjBtn("🔁 单句循环：关", "kj-btn kj-btn-ghost", () => {
      loopOn = !loopOn; loopBtn.textContent = "🔁 单句循环：" + (loopOn ? "开" : "关");
      clearTimeout(loopTimer); if (window.speechSynthesis) speechSynthesis.cancel();
      const tick = () => { if (!loopOn || !document.body.contains(loopBtn)) return; const u = new SpeechSynthesisUtterance(target); u.lang = "ko-KR"; u.rate = rate(); const v = pickKoreanVoice(); if (v) u.voice = v; u.onend = () => { loopTimer = setTimeout(tick, 1200); }; speechSynthesis.speak(u); };
      if (loopOn) tick();
    });
    row.appendChild(loopBtn); c4.appendChild(row);
    if (s.textFallback) c4.appendChild(kjEl("div", "kj-note", "阅读模式：请看着下面这句，遮住后默写：" + target));
    const ta = document.createElement("textarea"); ta.className = "kj-textarea"; ta.rows = 2; ta.lang = "ko"; ta.placeholder = "把听到的写下来（韩文）"; ta.value = s.dictation || "";
    ta.addEventListener("input", () => { s.dictation = ta.value; save(); });
    c4.appendChild(ta);
    if (s.step === 4) c4.appendChild(kjBtn("写好了 → 对照", "check-btn", () => { if (!ta.value.trim()) { showToast("先写下你听到的内容，哪怕只有几个字。"); return; } loopOn = false; go(5); }));
    body.appendChild(c4);
    if (s.step < 5) return;

    /* ⑤ 对照 */
    const c5 = kjEl("div", "kj-card"); c5.appendChild(kjEl("div", "kj-h2", "⑤ 对照：看原文，找出没听出来的地方"));
    const d = diffSyl(target, s.dictation || "");
    const line = kjEl("div", "kj-ko kj-diff");
    d.parts.forEach(([k, ch]) => line.appendChild(kjEl("span", "kj-d-" + k, ch)));
    c5.appendChild(line);
    c5.appendChild(kjEl("div", "kj-sub", `音节吻合 ${d.score}%　·　灰色删除线 = 你多写的，红底 = 你漏听的（只比较韩文和数字，不比较空格）`));
    const tr = kjEl("div", "kj-dlg");
    t.lines.forEach(([sp, ko, zh]) => { const r = kjEl("div", "kj-dlg-line"); r.appendChild(kjEl("span", "kj-code", sp)); const k = kjEl("span", "kj-ko", ko); k.appendChild(makeSpeakButton(ko)); r.appendChild(k); r.appendChild(kjEl("div", "kj-sub", zh)); const bb = typeof kjBreakdownButton === "function" ? kjBreakdownButton(ko) : null; if (bb) r.appendChild(bb); tr.appendChild(r); });
    c5.appendChild(tr);
    if (s.step === 5) c5.appendChild(kjBtn("看懂了 → 跟读", "kj-btn kj-btn-ghost", () => go(6)));
    body.appendChild(c5);
    if (s.step < 6) return;

    /* ⑥ 跟读 */
    const c6 = kjEl("div", "kj-card"); c6.appendChild(kjEl("div", "kj-h2", "⑥ 跟读（Shadowing）：每句听一遍、马上跟一遍"));
    c6.appendChild(kjEl("div", "kj-sub", "先用 0.8× 跟，再用标准语速。重点模仿停顿和句尾语调，不追求每个音都一样。"));
    t.lines.forEach(([, ko]) => { const r = kjEl("div", "kj-ko", ko); r.appendChild(makeSpeakButton(ko)); c6.appendChild(r); });
    recorder(c6);
    if (s.step === 6) { const rr = kjEl("div", "kj-row"); ["跟得上 👍", "有点卡 🙂", "跟不上，明天再来 🔁"].forEach((lab, i) => rr.appendChild(kjBtn(lab, "kj-btn kj-btn-ghost", () => { s.shadow = i; go(7); }))); c6.appendChild(rr); }
    body.appendChild(c6);
    if (s.step < 7) return;

    /* ⑦ 复述 */
    const c7 = kjEl("div", "kj-card"); c7.appendChild(kjEl("div", "kj-h2", "⑦ 复述：不看原文，用自己的话说"));
    c7.appendChild(kjEl("div", "exercise-prompt-zh", t.retell[0]));
    recorder(c7, "录下你的复述");
    const rt = document.createElement("textarea"); rt.className = "kj-textarea"; rt.rows = 3; rt.lang = "ko"; rt.placeholder = "说完后写下来"; rt.value = s.retell || "";
    rt.addEventListener("input", () => { s.retell = rt.value; save(); });
    c7.appendChild(rt);
    if (!s.done) c7.appendChild(kjBtn("看参考复述，完成这一段", "check-btn", () => go(8)));
    else {
      const fb = kjEl("div", "kj-open-fb"); const k = kjEl("div", "kj-ko", t.retell[1]); k.appendChild(makeSpeakButton(t.retell[1])); fb.appendChild(k);
      fb.appendChild(kjEl("div", "kj-note", "对比：关键信息（时间、数字、谁、做什么）有没有漏？语体是否一致？"));
      c7.appendChild(fb);
      const nx = KJ_LISTEN_TRACKS[KJ_LISTEN_TRACKS.indexOf(t) + 1];
      c7.appendChild(kjBtn("🔁 重练这一段", "kj-link", () => { const x = S(); x.tracks[id] = { step: 1 }; W(x); openTrack(id); }));
      if (nx) c7.appendChild(kjBtn(`下一段：${nx.title} →`, "kj-btn", () => kjOpen("kj-listening", { track: nx.id })));
    }
    body.appendChild(c7);
  }
  function playSeq(list, btn) {
    if (!window.speechSynthesis) { showToast("此浏览器不支持语音合成。"); return; }
    speechSynthesis.cancel(); let i = 0;
    const next = () => { if (i >= list.length) { btn && btn.classList.remove("is-speaking"); return; } const u = new SpeechSynthesisUtterance(list[i++]); u.lang = "ko-KR"; u.rate = rate(); const v = pickKoreanVoice(); if (v) u.voice = v; u.onend = () => setTimeout(next, 600); u.onerror = () => btn && btn.classList.remove("is-speaking"); speechSynthesis.speak(u); };
    btn && btn.classList.add("is-speaking"); next();
  }

  /* ---------- 缩约音 ---------- */
  function openContr() {
    const body = kjScreen("kj-listening", "줄임말 듣기", "缩约音：听懂口语里「变短」的说法", "听力实验室", () => kjOpen("kj-listening"));
    kjSavePos("kj-listening", { tab: "contr" });
    body.appendChild(rateBar());
    const tbl = kjEl("div", "kj-card");
    tbl.appendChild(kjEl("div", "kj-h2", "对照表（先听缩约，再听完整）"));
    KJ_CONTRACTIONS.forEach(c => {
      const r = kjEl("div", "kj-pb-line");
      const a = kjEl("span", "kj-ko", c[0]); a.appendChild(makeSpeakButton(c[0])); r.appendChild(a);
      r.appendChild(kjEl("span", "kj-sub", "←"));
      const b = kjEl("span", "kj-ko", c[1]); b.appendChild(makeSpeakButton(c[1])); r.appendChild(b);
      r.appendChild(kjEl("span", "kj-sub", `${c[2]}（${c[3]}）`));
      tbl.appendChild(r);
    });
    body.appendChild(tbl);
    const ot = kjEl("div", "kj-card"); ot.appendChild(kjEl("div", "kj-h2", "어떻게 해요 vs 어떡해요"));
    setRichText(ot.appendChild(kjEl("div", "kj-sub", "")), "**어떡해요** 来自「어떻게 해요」的缩约，但现在用法已经分开：\n· 어떡해요 / 어떡해 = 「怎么办啊！」——着急、担心、感叹。지갑을 잃어버렸어요. 어떡해요!\n· 어떻게 해요? = 「怎么做？」——问方法。이 기계는 어떻게 해요?\n✗「어떻해요」是常见错字。");
    body.appendChild(ot);
    const q = kjEl("div", "kj-card"); q.appendChild(kjEl("div", "kj-h2", "听辨练习"));
    contrEx.concat(eotteokEx).forEach(ex => q.appendChild(buildEx(ex, `zone-listening::contr::${ex.id}`)));
    body.appendChild(q);
  }

  /* ---------- 求助句 ---------- */
  function openHelp() {
    const body = kjScreen("kj-listening", "못 알아들었을 때", "听不懂时怎么办（A1 起就能用）", "听力实验室", () => kjOpen("kj-listening"));
    kjSavePos("kj-listening", { tab: "help" });
    const intro = kjEl("div", "zone-intro");
    setRichText(intro, "真实对话里一定会有听不懂的时候。下面 5 个场景先**只听**，然后马上用求助句回应。\n\n五个万能句：\n· 죄송한데 잘 못 들었어요.（没听清）\n· 조금만 천천히 말씀해 주시겠어요?（请说慢点）\n· ○○까지 맞죠?（确认截止）\n· 메일로 보내 주실 수 있을까요?（请发邮件）\n· ○○ 맞죠?（复述数字）");
    body.appendChild(intro);
    body.appendChild(rateBar());
    HELP.forEach(ex => body.appendChild(buildEx(ex, `zone-listening::help::${ex.id}`)));
  }

})();
