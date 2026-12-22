/* =====================================================================
   grammar-census.js — 第二次审核 ①：全站 889 个 keyPattern 逐条普查（2026-12-23）
   ---------------------------------------------------------------------
   每条 keyPattern（refId = "lessonId::下标"）只归一类：
     G:id  独立语法点（id 是稳定语法 ID；这一条是它的「主条目」）
     R:id  同一语法点的子规则 / 重复出现 → 共用 id 的讲解页
     B:id  基础概念：基础微课本身就是讲解（F01–F12）
     F     固定表达 / 套语（整句记，不单独做语法深讲；职场与口语对照库负责）
     V     词汇 / 用法（连接副词、惯用语、搭配等）
     N     非语法：发音规则、文字、读写方法、结构提示
     S     复习课的汇总条（指回本模块的各语法点）
   分类由编者逐条判断（不是用正则自动分）；
   2026-12-23 复核：先分出的 13 条「独立语法点」经检查已在相邻主条目讲解页里详细讲到（如 만 在「도 / 만」页出现 30 次、ㅅ 不规则与 ㄷ 不规则同页、
   -자고 / -달라고 在转述命令页），改为 R（共用讲解页），避免为凑覆盖率重复写同一内容。-(으)면 되다 / 안 되다 合为一页。
  判断依据：是否有独立的形态 / 接续规则。
   有争议的边界（例如 -다고 밝히다 算语法还是词汇）按「是否需要单独讲接续」决定，并在 CONTENT_AUDIT 记录。
   ===================================================================== */
window.KJ_CENSUS_RAW = {
  /* ---------- A0 ---------- */
  "a0-m1-l1": "N N", "a0-m1-l2": "N", "a0-m1-l3": "N N N", "a0-m1-l4": "N", "a0-m1-l5": "N", "a0-m1-l6": "N N N N",
  "a0-f-l01": "B:f.word-order", "a0-f-l02": "B:f.noun-vs-adj", "a0-f-l03": "B:f.dict-form", "a0-f-l04": "B:f.stem", "a0-f-l05": "B:f.batchim", "a0-f-l06": "S",
  "a0-f-l07": "S", "a0-f-l08": "S", "a0-f-l09": "B:f.hon-direction", "a0-f-l10": "N", "a0-f-l11": "V", "a0-f-l12": "N",
  "a0-m2-l1": "G:p.eunneun G:p.iga G:p.topic-subj",
  "a0-m2-l2": "G:p.eulreul G:p.e-place G:p.eseo",
  "a0-m2-l3": "R:e.ieyo G:e.ieyo G:q.intonation",
  "a0-m2-l4": "G:e.ayo R:e.ayo R:e.ayo",
  "a0-m2-l5": "G:e.seumnida G:e.seumnikka R:q.intonation G:e.imnida G:irr.l-seumnida",
  "a0-m2-l6": "G:neg.an G:neg.ji-anta G:neg.mot",
  "a0-m2-l7": "G:q.wh",
  "a0-m2-l8": "R:num.sino R:num.sino G:num.sino",
  "a0-m2-l9": "R:num.counter G:num.time G:num.which R:num.which",
  "a0-m3-l1": "F", "a0-m3-l2": "F", "a0-m3-l3": "F F", "a0-m3-l4": "R:p.loc-noun R:p.euro", "a0-m3-l5": "R:num.time F", "a0-m3-l6": "V", "a0-m3-l7": "V V",
  /* ---------- A1 ---------- */
  "a1-m1-l1": "G:t.past R:t.past R:t.past",
  "a1-m1-l2": "G:a.go-itda R:a.go-itda F",
  "a1-m1-l3": "G:c.go R:c.go R:c.go",
  "a1-m1-l4": "G:c.aseo R:c.aseo R:c.aseo",
  "a1-m1-l5": "G:c.jiman R:c.jiman R:c.jiman",
  "a1-m1-l6": "G:p.do R:p.do R:p.do",
  "a1-m1-l7": "G:p.buteo-kkaji R:p.buteo-kkaji R:p.buteo-kkaji",
  "a1-m1-l8": "S S S S",
  "a1-m2-l1": "R:num.which G:v.itda-eopda V",
  "a1-m2-l2": "F G:n.gi R:p.eulreul",
  "a1-m2-l3": "G:irr.h-eottae V R:p.e-time",
  "a1-m2-l4": "G:num.date F F",
  "a1-m2-l5": "G:p.e-time R:c.go R:p.e-time",
  "a1-m2-l6": "R:num.which R:num.which S",
  "a1-m3-l1": "G:a.go-sipda G:t.eul-geoyeyo G:p.dongan",
  "a1-m3-l2": "G:v.apeuda F F",
  "a1-m3-l3": "F G:a.eul-su-itda R:e.eulkkayo",
  "a1-m3-l4": "G:v.tada R:p.euro R:num.which",
  "a1-m3-l5": "R:a.go-sipda G:hon.bun F",
  "a1-m3-l6": "S S S S",
  /* ---------- A2 ---------- */
  "a2-m1-l1": "R:v.itda-eopda G:p.loc-noun R:p.loc-noun G:p.wa-gwa",
  "a2-m1-l2": "R:a.eul-su-itda R:a.eul-su-itda R:a.eul-su-itda G:a.eul-su-eopda",
  "a2-m1-l3": "G:a.aya-hada R:a.aya-hada R:a.aya-hada R:a.aya-hada R:a.aya-hada",
  "a2-m1-l4": "R:num.time F R:p.e-time V G:num.si-sigan",
  "a2-m1-l5": "G:e.eulkkayo R:e.eulkkayo R:e.eulkkayo F F",
  "a2-m1-l6": "F G:a.a-juseyo R:a.a-juseyo R:a.a-juseyo F",
  "a2-m1-l7": "G:num.counter R:num.counter R:num.counter V R:num.counter",
  "a2-m1-l8": "S S S S S",
  "a2-m2-l1": "R:t.eul-geoyeyo R:t.eul-geoyeyo R:t.eul-geoyeyo G:t.geoyeyo-guess S",
  "a2-m2-l2": "G:e.geot-gatda R:e.geot-gatda R:e.geot-gatda R:e.geot-gatda R:e.geot-gatda",
  "a2-m2-l3": "G:cmp.boda R:cmp.boda R:cmp.boda R:cmp.boda V",
  "a2-m2-l4": "G:c.ryeogo R:c.ryeogo R:c.ryeogo R:c.ryeogo R:c.ryeogo",
  "a2-m2-l5": "S S S S S",
  "a2-m3-l1": "G:a.a-bon-jeok R:a.a-bon-jeok R:a.a-bon-jeok R:a.a-bon-jeok R:a.a-bon-jeok",
  "a2-m3-l2": "G:irr.eu R:irr.eu V V R:c.aseo",
  "a2-m3-l3": "R:c.gi-ttaemune G:c.gi-ttaemune R:c.gi-ttaemune R:c.gi-ttaemune R:c.gi-ttaemune",
  "a2-m3-l4": "G:a.ajida R:a.ajida R:a.ajida R:a.ajida R:a.ajida",
  "a2-m3-l5": "S S S S S",
  "a2-m4-l1": "F V R:p.buteo-kkaji V G:n.neun-geol",
  "a2-m4-l2": "R:e.eulkkayo R:e.eulkkayo R:c.ryeogo G:e.eottaeyo-propose R:a.aya-hada",
  "a2-m4-l3": "R:a.a-juseyo F G:prag.refuse R:e.geot-gatda V",
  "a2-m4-l4": "F G:p.euro V R:p.loc-noun V",
  "a2-m4-l5": "S S S S S",
  "a2-m5-l1": "G:irr.d R:irr.d R:irr.d R:irr.d",
  "a2-m5-l2": "G:irr.reu R:irr.reu R:irr.reu R:irr.reu R:irr.reu",
  /* ---------- B1 ---------- */
  "b1-m1-l1": "G:m.adnominal R:m.adnominal R:m.adnominal R:m.adnominal R:m.adnominal R:m.adnominal",
  "b1-m1-l2": "G:n.neun-geot R:n.neun-geot R:n.neun-geot R:n.neun-geot R:n.neun-geot",
  "b1-m1-l3": "G:c.myeon R:c.myeon G:a.myeon-doeda R:a.myeon-doeda R:c.myeon",
  "b1-m1-l4": "G:e.asseumyeon R:e.asseumyeon R:e.asseumyeon R:e.asseumyeon V",
  "b1-m1-l5": "G:c.ado R:c.ado R:c.ado R:c.ado R:c.ado",
  "b1-m1-l6": "G:c.deorado R:c.deorado R:c.deorado R:c.deorado R:c.deorado",
  "b1-m1-l7": "G:ind.dago R:ind.dago R:ind.dago R:ind.dago R:ind.dago V",
  "b1-m1-l8": "G:ind.rago R:ind.rago R:ind.rago R:ind.rago R:ind.rago",
  "b1-m1-l9": "S S S S S",
  "b1-m2-l1": "G:c.eunikka R:c.eunikka R:c.eunikka R:c.eunikka R:c.eunikka",
  "b1-m2-l2": "G:c.neunde R:c.neunde R:c.neunde R:c.neunde R:c.neunde R:c.neunde",
  "b1-m2-l3": "G:c.geona R:c.geona F R:c.geona R:c.geona",
  "b1-m2-l4": "G:a.giro R:a.giro R:a.giro R:a.giro R:a.giro",
  "b1-m2-l5": "G:c.gi-wihae R:c.gi-wihae R:c.gi-wihae R:c.gi-wihae R:c.gi-wihae",
  "b1-m2-l6": "G:c.eulsurok R:c.eulsurok R:c.eulsurok R:c.eulsurok R:c.eulsurok",
  "b1-m2-l7": "S S S S S",
  "b1-m3-l1": "G:e.neyo R:e.neyo R:e.neyo R:e.neyo R:e.neyo",
  "b1-m3-l2": "G:e.deorago R:e.deorago R:e.deorago R:e.deorago R:e.deorago",
  "b1-m3-l3": "G:e.na-boda R:e.na-boda R:e.na-boda R:e.na-boda R:e.na-boda",
  "b1-m3-l4": "G:e.janayo R:e.janayo R:e.janayo R:e.janayo R:e.janayo",
  "b1-m3-l5": "G:e.l-tende R:e.l-tende R:e.l-tende R:e.l-tende R:e.l-tende",
  "b1-m3-l6": "S S S S S",
  "b1-m4-l1": "G:p.e-ttareumyeon V F V G:w.headline",
  "b1-m4-l2": "G:e.hapsyo-full R:e.seumnikka R:e.hapsyo-full R:e.hapsyo-full R:irr.l-seumnida",
  "b1-m4-l3": "G:p.e-daehae F F V N",
  "b1-m4-l4": "F R:c.gi-ttaemune F F N",
  "b1-m4-l5": "F F G:c.neun-banmyeon V F",
  "b1-m4-l6": "S S S S S",
  /* ---------- B2 ---------- */
  "b2-m1-l1": "G:ind.deixis R:ind.deixis R:ind.deixis R:ind.deixis R:ind.deixis",
  "b2-m1-l2": "R:ind.dago G:ind.report-verbs R:ind.report-verbs R:ind.report-verbs R:ind.report-verbs",
  "b2-m1-l3": "G:ind.dagoyo G:ind.damyeonseo G:ind.danini R:ind.dagoyo G:ind.danikka",
  "b2-m1-l4": "G:ind.contract R:ind.contract R:ind.contract R:ind.contract R:ind.contract",
  "b2-m1-l5": "R:ind.dago G:ind.dago-hadeora G:ind.dadeonde V R:p.e-ttareumyeon",
  "b2-m1-l6": "G:m.sem R:m.sem G:m.l-riga-eopda G:m.l-beophada R:m.l-riga-eopda",
  "b2-m2-l1": "G:w.handa R:w.handa R:w.handa R:w.handa R:w.handa",
  "b2-m2-l2": "R:n.gi G:n.eum R:n.neun-geot G:m.daneun R:m.daneun",
  "b2-m2-l3": "V V V V V",
  "b2-m2-l4": "F F F F F",
  "b2-m2-l5": "S S S S S",
  "b2-m3-l1": "R:p.e-ttareumyeon V V V G:m.l-jeonmang",
  "b2-m3-l2": "G:p.euro-inhae V V F F",
  "b2-m3-l3": "N G:m.geoseuro R:ind.report-verbs F F",
  "b2-m3-l4": "F F G:c.goja F F",
  "b2-m3-l5": "R:ind.rago F R:e.geot-gatda R:p.euro-inhae F",
  "b2-m3-l6": "S S S F G:a.a-duda",
  "b2-m4-l1": "F F F F F", "b2-m4-l2": "F F F F V", "b2-m4-l3": "F F F F F", "b2-m4-l4": "F F F F F",
  "b2-m5-l1": "F F F F G:a.a-boida",
  "b2-m5-l2": "F F F F F",
  "b2-m5-l3": "G:c.damyeon F F F F",
  "b2-m5-l4": "S S S S S", "b2-m5-l5": "S S S S S S",
  "b2-m6-l1": "G:m.iran F F V",
  "b2-m6-l2": "F V F F",
  "b2-m6-l3": "R:e.deorago G:e.geodeunyo N V",
  "b2-m6-l4": "F F F F",
  "b2-m7-l1": "V R:ind.contract V R:e.janayo",
  "b2-m7-l2": "F F F F",
  "b2-m7-l3": "R:m.geoseuro V R:ind.report-verbs F",
  "b2-m7-l4": "G:c.euni F F F",
  /* ---------- C1 ---------- */
  "c1-m1-l1": "V V V V V",
  "c1-m1-l2": "R:e.geot-gatda G:m.l-piryo-eopda V V G:m.pyeon",
  "c1-m1-l3": "F V V V F",
  "c1-m1-l4": "R:c.neun-banmyeon V V V G:m.ragibodaneun",
  "c1-m1-l5": "V V G:m.eun-bawa-gachi V V",
  "c1-m1-l6": "S S S S S",
  "c1-m2-l1": "R:p.e-ttareumyeon F R:m.sem G:c.gineunkeoyeong G:m.l-mando-hada",
  "c1-m2-l2": "R:a.aya-hada V G:m.aya-mattanghada G:m.l-subakke F",
  "c1-m2-l3": "F F F F F",
  "c1-m2-l4": "G:m.neun-jul-alda G:a.gon-hada G:m.deuthada G:m.l-ppun V",
  "c1-m2-l5": "R:m.geoseuro R:m.geoseuro G:m.paakdoenda G:m.neunde-geuchida F",
  "c1-m2-l6": "N N N N G:m.eun-ba-itda",
  "c1-m3-l1": "R:m.geoseuro R:ind.report-verbs R:m.geoseuro G:c.neun-gaunde V",
  "c1-m3-l2": "F R:e.geodeunyo G:m.lkka-sipda G:m.gineun-hada F",
  "c1-m3-l3": "R:m.ragibodaneun R:e.asseumyeon F F F",
  "c1-m3-l4": "F F G:m.cheukmyeon G:m.l-yeoji F",
  "c1-m3-l5": "F F F G:m.eseo-biroseda G:p.iyamallo",
  "c1-m4-l1": "G:w.neunga F G:m.dago-haeseo R:m.l-ppun F",
  "c1-m4-l2": "F R:p.e-ttareumyeon G:ind.daneun-geosida G:m.euro-bol-su F",
  "c1-m4-l3": "G:m.l-manhada G:m.gieneun F F F",
  "c1-m4-l4": "F F R:m.geoseuro R:m.paakdoenda F",
  "c1-m4-l5": "F G:c.dorok G:c.l-gyeongu F F",
  "c1-m5-l1": "F F F G:m.gi-ilsu G:c.tase",
  "c1-m5-l2": "F G:m.chuse G:m.gie-ireuda R:m.ragibodaneun F",
  "c1-m5-l3": "G:hon.indirect R:hon.indirect N N G:e.neunjiyo",
  "c1-m5-l4": "F F G:m.neunde-daehae G:m.gi-nareum F",
  /* ---------- C2 ---------- */
  "c2-m1-l1": "F R:e.geot-gatda F F R:m.paakdoenda",
  "c2-m1-l2": "F R:a.ge-doeda F F F",
  "c2-m1-l3": "V V V V F",
  "c2-m1-l4": "V V V V V",
  "c2-m1-l5": "N G:p.cheoreom G:m.machi F F",
  "c2-m1-l6": "F F F F F",
  "c2-m2-l1": "F R:m.geoseuro R:m.euro-bol-su F F",
  "c2-m2-l2": "G:w.hayeoya R:a.eul-su-itda G:w.anihada G:w.e-hanhayeo G:w.geoseuro-bonda",
  "c2-m2-l3": "V V F R:m.l-jeonmang R:m.geoseuro",
  "c2-m2-l4": "N N N N F",
  "c2-m2-l5": "F F F F F", "c2-m2-l6": "F F F F F",
  "c2-m3-l1": "F F F F F", "c2-m3-l2": "F F F F F", "c2-m3-l3": "F F F F F", "c2-m3-l4": "F F F F F",
  "c2-m4-l1": "F G:m.neun-de-itda F R:c.goja F",
  "c2-m4-l2": "F F R:m.geoseuro R:m.euro-bol-su F",
  "c2-m4-l3": "F F F F F", "c2-m4-l4": "F F F F F",
  "c2-m5-l1": "F F F F F",
  "c2-m5-l2": "F R:m.pyeon F F R:m.ragibodaneun",
  "c2-m5-l3": "F F F F F", "c2-m5-l4": "N N N N N", "c2-m5-l5": "F F F F F F",
  /* ---------- 敬语学院 ---------- */
  "hon-h01": "G:hon.banmal-jondaet", "hon-h02": "G:hon.speech-levels", "hon-h03": "G:hon.formal-vs-polite", "hon-h04": "G:hon.si",
  "hon-h05": "G:hon.euseyo", "hon-h06": "G:hon.si-tense", "hon-h07": "G:hon.special-verbs", "hon-h08": "G:hon.eotteoke-doeseyo",
  "hon-h09": "G:hon.humble-verbs", "hon-h10": "G:hon.kkeseo", "hon-h11": "G:hon.a-deurida", "hon-h12": "G:hon.gyesida",
  "hon-h13": "G:hon.jeo-jeohui", "hon-h14": "V", "hon-h15": "G:hon.banmal-endings", "hon-h16": "F", "hon-h17": "F", "hon-h18": "F", "hon-h19": "F", "hon-h20": "S",
  /* ---------- Business Korean ---------- */
  "biz-bk01": "F G:a.ge-doeda F", "biz-bk02": "V V F", "biz-bk03": "F F G:e.aseoyo", "biz-bk04": "F F F", "biz-bk05": "F F G:e.jyo",
  "biz-bk06": "F F F", "biz-bk07": "R:e.geot-gatda F F", "biz-bk08": "F F F", "biz-bk09": "F F F", "biz-bk10": "F F F",
  "biz-bk11": "F F R:e.geot-gatda", "biz-bk12": "F R:a.eul-su-itda R:e.geot-gatda", "biz-bk13": "F F F", "biz-bk14": "R:c.ryeogo F F",
  "biz-bk15": "F F F", "biz-bk16": "F F F", "biz-bk17": "F F F", "biz-bk18": "R:m.daneun F F", "biz-bk19": "F F F", "biz-bk20": "G:a.a-oda F N"
};

/* 解析 + 校验：每个 R 必须指向存在的 G；每个 G 只能有一个主条目 */
(function () {
  const idx = {}, owner = {}, problems = [];
  Object.keys(KJ_CENSUS_RAW).forEach(lid => {
    KJ_CENSUS_RAW[lid].split(/\s+/).forEach((tok, i) => {
      const [cat, gid] = tok.split(":");
      const ref = lid + "::" + i;
      idx[ref] = { cat, gid: gid || null };
      if (cat === "G" || cat === "B") { if (owner[gid]) problems.push(`语法 ID ${gid} 有两个主条目：${owner[gid]} / ${ref}`); else owner[gid] = ref; }
    });
  });
  Object.keys(idx).forEach(ref => { const e = idx[ref]; if (e.cat === "R" && !owner[e.gid]) problems.push(`${ref} 指向不存在的语法 ID ${e.gid}`); });
  window.KJ_CENSUS = idx;            // ref → {cat, gid}
  window.KJ_GRAMMAR_OWNER = owner;   // gid → 主条目 ref
  window.KJ_CENSUS_PROBLEMS = problems;
})();
