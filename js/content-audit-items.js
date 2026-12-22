/* =====================================================================
   content-audit-items.js — 第二次审核 ⑦：156 处「需要人工核对」逐条审核登记
   取代 content-audit.js 用正则自动分类的做法：每一条都由编者逐条阅读，写出
   问题类型 / 结论 / 改动 / 理由 / 参考 / 状态。
   状态（六种）：
     O 官方资料核实     — 本次实际打开并读到了官方资料（只限读到的那一部分）
     B 基于教材及词典判断 — 与通行教学语法描述和词典释义一致；本次未逐字核对官方资料
     J 编者判断         — 语感、频率、使用倾向一类，编者依据经验判断，未做语料统计
     Z 仍然存在争议     — 母语者或资料之间说法不一；练习里不作为唯一正确答案
     U 尚未核实         — 需要官方资料才能确认，本次没能读到，保持「尚未核实」
     C 使用情境说明     — 不是对错问题，而是虚构设定、因组织而异等使用范围说明
   参考：
     D = 표준국어대사전（国立国语院，kdict.korean.go.kr，2026-12-22 查阅词条与词性；该次查阅页面未显示活用信息）
     N = NIIED TOPIK 介绍页（niied.go.kr，2026-12-22 查阅，页面最终修改日 2025-09-17）
     T = 通行韩语教学语法的描述（未对应到某一本具体出版物）
     E = 编者经验
     F = 本课程的虚构设定 / 课程自身说明
   不虚构出处，不冒充母语者审核；本登记里的「编者」指本课程的编写者（AI 辅助编写），不是韩语母语审校者。
   ===================================================================== */
(function () {
  const L = {};
  const add = (key, type, st, ref, verdict, change) => { L[key] = { key, type, st, ref, verdict, change: change || "正文不改；标签换成本条结论" }; };
  const SNS = "语感 / 频率";
  /* ---------- A0–A2 ---------- */
  add("a0-m1-l4|pronunciation.triadContrast.3.note", "发音示例", "B", "T", "结论：示例可以用。这三个词不是严格的最小对立组，只用来示范 ㄱ/ㅋ/ㄲ 的发音差别，正文已经说明。");
  add("a0-m1-l5|pronunciation.minimalPairs.0.note", "发音", "B", "T", "结论：正确。标准发音区分 ㅐ/ㅔ，但首尔口语里两者基本合并，靠拼写和上下文区分。听力题不会只凭这两个音出题。");
  add("a0-m2-l5|learn.miniGrammarTip.0", "元说明", "J", "E", "结论：本条是语体选择的教学建议（看场合正式程度），说法稳妥；「比例因公司和人而异」属于使用情境，不当作规则。");
  add("a0-m2-l9|learn.miniGrammarTip.0", "规则表述", "B", "T", "结论：对照表可以当基础规则。需要更正一处：「개월」固定用汉字数字（삼 개월）；想用固有数字时换成「달」（세 달），不是同一个词两套数字并用。", "正文后补一句更正（见本条结论）");
  add("a0-m3-l7|learn.miniGrammarTip.0", "敬语 / 场合", "B", "T", "结论：正确。죄송합니다 比 미안해요 更郑重；对不熟的人用 미안해요 也不算错，属于郑重程度的选择，不是语法错误。");
  add("a1-m1-l1|learn.miniGrammarTip.1", "教学范围", "B", "T", "结论：正确。ㅡ 脱落和 ㄷ 不规则在 A2-M5 讲，本课只练规则变化。");
  add("a1-m1-l2|learn.miniGrammarTip.1", SNS, "B", "T", "结论：正确。表示「正在」时，现在时 -아/어요 常常就够用；-고 있다 强调此刻正在进行。两者都不错，练习里不把其中一个判为错。");
  add("a1-m1-l4|learn.miniGrammarTip.2", "元说明", "B", "T", "结论：-아/어서 的「先后」用法说明正确（前后动作紧密相关、主语相同）。");
  add("a1-m1-l7|learn.miniGrammarTip.1", "规则边界", "B", "T", "结论：正确。부터 可以表示顺序或范围的起点（여기부터），本课先按「时间 부터、出发地点 에서」练。");
  add("a1-m2-l1|learn.miniGrammarTip.2", "称呼 / 场合", "C", "E", "结论：형/오빠/누나/언니 用来称呼没有血缘关系的年长熟人很常见；用不用、什么时候开始用要看关系，属于使用情境，不是对错。");
  add("a1-m2-l3|learn.miniGrammarTip.2", "发音", "B", "T", "结论：正确。标准发音里「눈（雪）」是长音、「눈（眼睛）」是短音；现代首尔口语多数人已不区分，靠上下文判断。");
  add("a1-m3-l1|learn.miniGrammarTip.2", "教学范围", "B", "T", "结论：正确。-(으)ㄹ 거예요 既表示计划也表示推测，本课只练计划。");
  add("a1-m3-l3|learn.miniGrammarTip.2", "教学范围", "B", "T", "结论：正确。-(으)ㄹ 것 같다 在 A2-M2-L2 正式讲，本课整句记住即可。");
  add("a2-m1-l1|learn.miniGrammarTip.3", SNS, "B", "D", "结论：表述合理。词典释义：아래「어떤 기준보다 낮은 위치」，밑「물체의 아래나 아래쪽」，可见 밑 更具体地指物体下面；很多语境两者可以互换，练习里不作二选一。");
  add("a2-m1-l2|learn.miniGrammarTip.2", SNS, "J", "E", "结论：못（能力 / 情况不允许）和 -(으)ㄹ 수 없다（可能性不存在）的分工是通行说法，很多句子两者都能用；练习里两者都接受。");
  add("a2-m1-l3|learn.miniGrammarTip.3", SNS, "J", "E", "结论：-아/어야 하다 略书面、-아/어야 되다 更口语，这是常见描述；两者意思相同，都算对。");
  add("a2-m1-l4|learn.miniGrammarTip.3", SNS, "J", "E", "结论：「세 시 오 분 전」是自然、常见的说法，可以教。");
  add("a2-m1-l5|learn.miniGrammarTip.3", SNS, "B", "T", "结论：-(으)ㅂ시다 多用于对多人、正式场合，对上级不宜用（会像下指令）；日常对平辈常说 같이 -아/어요。这与敬语学院 H02 的说明一致。");
  add("a2-m1-l6|learn.miniGrammarTip.3", SNS, "B", "T", "结论：-아/어 주시겠어요? 比 -아/어 주세요 更委婉；店员对顾客两种都常用。属于郑重程度的选择。");
  add("a2-m1-l7|learn.miniGrammarTip.3", "量词 / 惯用", "C", "E", "结论：量词的使用（如 김밥 一줄）有惯用差别，本课教最常见的用法；遇到别的说法不算错误。");
  add("a2-m2-l1|learn.miniGrammarTip.3", SNS, "B", "T", "结论：-(으)ㄹ 거예요（计划 / 推测）、-(으)ㄹ게요（对听话人的承诺）、-겠어요（意志 / 推测，更郑重）的分工是通行说法，本课描述正确。");
  add("a2-m2-l2|learn.miniGrammarTip.3", SNS, "B", "T", "结论：推测表达的确信度差别属于细微语感；本课的基本区分（-는 것 같다 根据现在、-(으)ㄹ 것 같다 偏将来）正确。");
  add("a2-m2-l3|learn.miniGrammarTip.3", SNS, "B", "T", "结论：보다 后面的 더 可以省略，加了更明确；만큼 用于肯定句也自然。");
  add("a2-m2-l4|learn.miniGrammarTip.3", SNS, "B", "T", "结论：-기 위해서 比 -(으)려고 更正式、更书面，常用于报告和演讲；口语多用 -(으)려고。描述正确。");
  add("a2-m3-l1|learn.miniGrammarTip.3", "规则边界", "B", "T", "结论：-아/어 보다 是「尝试」，-아/어 본 적이 있다 是「经历」；죽다 等无法「尝试」的动词不用这个句型。描述正确。");
  add("a2-m3-l2|learn.miniGrammarTip.3", "规则边界", "B", "T", "结论：正确。陈述第三人称的感情一般用 -아/어하다（기뻐하다、슬퍼하다）；这是通行的教学规则。");
  add("a2-m3-l3|learn.miniGrammarTip.3", SNS, "B", "T", "结论：-기 때문에 不能接命令 / 提议，-(으)니까 可以；这是通行规则，本课描述方向正确。");
  add("a2-m3-l4|learn.miniGrammarTip.3", "教学范围", "B", "T", "结论：正确。动词 + -아/어지다 构成被动（만들어지다）在 B1 以后讲，本课只讲形容词的变化。");
  add("a2-m4-l1|learn.miniGrammarTip.3", SNS, "J", "E", "结论：「취미가 뭐예요?」语法正确，可以用；日常闲聊里「시간 있을 때 뭐 해요?」也很自然。两种都教。");
  add("a2-m4-l2|learn.miniGrammarTip.3", "教学顺序", "C", "F", "结论：-(으)면 되다 在本课先整句出现，B1-M1-L3 正式讲（现在已有 12 段式讲解）。这是课程安排，不是准确性问题。");
  add("a2-m4-l3|learn.miniGrammarTip.3", SNS, "J", "E", "结论：「-(으)ㄹ 것 같아요」「-기 힘들 것 같아요」都是委婉拒绝的常用说法，后者稍强；礼貌层级随关系变化，属于使用情境。");
  add("a2-m4-l4|learn.miniGrammarTip.3", "词汇 / 场合", "J", "E", "结论：사거리（口语）/ 교차로（书面、路标）；맞은편、건너편 多数场合可以互换。描述合理。");
  add("a2-m5-l1|learn.miniGrammarTip.3", "不规则归属", "O", "D,T", "结论：正确。标准国语大辞典把「묻다（问）」和「묻다（埋）」列为不同词条（本次已查阅）；问 → 물어요（ㄷ 不规则）、埋 → 묻어요（规则）是通行语法描述（本次查阅页面未显示活用信息）。");
  add("a2-m5-l2|learn.miniGrammarTip.3", "不规则归属", "B", "D,T", "结论：正确。따르다 / 들르다 / 치르다 是 ㅡ 脱落（따라요、들러요、치러요）。词典把 이르다 分为「到达」（动词）、「告诉」（动词）、「早」（形容词）三个词条（本次已查阅）；「到达」→ 이르러요（러 不规则），「告诉 / 早」→ 일러요（르 不规则）依据通行语法描述，本次查阅页面未显示活用。");
  /* ---------- B1 ---------- */
  add("b1-m1-l1|learn.miniGrammarTip.3", "词性", "O", "D", "结论：标准国语大辞典把 재미있다、맛있다 标为形容词（本次已查阅）；但它们的冠形词形用 -는（재미있는、맛있는），本课规则正确。");
  add("b1-m1-l2|learn.miniGrammarTip.3", "规则边界", "B", "T", "结论：举例正确：-기 시작하다 ○ / -는 것을 시작하다 ✗。-기 와 -는 것 能否互换要逐个记，本课不扩展。");
  add("b1-m1-l3|learn.miniGrammarTip.3", SNS, "B", "T", "结论：-(으)면 表条件，-(으)ㄹ 때 表时间；表示反复情况时有时都能用。-거든 只能接命令、提议等后句，B2 以后再学。");
  add("b1-m1-l4|learn.miniGrammarTip.3", SNS, "B", "T", "结论：-았/었으면 좋겠다 最口语；-기(를) 바라다 更正式、书面；描述正确。");
  add("b1-m1-l5|learn.miniGrammarTip.3", "规则边界", "B", "T", "结论：-아/어도 是「即使（假设）」，-지만 是「虽然（事实对比）」，分工描述正确。");
  add("b1-m1-l6|learn.miniGrammarTip.3", SNS, "B", "T", "结论：-더라도 比 -아/어도 语气更强、略书面；-(으)ㄹ지라도 更书面。口语中 -더라도 也常用。");
  add("b1-m1-l7|learn.miniGrammarTip.3", "规范", "Z", "T", "结论：口语里普遍说 -냐고（먹냐고）；书面和规范说明中常见 -느냐고（动词）/ -(으)냐고（形容词）。本次没能读到国立国语院的相关说明，所以列为「仍然存在争议」：练习里 -냐고、-느냐고 都接受。");
  add("b1-m1-l8|learn.miniGrammarTip.3", "规则边界", "B", "T", "结论：转述命令时原句的敬语一般不保留在 -(으)라고 里，而是在后面的 하셨어요 等体现尊敬；-아/어 주십사 是很书面的形式，本课不教。");
  add("b1-m2-l1|learn.miniGrammarTip.3", SNS, "B", "T", "结论：-(으)니까 多用于口语，-(으)므로 是书面因果；描述正确。");
  add("b1-m2-l2|learn.miniGrammarTip.3", "形态", "B", "T", "结论：있다 / 없다 和 -았/었- 后接 -는데；形容词接 -(으)ㄴ데（그렇다 → 그런데）。本课规则正确。");
  add("b1-m2-l3|learn.miniGrammarTip.3", SNS, "J", "E", "结论：-든지 常带「随便哪个都行」的语气，-거나 更中性；描述合理。");
  add("b1-m2-l4|learn.miniGrammarTip.3", "规则边界", "B", "T", "结论：-기로 하다（自己决定）/ -기로 되다（被安排）分工正确；「안 -기로 했어요」口语可以说，书面多用 -지 않기로 했다。");
  add("b1-m2-l5|learn.miniGrammarTip.3", SNS, "B", "T", "结论：-기 위해서 < -기 위하여 < -고자，越往后越书面；日常口语用 -기 위해서 不算生硬，但更常说 -(으)려고。");
  add("b1-m2-l6|learn.miniGrammarTip.3", "规则边界", "B", "T", "结论：-(으)ㄹ수록 可以接动词和形容词（바쁠수록、클수록）；갈수록 是常用的固定说法。");
  add("b1-m3-l1|learn.miniGrammarTip.3", SNS, "B", "T", "结论：-네요（当场发现、寻求共鸣）、-군요（恍然大悟，略书面）的基本区分正确；细节不出二选一题。");
  add("b1-m3-l2|learn.miniGrammarTip.3", "规则边界", "B", "T", "结论：-더라고요 一般不用于说自己有意识做的动作（✗제가 먹더라고요）；说自己的感觉或意外发现可以（제가 생각보다 잘 먹더라고요）。本课的限制方向正确。");
  add("b1-m3-l3|learn.miniGrammarTip.3", "规范", "Z", "T", "结论：规范说法是动词 -나 보다、形容词 -(으)ㄴ가 보다；口语里形容词后也常听到 -나 보다。练习按规范出题，但口语中的 -나 보다 不判错。");
  add("b1-m3-l4|learn.miniGrammarTip.3", "使用场合", "C", "E", "结论：-잖아요 对上级、长辈可能显得像在教对方，要看关系；这是使用情境说明，不是语法问题。");
  add("b1-m3-l5|learn.miniGrammarTip.3", "规则边界", "B", "T", "结论：-(으)ㄹ 텐데（估计 / 惋惜）、-(으)ㄹ 테니까（我会……所以 / 估计……所以）分工描述正确。");
  add("b1-m4-l1|learn.miniGrammarTip.3", "词汇", "C", "E", "结论：汉字对应只帮助记忆，搭配要按韩语习惯；这是学习方法说明。");
  add("b1-m4-l2|learn.miniGrammarTip.3", SNS, "J", "E", "结论：职场里 해요体 的使用确实很广；正式场合用 합니다体。与敬语学院 H03「正式看场合，礼貌看关系」一致。");
  add("b1-m4-l3|learn.miniGrammarTip.3", SNS, "B", "T", "结论：-에 관해서 比 -에 대해서 更书面，意思基本相同（见 B1-M4-L3 新写的深讲）。");
  add("b1-m4-l4|learn.miniGrammarTip.3", "使用场合", "C", "E", "结论：反对意见的直接程度随场合变化，本课给的是稳妥的做法，属于使用情境说明。");
  add("b1-m4-l5|learn.miniGrammarTip.3", SNS, "B", "T", "结论：반면에 / 이에 비해 强调对照，한편 偏「另一方面 / 话题转换」；描述正确。");
  /* ---------- B2 ---------- */
  add("b2-m1-l1|learn.miniGrammarTip.3", SNS, "J", "E", "结论：转述时用 자기 还是 그 사람 都可以，后者略有距离感；描述合理。");
  add("b2-m1-l2|learn.miniGrammarTip.4", SNS, "B", "T", "结论：지적하다 多用于指出问题或不足；描述正确。");
  add("b2-m1-l3|learn.miniGrammarTip.4", "使用场合", "C", "E", "结论：-다니요 可以表示惊讶，也可以表示反驳，对上级要注意语调；属于使用情境说明。");
  add("b2-m1-l4|learn.miniGrammarTip.4", SNS, "J", "E", "结论：-냬 存在、能听懂即可，口语里也常说 뭐래?；描述合理。");
  add("b2-m1-l5|learn.miniGrammarTip.4", SNS, "J", "E", "结论：-다던데요（听说……，常带后续）和 -다더라고요（我听到的是……）语感差别细微，不出二选一题。");
  add("b2-m1-l6|learn.miniGrammarTip.4", SNS, "J", "E", "结论：-(으)ㄹ 법하다 多见于书面、评论，口语较少；描述合理。");
  add("b2-m2-l1|learn.miniGrammarTip.4", "文体", "B", "T", "结论：新闻标题用名词结尾、正文用 하다体，描述正确（B1-M4-L1 已有标题体深讲）。");
  add("b2-m2-l2|learn.miniGrammarTip.4", SNS, "J", "E", "结论：알림 / 알리기 等少数词可以并存，语感差别细微；描述合理。");
  add("b2-m2-l3|learn.miniGrammarTip.4", SNS, "J", "E", "结论：즉、다시 말해 在写作里都能用；描述合理。");
  add("b2-m2-l4|learn.miniGrammarTip.4", SNS, "J", "E", "结论：-고자 하다 比 -(으)려 한다 更书面；描述合理。");
  add("b2-m2-l5|learn.miniGrammarTip.4", "考试规则", "U", "N", "结论：尚未核实。TOPIK 写作评分对「文体混用」是否有单独的扣分权重，需要官方评分说明；本次查阅 topik.go.kr 页面没有读到内容。正文已经不给具体权重，只建议全文统一语体。");
  add("b2-m3-l1|learn.miniGrammarTip.4", "机构名称", "C", "F", "结论：통계청 等作为一般名词出现，不附带任何虚构数据；属于使用说明。");
  add("b2-m3-l2|learn.miniGrammarTip.4", "用词更替", "Z", "E", "结论：저출산 和 저출생 都在使用，近年后者在政府文件和媒体中增多；本次没有读到官方说明，列为「仍然存在争议」，写作中两者都接受。");
  add("b2-m3-l3|learn.miniGrammarTip.4", "媒体惯例", "C", "E", "结论：导语（리드）长度因媒体而异，属于使用情境说明。");
  add("b2-m3-l4|learn.miniGrammarTip.4", "组织惯例", "C", "E", "结论：邮件格式因公司而异，本课是通用正式模板；属于使用情境说明。");
  add("b2-m3-l5|learn.miniGrammarTip.4", "组织惯例", "C", "E", "结论：汇报频率因企业而异；属于使用情境说明。");
  add("b2-m3-l6|learn.miniGrammarTip.4", "虚构声明", "C", "F", "结论：本课规制情境为虚构设定，不指向真实政策；属于使用说明。");
  add("b2-m4-l1|learn.miniGrammarTip.4", SNS, "J", "E", "结论：-되 多见于书面和正式发言，口语会议里较少；描述合理。");
  add("b2-m4-l2|learn.miniGrammarTip.4", "使用场合", "C", "E", "结论：辩论赛与职场讨论的用语强度不同，本课偏职场；属于使用情境说明。");
  add("b2-m4-l3|learn.miniGrammarTip.4", "组织惯例", "C", "E", "结论：发表开场的详略因企业而异；属于使用情境说明。");
  add("b2-m4-l4|learn.miniGrammarTip.4", "发音", "B", "T", "结论：질의응답 标准发音为 [지릐응답]，实际多读作 [지리응답]；快语速下有变体，听懂即可。");
  add("b2-m5-l1|learn.miniGrammarTip.4", "组织惯例", "C", "E", "结论：会议插话的容忍度因企业而异；属于使用情境说明。");
  add("b2-m5-l2|learn.miniGrammarTip.4", "组织惯例", "C", "E", "结论：提案的正式程度因公司而异；属于使用情境说明。");
  add("b2-m5-l3|learn.miniGrammarTip.4", SNS, "J", "E", "结论：사흘、나흘 等在商务口语中较少用，多说 3일、4일；听懂即可。描述合理。");
  add("b2-m5-l4|learn.miniGrammarTip.4", "虚构声明", "C", "F", "结论：虚构公司设定；属于使用说明。");
  add("b2-m6-l1|learn.miniGrammarTip.3", "文体", "C", "E", "结论：说明文结构因学科而异，本课是通用型；属于使用情境说明。");
  add("b2-m6-l2|learn.miniGrammarTip.3", "文体", "B", "T", "结论：专栏（칼럼，署名、个人观点）与社论（사설，代表报社立场）的区分正确。");
  add("b2-m6-l3|learn.miniGrammarTip.4", "文体", "C", "E", "结论：博客文体因平台而异；属于使用情境说明。");
  add("b2-m6-l4|learn.miniGrammarTip.3", "方法说明", "C", "F", "结论：本课只做文体层面的可信度判断入门；属于使用说明。");
  add("b2-m7-l1|learn.miniGrammarTip.3", "音频说明", "C", "F", "结论：教学音频语速较慢（且为 TTS，不是真人录音）；属于使用说明。");
  add("b2-m7-l2|learn.miniGrammarTip.3", "虚构声明", "C", "F", "结论：人物与机构均为虚构；属于使用说明。");
  add("b2-m7-l3|learn.miniGrammarTip.3", "音频说明", "C", "F", "结论：真实新闻语速更快；属于使用说明。");
  add("b2-m7-l4|learn.miniGrammarTip.3", "机构惯例", "C", "E", "结论：交通广播用语因机构略有差异，本课取通用型；属于使用情境说明。");
  /* ---------- C1 ---------- */
  add("c1-m1-l1|learn.miniGrammarTip.3", SNS, "J", "E", "结论：우선 更偏正式、发言开头，먼저 中性；描述合理。");
  add("c1-m1-l2|learn.miniGrammarTip.3", SNS, "B", "T", "结论：다소（书面）/ 조금（中性）/ 좀（口语）的语体分工正确。");
  add("c1-m1-l3|learn.miniGrammarTip.3", SNS, "J", "E", "结论：立场标记的轻重描述合理；属于语感说明。");
  add("c1-m1-l3|grammarSpotlight.1.reviewNote", SNS, "B", "T", "结论：-기 마련이다、-는 법이다 都表示「理所当然」，后者更偏一般道理；本课不细分，不出二选一题。");
  add("c1-m1-l4|learn.miniGrammarTip.3", SNS, "B", "T", "结论：견주다 比 비교하다 更书面；描述正确。");
  add("c1-m1-l5|learn.miniGrammarTip.3", "规则边界", "B", "T", "结论：-(으)ㄴ 바와 같이 是正式回指，用法正确；바 的其他用法以后再学。");
  add("c1-m1-l5|grammarSpotlight.0.reviewNote", "规则边界", "B", "T", "结论：同上；바 的其他用法（-(으)ㄴ 바 있다 等）在 C1-M2-L6 出现，各自含义正确。");
  add("c1-m1-l6|learn.miniGrammarTip.3", "使用场合", "C", "E", "结论：提问环节的礼仪因场合而异；属于使用情境说明。");
  add("c1-m2-l1|learn.miniGrammarTip.3", "规则边界", "B", "T", "结论：-(으)ㄹ 만하다（值得）/ -(으)ㄹ 만도 하다（也难怪）分工正确。");
  add("c1-m2-l1|grammarSpotlight.1.reviewNote", "规则边界", "B", "T", "结论：同上；-(으)ㅁ 직하다 很书面，本课只要求认识。");
  add("c1-m2-l2|learn.miniGrammarTip.3", "媒体惯例", "C", "E", "结论：社论体例因报社而异；属于使用情境说明。");
  add("c1-m2-l3|learn.miniGrammarTip.3", "媒体惯例", "C", "E", "结论：采访稿整理惯例因媒体而异；属于使用情境说明。");
  add("c1-m2-l4|learn.miniGrammarTip.3", "文体", "J", "E", "结论：随笔语尾的文体效果属于文体学内容，本课的描述是阅读提示，不作为规则考查。");
  add("c1-m2-l5|learn.miniGrammarTip.3", "术语对应", "B", "T", "结论：对应正确：유의미하다 = （统计上）显著；상관계수 = 相关系数；신뢰구간 = 置信区间。");
  add("c1-m2-l6|learn.miniGrammarTip.3", "考试规则", "U", "N", "结论：尚未核实。TOPIK 高级阅读长文的字数区间需要对照官方资料，本次没有读到。正文不给具体字数。");
  add("c1-m2-l6|grammarSpotlight.1.reviewNote", "规则边界", "B", "T", "结论：-(으)ㄴ/는 만큼 有「程度相当」和「既然 / 因为」两种用法，-(으)니만큼 只有因果；描述正确。");
  add("c1-m3-l1|learn.miniGrammarTip.3", "媒体惯例", "U", "E", "结论：尚未核实。各新闻机构是否有关于「확인됐다 / 알려졌다」的内部准则，本次没有查到资料；两者的一般含义（已确认 / 据悉）正确。");
  add("c1-m3-l2|learn.miniGrammarTip.3", "规则边界", "B", "T", "结论：-거든요 的「提供理由」「引出下文」两种主要功能描述正确。");
  add("c1-m3-l2|grammarSpotlight.0.reviewNote", "规则边界", "B", "T", "结论：-(으)ㄹ까 싶다 有「推测 / 委婉主张」和「担心」两种用法，靠上下文区分；描述正确。");
  add("c1-m3-l3|learn.miniGrammarTip.3", "语用", "J", "E", "结论：犹豫标记的分工属于语用学，本课是听力提示，不作为规则考查。");
  add("c1-m3-l4|learn.miniGrammarTip.3", "节目惯例", "C", "E", "结论：讨论节目主持惯例因节目而异；属于使用情境说明。");
  add("c1-m3-l5|learn.miniGrammarTip.3", "使用场合", "C", "E", "结论：大学讲座用语因教师而异；属于使用情境说明。");
  add("c1-m4-l1|learn.miniGrammarTip.3", "考试规则", "U", "N", "结论：尚未核实。TOPIK 写作评分中「反驳处理」是否有单独权重，需要官方评分说明，本次没有读到。正文只把反驳当作写作方法，不说它有分数。");
  add("c1-m4-l2|learn.miniGrammarTip.3", "考试规则", "U", "N", "结论：尚未核实。各考试「요약하기」的字数要求需要官方题型说明，本次没有读到。正文不给具体字数。");
  add("c1-m4-l3|learn.miniGrammarTip.3", "平台惯例", "C", "E", "结论：评论体例因平台而异；属于使用情境说明。");
  add("c1-m4-l4|learn.miniGrammarTip.3", "组织惯例", "C", "E", "结论：报告书格式因组织而异；属于使用情境说明。");
  add("c1-m4-l4|grammarSpotlight.1.reviewNote", "规则边界", "B", "T", "结论：N에 따른（修饰名词）/ N에 따라（修饰动词）/ N에 비추어（对照）分工正确。");
  add("c1-m4-l5|learn.miniGrammarTip.3", "组织惯例", "C", "E", "结论：提案书格式因组织而异；属于使用情境说明。");
  add("c1-m5-l1|learn.miniGrammarTip.3", "职场惯例", "C", "E", "结论：聚餐、年假、汇报习惯因组织、行业、世代差异很大；本课只描述常被提到的倾向，不当作规则。");
  add("c1-m5-l1|grammarSpotlight.0.reviewNote", "规则边界", "B", "T", "结论：-기 일쑤이다（经常发生，多为负面）、-기 마련이다、-는 법이다（理所当然）的分工描述正确。");
  add("c1-m5-l2|learn.miniGrammarTip.3", "社会用语", "C", "E", "结论：「MZ세대」的年龄范围在各方之间不统一，本课不提供具体数字；属于使用情境说明。");
  add("c1-m5-l2|grammarSpotlight.1.reviewNote", "规则边界", "B", "T", "结论：-기에 이르다 是书面表达，常用于发展到较严重的程度，但不一定是负面；描述正确。");
  add("c1-m5-l3|learn.miniGrammarTip.3", "敬语边界", "Z", "T", "结论：间接尊敬（对尊敬对象的东西加 -시-）能扩展到什么范围，判断有分歧；「商品 / 咖啡 + -시-」一般认为是过度用法。边界情况在练习里不作为唯一正确答案。");
  add("c1-m5-l3|grammarSpotlight.0.reviewNote", "敬语边界", "Z", "T", "结论：同上；本课只把公认的过度用法（커피 나오셨습니다、품절이세요）当作错误。");
  add("c1-m5-l4|learn.miniGrammarTip.3", "跨文化", "C", "E", "结论：「什么算冒犯」因人因场合而异，本课是降低风险的原则；属于使用情境说明。");
  /* ---------- C2 ---------- */
  add("c2-m1-l1|learn.miniGrammarTip.3", "组织惯例", "C", "E", "结论：会议纪要措辞可能因公司而异；属于使用情境说明。");
  add("c2-m1-l1|registerLadder.0.reviewNote", "网络用语", "C", "E", "结论：SNS 缩略写法变化快、因平台和年龄而异；属于使用情境说明。");
  add("c2-m1-l2|learn.miniGrammarTip.3", "职场惯例", "C", "E", "结论：「검토해 보겠습니다」有时用作委婉拒绝，但不是每次都是；本课不当作规则。");
  add("c2-m1-l3|learn.miniGrammarTip.3", "近义词", "Z", "E", "结论：섭섭하다 / 서운하다 很多母语者当作近义词；本课的区分只作为学习用的经验法则，练习不出二选一。");
  add("c2-m1-l3|errorAnalysis.0.reviewNote", "使用场合", "C", "E", "结论：对上级说 섭섭하다 是否显得指责，要看关系；属于使用情境说明。");
  add("c2-m1-l4|learn.miniGrammarTip.3", "语体判据", "J", "E", "结论：「含身体部位 = 口语」只是粗略判据，正文已说明不能当规则。");
  add("c2-m1-l5|learn.miniGrammarTip.2", SNS, "J", "E", "结论：比喻表达的分布属于语感说明，不作为规则考查。");
  add("c2-m1-l6|learn.miniGrammarTip.3", "答案开放", "C", "F", "结论：参考答案是「一个合理解」，不是唯一正解；练习按开放题处理。");
  add("c2-m2-l1|learn.miniGrammarTip.3", "学科惯例", "C", "E", "结论：学术写作偏好因学科和期刊而异；属于使用情境说明。");
  add("c2-m2-l2|goal.contextNote", "虚构声明", "C", "F", "结论：法律材料全部虚构，不代表真实法律；属于使用说明。");
  add("c2-m2-l2|learn.miniGrammarTip.3", "虚构声明", "C", "F", "结论：同上。");
  add("c2-m2-l2|grammarSpotlight.0.explainZh", "文体", "B", "T", "结论：法令和合同文书中常见 -지 아니하다（= -지 않다，更书面）；能读懂即可，不要求在一般写作中使用。");
  add("c2-m2-l3|learn.miniGrammarTip.3", "机构实务", "C", "E", "结论：统计初值的修正属于机构实务，本课只处理读法；属于使用情境说明。");
  add("c2-m2-l4|learn.miniGrammarTip.3", "文学概念", "J", "E", "结论：「不可靠叙述者」是阅读提示，不是所有第一人称叙述都适用；正文已说明。");
  add("c2-m2-l5|learn.miniGrammarTip.3", "阅读方法", "J", "E", "结论：「选择性引用」应当作需要查证的线索，而不是结论；正文已说明。");
  add("c2-m2-l6|learn.miniGrammarTip.3", "方法框架", "C", "F", "结论：五问框架是本课程整理的教学步骤，不是既有标准方法；属于使用说明。");
  add("c2-m3-l1|learn.miniGrammarTip.3", "使用场合", "C", "E", "结论：插话容忍度因场合而异；属于使用情境说明。");
  add("c2-m3-l2|learn.miniGrammarTip.3", "使用场合", "C", "E", "结论：辩论赛规则与日常讨论不同，本课面向工作和公共讨论；属于使用情境说明。");
  add("c2-m3-l3|learn.miniGrammarTip.3", "商务惯例", "C", "E", "结论：协商惯例因场合而异；属于使用情境说明。");
  add("c2-m3-l4|learn.miniGrammarTip.3", "方法框架", "C", "F", "结论：三层分析是教学框架，不是既有修辞学分类；属于使用说明。");
  add("c2-m4-l1|learn.miniGrammarTip.3", "组织惯例", "C", "E", "结论：提案书格式以公告样式为准；属于使用情境说明。");
  add("c2-m4-l2|learn.miniGrammarTip.3", "学科惯例", "C", "E", "结论：摘要格式以投稿规程为准；属于使用情境说明。");
  add("c2-m4-l3|learn.miniGrammarTip.3", "组织惯例", "C", "E", "结论：报告格式以所在组织的样式为准；属于使用情境说明。");
  add("c2-m4-l4|learn.miniGrammarTip.3", "媒体惯例", "C", "E", "结论：投稿格式以刊物规定为准；属于使用情境说明。");
  add("c2-m5-l1|learn.miniGrammarTip.3", "法规说明", "C", "E", "结论：民调公布的法定要求不在本课范围，以现行法令为准；本课只教读法。");
  add("c2-m5-l1|grammarSpotlight.0.explainZh", SNS, "J", "E", "结论：两个被动语尾在新闻里的分工因媒体而异；本课强调的「两者都不说是谁调查的」是可靠的阅读要点。");
  add("c2-m5-l2|learn.miniGrammarTip.3", "职场惯例", "C", "F", "结论：本课刻意不给「韩国职场惯例清单」；属于使用说明。");
  add("c2-m5-l2|errorAnalysis.0.reviewNote", "职场惯例", "C", "F", "结论：同上。");
  add("c2-m5-l3|learn.miniGrammarTip.3", "组织惯例", "C", "E", "结论：决策流程以所在组织的规程为准；属于使用情境说明。");
  add("c2-m5-l4|learn.miniGrammarTip.3", "方法框架", "C", "F", "结论：四步流程是本课程的学习方法，可以调整；属于使用说明。");

  const ST = { O: "官方资料核实", B: "基于教材及词典判断", J: "编者判断", Z: "仍然存在争议", U: "尚未核实", C: "使用情境说明" };
  const REF = { D: "표준국어대사전（2026-12-22 查阅）", N: "NIIED TOPIK 介绍页（2026-12-22 查阅）", T: "通行教学语法描述（未对应具体出版物）", E: "编者经验", F: "课程自身设定" };
  const ICON = { O: "📗", B: "📘", J: "✏️", Z: "⚖️", U: "⚠️", C: "ℹ️" };
  window.KJ_AUDIT_ITEMS = L; window.KJ_AUDIT_STATUS = ST; window.KJ_AUDIT_REF = REF;

  /* ---------- 应用：替换 content-audit.js 的正则标签 ---------- */
  const OLD = /✅ 已复核（编者判断，未做语料统计）：|ℹ️ 适用范围说明：|⚠️\s*\*\*需要人工核对（重要）\*\*[：:]?\s*|⚠️\s*需要人工核对[：:]?\s*/;
  const seen = new Set(); const missing = [];
  const fixes = { "a0-m2-l9|learn.miniGrammarTip.0": "\n更正：「개월」固定用汉字数字（삼 개월）；用固有数字时换成「달」（세 달）。" };
  function at(lesson, path) { const ps = path.split("."); let o = lesson; for (let i = 0; i < ps.length - 1; i++) { o = o && o[ps[i]]; } return [o, ps[ps.length - 1]]; }
  if (typeof LESSONS === "object") Object.values(L).forEach(it => {
    const [lid, path] = it.key.split("|"); const l = LESSONS[lid]; if (!l) { missing.push(it.key); return; }
    const [o, k] = at(l, path); if (!o || typeof o[k] !== "string") { missing.push(it.key); return; }
    let v = o[k].replace(/\n结论：[^\n]*$/, "");
    const lab = `${ICON[it.st]} 审核（${ST[it.st]}）：`;
    v = OLD.test(v) ? v.replace(OLD, lab) : v + "\n" + lab.trim();
    o[k] = v + "\n" + it.verdict + (fixes[it.key] || "");
    seen.add(it.key);
  });
  const count = {}; Object.values(L).forEach(it => count[it.st] = (count[it.st] || 0) + 1);
  window.KJ_AUDIT_V2 = { total: Object.keys(L).length, applied: seen.size, missing, count };

  /* ---------- 审核登记页 ---------- */
  if (typeof kjRegisterRoute === "function") kjRegisterRoute("kj-audit-register", function () {
    const body = kjScreen("kj-audit-register", "검수 기록", "内容审核登记（156 处逐条）", "首页", () => showDashboard());
    const intro = kjEl("div", "zone-intro");
    setRichText(intro, "原课程里标着「需要人工核对」的 156 处，逐条阅读后写出结论。**状态**说明：\n📗 官方资料核实 — 本次实际读到了官方资料（只限读到的部分）；📘 基于教材及词典判断；✏️ 编者判断（语感、频率，未做语料统计）；⚖️ 仍然存在争议（练习里不作为唯一答案）；⚠️ 尚未核实；ℹ️ 使用情境说明（虚构设定、因组织而异等）。\n「编者」指本课程的编写者，**不是韩语母语审校者**；本页不冒充母语者审核。");
    body.appendChild(intro);
    body.appendChild(kjEl("div", "kj-sub", "合计 " + Object.keys(L).length + " 条：" + Object.keys(ST).map(s => `${ICON[s]} ${ST[s]} ${count[s] || 0}`).join("　")));
    const filt = kjEl("div", "kj-row"); let cur = null; const list = kjEl("div", "");
    const draw = () => { list.innerHTML = ""; const t = document.createElement("table"); t.className = "kj-scene-table"; t.innerHTML = "<thead><tr><th>课</th><th>位置</th><th>问题类型</th><th>状态</th><th>结论与理由</th><th>改动</th><th>参考</th></tr></thead>"; const tb = document.createElement("tbody");
      Object.values(L).filter(it => !cur || it.st === cur).forEach(it => { const [lid, path] = it.key.split("|"); const tr = document.createElement("tr");
        const a = document.createElement("td"); a.appendChild(kjBtn(lid, "kj-chip", () => showLessonScreen(lid))); tr.appendChild(a);
        [path, it.type, ICON[it.st] + " " + ST[it.st], it.verdict.replace(/^结论：/, ""), it.change, it.ref.split(",").map(r => REF[r]).join("；")].forEach(x => tr.appendChild(kjEl("td", "", x))); tb.appendChild(tr); });
      t.appendChild(tb); const w = kjEl("div", "kj-scene-wrap"); w.appendChild(t); list.appendChild(w); };
    [[null, "全部"]].concat(Object.keys(ST).map(s => [s, ICON[s] + " " + ST[s]])).forEach(([s, n]) => filt.appendChild(kjBtn(n, "kj-chip", () => { cur = s; draw(); })));
    body.appendChild(filt); body.appendChild(list); draw();
  });
})();
