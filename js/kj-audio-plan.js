/* 听力安排页 + 每课音频状态（五类分开写：可播放 / 已确认真人 / 合成 / 仅外链 / 缺失） */
(function () {
  "use strict";
  const P = KJ_AUDIO_PLAN, A = { clips: () => window.kjAudioDB.clips(), file: i => window.kjAudioDB.file(i) }, BY = {}; KJ_AUDIO_BOOKS.forEach(b => { BY[b.id] = b; if (P.links.dead[b.id]) b.linkNote = P.links.dead[b.id]; });
  const lvOf = id => { const s = window.kjRoute && kjRoute.stage(id); return s ? s.lv : kjClipLevel(id); };
  /* 每级有多少：听力题（合成语音）和真实节目任务分开数 */
  window.kjListenCounts = () => { const r = {}; ["A0", "A1", "A2", "B1", "B2", "C1", "C2"].forEach(l => { r[l] = { q: 0, ext: 0 }; }); Object.values(LESSONS).forEach(l => ((l.practice && l.practice.exercises) || []).forEach(e => { const x = r[lvOf(l.id)]; if (x && e.type === "listening-choice") x.q++; })); (window.KJ_EXTERNAL_TASKS || []).forEach(t => { if (r[t.row]) r[t.row].ext++; }); return r; };
  window.kjLessonAudioStatus = async function (id) {
    const l = LESSONS[id], clips = (await A.clips()).filter(c => c.lesson === id), r = { play: [], human: 0, missing: [], ext: [], tts: 0 };
    for (const c of clips) { const f = await A.file(c.id).catch(() => null); if (f && f.blob && f.blob.size) { r.play.push(c); if (c.voice === "human") r.human++; } else r.missing.push(c); }
    const have = new Set((await A.clips()).map(c => c.src));
    r.ext = KJ_AUDIO_BOOKS.filter(b => b.url && !have.has(b.id) && !P.links.dead[b.id] && (b.units || []).some(u => u[1] === id));
    r.tts = ((l && l.practice && l.practice.exercises) || []).filter(e => e.audioText).length; return r;
  };
  const _show = showLessonScreen;
  window.showLessonScreen = function (id, o) {
    _show(id, o); document.querySelectorAll(".kj-audio-state").forEach(e => e.remove()); const sec = document.getElementById("section-pronunciation"); if (!sec || !LESSONS[id]) return;
    kjLessonAudioStatus(id).then(r => {
      if (typeof currentLessonId !== "undefined" && currentLessonId && currentLessonId !== id) return; document.querySelectorAll(".kj-audio-state").forEach(e => e.remove());
      const d = document.createElement("details"); d.className = "kj-card kj-audio-state"; d.appendChild(Object.assign(document.createElement("summary"), { textContent: `🔈 这一课的声音：录音 ${r.play.length} 段（确认真人 ${r.human}）· 其余用合成语音` }));
      [["已绑定、可以播放", r.play.length + " 段"], ["其中你听过、确认是真人", r.human + " 段"], ["合成语音（带声音的练习）", r.tts + " 题"], ["只有外部链接、还没导入", r.ext.length ? r.ext.map(b => b.title).join("、") : "没有"], ["缺失（有资料，找不到音频文件）", r.missing.length ? r.missing.map(c => c.title || c.name).join("、") : "没有"]].forEach(([a, b]) => { const w = kjEl("div", "kj-au-count"); w.appendChild(kjEl("span", "", a)); w.appendChild(kjEl("b", "", b)); d.appendChild(w); });
      d.appendChild(kjEl("div", "kj-sub", "整章录音不会拿来当某一句播放。文件名像官方教材，也不代表已确认是真人。")); d.appendChild(kjBtn("看听力安排", "kj-link", () => kjOpen("kj-audio-plan"))); sec.parentNode.insertBefore(d, sec);
    }).catch(() => 0);
  };
  kjRegisterRoute("kj-audio-plan", function () {
    const body = kjScreen("kj-audio-plan", "듣기 순서", "免费听力安排", "真人听力", () => kjOpen("kj-audio")); kjSavePos("kj-audio-plan"); body.appendChild(kjEl("div", "zone-intro", P.note));
    const n = kjListenCounts(), slot = kjEl("div"); body.appendChild(slot);
    A.clips().catch(() => []).then(cs => P.stages.forEach(s => {
      const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", s.lv)); c.appendChild(kjEl("div", "", s.do)); const ul = kjEl("ul"); s.tasks.forEach(t => ul.appendChild(kjEl("li", "", t))); c.appendChild(ul);
      s.books.forEach(id => { const m = cs.filter(k => k.src === id), w = kjEl("div", "kj-au-count"); w.appendChild(kjEl("span", "", BY[id].title + "（" + BY[id].ed + "）")); w.appendChild(kjEl("b", "", m.length ? `已导入 ${m.length} 段，确认真人 ${m.filter(k => k.voice === "human").length}` : BY[id].own ? "用你自己的 MP3，还没导入" : "仅可外链，要登录下载")); c.appendChild(w); });
      s.lv.split("–").forEach(l => c.appendChild(kjEl("div", "kj-sub", `${l} 站内：听力题 ${n[l].q} 道（合成语音）+ 真实节目任务 ${n[l].ext} 个`)));
      if (s.gap) c.appendChild(kjEl("div", "kj-note", "还没补齐：" + s.gap));
      c.appendChild(s.ext ? kjBtn("打开真实节目任务", "kj-chip", () => kjOpen("kj-external")) : kjBtn("下载和导入", "kj-chip", () => kjOpen("kj-audio-books"))); slot.appendChild(c);
    }));
    const k = kjEl("div", "kj-card"); k.appendChild(kjEl("div", "kj-h2", `外部链接核对（${P.links.checked}）`)); k.appendChild(kjEl("div", "", "教材页：" + P.links.ok)); k.appendChild(kjEl("div", "", "许可：公共许可第 4 类——注明出处、不得商用、不得改动。所以只能自己下载、自己用，不要传到公开网站。Vitamin Korean 是商业出版教材，录音只能自己学习用，不能上传。"));
    Object.entries(P.links.dead).forEach(([id, t]) => k.appendChild(kjEl("div", "kj-note", BY[id].title + "：无法核实。" + t))); k.appendChild(kjEl("div", "kj-note", "TOPIK 第 91 回：无法核实。" + P.links.part.topik91)); k.appendChild(kjEl("div", "", "节目任务：" + P.links.ext + P.links.extPart));
    k.appendChild(kjEl("div", "kj-sub", "TOPIK II 模考和教学分开：模考交卷后才显示原文和解析。站内试卷是原创模拟卷，用合成语音，分数不代表官方成绩。")); body.appendChild(k);
  });
})();
