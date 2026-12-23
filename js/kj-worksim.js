/* =====================================================================
   kj-worksim.js — 职场连续对话的页面
   每个情境三轮：第 1 轮有中文提示 + 句子骨架；第 2 轮只有中文提示；第 3 轮只听对方说。
   第 2、3 轮对方的说法会随机换。没有自动评分：先答，再看示范，自己判断。
   进度存 STORAGE_BUSINESS.workSims（原有的薪资模拟记录不动）。
   ===================================================================== */
(function () {
  const S = () => { const s = readJSON(STORAGE_BUSINESS, {}); s.workSims = s.workSims || {}; return s; };
  const W = s => writeJSON(STORAGE_BUSINESS, s);
  const rec = (s, id) => (s.workSims[id] = s.workSims[id] || { level: 1, runs: [], who: null, cur: null });
  const LV = { 1: "第 1 轮：中文提示 + 句子骨架", 2: "第 2 轮：只有中文提示", 3: "第 3 轮：没有提示" };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const END_ZH = { "합쇼체": "합쇼체（-습니다，正式）", "해요체": "해요체（-아/어요，客气）", "해체": "해체（반말，随便）" };

  /* 六个辨别点。返回 [{q, opts, ans, why}]，测试脚本也直接调用 */
  window.kjWhoQuiz = function (sim, w) {
    const name = { me: "我（" + sim.me.replace("（你）", "") + "）", you: "对方（" + sim.you + "）", boss: "我的经理（팀장）", upper: "部长（부장）", third: "另一位同事（不在刚才的对话里）", none: "句子里没有「给谁 / 对谁」" };
    const p4 = ans => { const pool = ["me", "you", "boss", "third"].filter(k => !(k === "boss" && sim.you === "팀장")); if (!pool.includes(ans)) pool.push(ans); return pool.map(k => name[k]); };
    const yn = ["有", "没有"];
    return [
      { q: "这句话是谁说的？", opts: [name.me, name.you], ans: name[w.sp] },
      { q: "对谁说的？", opts: p4(w.to), ans: name[w.to] },
      { q: "动作是谁做（或要谁做）？", opts: p4(w.act), ans: name[w.act] },
      { q: "动作的对象（给谁 / 对谁）是？", opts: p4(w.tgt).concat(w.tgt === "none" ? [] : [name.none]), ans: name[w.tgt] },
      { q: "有没有抬高动作主语的敬语（主体敬语）？", opts: yn, ans: w.hon ? "有" : "没有", why: w.hon ? "敬语在：" + w.hon : "主语后面没有 께서，动词里也没有 -(으)시-。" },
      { q: "有没有放低自己、抬高对象的谦语？", opts: yn, ans: w.hum ? "有" : "没有", why: w.hum ? "谦语在：" + w.hum : "没有 드리다、말씀드리다、저 / 제 这类说法。" },
      { q: "句尾是哪种语体？", opts: Object.values(END_ZH), ans: END_ZH[w.end] }
    ];
  };

  kjRegisterRoute("kj-worksim", function (params) {
    params = params || {};
    const sim = KJ_WS_RAW.find(x => x.id === params.id);
    if (!sim) return home();
    if (params.tab === "who") return who(sim);
    if (params.tab === "extra" && (window.KJ_WS_EXTRA || {})[sim.id]) return extra(sim);
    if (params.lv) return run(sim, +params.lv);
    return detail(sim);
  });

  function home() {
    const body = kjScreen("kj-worksim", "직장 대화 이어 가기", "职场连续对话：14 个情境", "职场韩语", () => kjOpen("kj-course", { courseId: "business" }));
    kjSavePos("kj-worksim");
    const n = kjEl("div", "zone-intro");
    setRichText(n, "每个情境做三轮，提示一轮比一轮少：**中文 + 骨架 → 只有中文 → 没有提示**。第 2 轮开始，对方的说法会换。\n\n公司、人名、金额全部虚构，只练语言。对方的声音是合成语音，不是真人录音。");
    body.appendChild(n);
    const s = S();
    KJ_WS_RAW.forEach(sim => {
      const r = s.workSims[sim.id] || {}; const done = (r.runs || []).map(x => x.lv); const top = done.length ? Math.max(...done) : 0;
      const row = kjBtn("", "kj-lesson-row", () => kjOpen("kj-worksim", { id: sim.id }));
      row.appendChild(kjEl("span", "kj-code", sim.lv)); row.appendChild(kjEl("span", "", sim.tz + " · " + sim.t));
      row.appendChild(kjEl("span", "kj-pill" + (top === 3 ? " is-good" : ""), r.cur ? "进行中" : top ? "完成第 " + top + " 轮" : "未开始"));
      body.appendChild(row);
    });
  }
  function detail(sim) {
    const body = kjScreen("kj-worksim", sim.t, sim.tz, "职场连续对话", () => kjOpen("kj-worksim"));
    kjSavePos("kj-worksim", { id: sim.id });
    const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", "场景")); c.appendChild(kjEl("div", "", sim.sit));
    c.appendChild(kjEl("div", "kj-sub", `你：${sim.me.replace("（你）", "")}　对方：${sim.you}`)); body.appendChild(c);
    const r = rec(S(), sim.id);
    if (r.cur) body.appendChild(kjBtn(`⏯ 继续（${LV[r.cur.lv]}，第 ${r.cur.i + 1}/${sim.turns.length} 句）`, "kj-btn", () => kjOpen("kj-worksim", { id: sim.id, lv: r.cur.lv })));
    [1, 2, 3].forEach(lv => body.appendChild(kjBtn(LV[lv] + ((r.runs || []).some(x => x.lv === lv) ? "　✓ 做过" : ""), "kj-lesson-row", () => { const s = S(); rec(s, sim.id).cur = null; W(s); kjOpen("kj-worksim", { id: sim.id, lv }); })));
    body.appendChild(kjBtn("🧭 谁说、对谁、谁做、敬谁：辨别练习" + (r.who ? `　上次 ${r.who.ok}/${r.who.n}` : ""), "kj-lesson-row", () => kjOpen("kj-worksim", { id: sim.id, tab: "who" })));
    if ((window.KJ_WS_EXTRA || {})[sim.id]) body.appendChild(kjBtn("🎯 加练：突然追问、复述数字、澄清、换对象说、会后邮件" + (retestDue(r) ? "　⏰ 该复测了" : ""), "kj-lesson-row", () => kjOpen("kj-worksim", { id: sim.id, tab: "extra" })));
    const last = (r.runs || []).slice(-1)[0];
    if (last) { const c2 = kjEl("div", "kj-card"); c2.appendChild(kjEl("div", "kj-h2", "上次的回答 · " + last.at)); last.ans.forEach((a, i) => { c2.appendChild(kjEl("div", "kj-ko", `${i + 1}. ${a.text || "（只口头回答）"}`)); c2.appendChild(kjEl("div", "kj-sub", a.ok ? "自评：说到了" : "自评：要再练")); }); body.appendChild(c2); }
  }
  function run(sim, lv) {
    const s = S(); const r = rec(s, sim.id);
    if (!r.cur || r.cur.lv !== lv) { r.cur = { lv, i: 0, ans: [], pick: sim.turns.map(t => (lv === 1 ? 0 : Math.floor(Math.random() * t.a.length))) }; W(s); }
    const cur = r.cur, t = sim.turns[cur.i], line = t.a[cur.pick[cur.i]] || t.a[0];
    const body = kjScreen("kj-worksim", sim.t, `${sim.tz} · ${LV[lv]}`, "这个情境", () => kjOpen("kj-worksim", { id: sim.id }));
    kjSavePos("kj-worksim", { id: sim.id, lv });
    body.appendChild(kjEl("div", "kj-sub", `第 ${cur.i + 1} / ${sim.turns.length} 句`));
    if (cur.i) { const h = document.createElement("details"); h.className = "kj-card"; h.appendChild(Object.assign(document.createElement("summary"), { textContent: "前面说到哪了" }));
      for (let k = 0; k < cur.i; k++) { const l = sim.turns[k].a[cur.pick[k]] || sim.turns[k].a[0]; h.appendChild(kjEl("div", "kj-ko", `${sim.you}：${l[0]}`)); h.appendChild(kjEl("div", "kj-ko", "나：" + (cur.ans[k] && cur.ans[k].text || sim.turns[k].m))); } body.appendChild(h); }
    const c = kjSimTTSLine(line[0], lv === 3); c.firstChild.textContent = `🔊 ${sim.you} · 合成语音（TTS，非真人录音）`;
    if (lv < 3) c.appendChild(kjEl("div", "kj-sub", line[1]));
    body.appendChild(c);
    const mine = kjEl("div", "kj-card"); mine.appendChild(kjEl("div", "kj-h2", "轮到你说"));
    if (lv < 3) mine.appendChild(kjEl("div", "kj-ws-hint", "要做的事：" + t.hint));
    if (lv === 1) mine.appendChild(kjEl("div", "kj-ko kj-ws-frame", t.frame));
    kjSimRecorder(mine);
    let text = cur.draft || "";
    mine.appendChild(kjSimTextArea("先大声说，再写下来（只存在本机）", text, v => { text = v; const x = S(); const q = rec(x, sim.id); if (q.cur) { q.cur.draft = v; W(x); } }, 2));
    const show = kjBtn("看示范", "check-btn", () => {
      show.remove();
      const fb = kjEl("div", "kj-open-fb");
      if (lv === 3) { fb.appendChild(kjEl("div", "kj-ko", `${sim.you}：${line[0]}`)); fb.appendChild(kjEl("div", "kj-sub", line[1] + "　→　" + t.hint)); }
      const d = kjEl("div", "kj-ko", t.m); d.appendChild(makeSpeakButton(t.m)); fb.appendChild(d); fb.appendChild(kjEl("div", "kj-sub", t.mz));
      const bb = kjBreakdownButton(t.m); if (bb) fb.appendChild(bb);
      fb.appendChild(kjEl("div", "kj-note", "检查点：" + t.p + "（示范只是一种说法，意思到了、对象和语气合适就可以。）"));
      const row = kjEl("div", "kj-row");
      [["我说到了", true], ["要再练", false]].forEach(([lab, ok]) => row.appendChild(kjBtn(lab, ok ? "kj-btn" : "kj-btn kj-btn-ghost", () => {
        const x = S(); const q = rec(x, sim.id); if (!q.cur) return;
        q.cur.ans[q.cur.i] = { text: text.trim(), ok }; q.cur.draft = "";
        if (q.cur.i + 1 < sim.turns.length) { q.cur.i++; W(x); return kjOpen("kj-worksim", { id: sim.id, lv }); }
        q.runs = (q.runs || []).concat([{ lv, at: kjToday(), ans: q.cur.ans }]).slice(-6); q.cur = null; W(x);
        showToast(lv < 3 ? "这一轮完成。下一轮提示会更少。" : "三轮都走完了。"); kjOpen("kj-worksim", { id: sim.id });
      })));
      fb.appendChild(row); mine.appendChild(fb);
    });
    mine.appendChild(show); body.appendChild(mine);
  }
  /* 第三轮做完三天后，再不看提示走一遍 */
  const DAY = 864e5, lastL3 = r => (r.runs || []).filter(x => x.lv === 3).slice(-1)[0];
  const retestDue = r => { const l = lastL3(r || {}), n = l && Date.parse(l.at); return !!(n && Date.now() - n >= 3 * DAY && (r.runs || []).filter(x => x.lv === 3).length < 2); };
  window.kjWorkRetestDue = () => { const s = S(); return KJ_WS_RAW.filter(x => retestDue(s.workSims[x.id])).map(x => x.id); };
  function extra(sim) {
    const X = (window.KJ_WS_EXTRA || {})[sim.id], body = kjScreen("kj-worksim", sim.t, "加练：追问、复述、换说法、会后邮件", "这个情境", () => kjOpen("kj-worksim", { id: sim.id })); kjSavePos("kj-worksim", { id: sim.id, tab: "extra" });
    body.appendChild(kjEl("div", "kj-note", "先自己说、自己写，再打开参考。参考只是一种说法。人名、金额、公司都是虚构的；没核实以前不答应退款或付款日期。"));
    const card = (t, task, key, refs, rows) => { const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", t)); (Array.isArray(task) ? task : [task]).forEach(x => c.appendChild(typeof x === "string" ? kjEl("div", "", x) : x));
      const r = rec(S(), sim.id).extra || {}; c.appendChild(kjSimTextArea("我的回答（只存在本机）", r[key] || "", v => { const s = S(), q = rec(s, sim.id); (q.extra = q.extra || {})[key] = v; W(s); }, rows || 2));
      const b = kjBtn("看参考", "check-btn", () => { b.remove(); refs.forEach(([lab, ko, zh]) => { if (lab) c.appendChild(kjEl("div", "kj-sub", lab)); const d = kjEl("div", "kj-ko kj-pre", ko); if (!/\n/.test(ko)) d.appendChild(makeSpeakButton(ko)); c.appendChild(d); c.appendChild(kjEl("div", "kj-sub", zh)); }); }); c.appendChild(b); body.appendChild(c); };
    const heard = kjBtn("🔊 听对方追问（合成语音）", "kj-btn", () => kjSound.play(X.f[0])), show = kjBtn("看文字", "kj-btn kj-btn-ghost", () => { show.replaceWith(kjEl("div", "kj-ko", X.f[0] + "　" + X.f[1])); });
    card("① 突然追问（没有提示）", ["对方多问了一句。先听，马上口头回答。", heard, show], "f", [["", X.fm[0], X.fm[1]]]);
    const np = kjBtn("🔊 听一遍（合成语音）", "kj-btn", () => kjSound.play(X.n[0])); card("② 复述金额、数量和时间", ["听完用自己的话复述，关键数字一个都不能错。", np], "n", [["要抓住：" + X.n[2], X.n[0], X.n[1]]]);
    card("③ 没听清，请对方澄清", "只问你没把握的那一点，不要说“再说一遍全部”。中文意思：" + X.c[1], "c", [["", X.c[0], X.c[1]]]);
    card("④ 同一个意思，换说话对象", ["对同事：" + X.p[1], "对经理：" + X.b[1]], "pb", [["对同事（해요体）", X.p[0], X.p[1]], ["对经理（합쇼体）", X.b[0], X.b[1]]], 3);
    card("⑤ 会后邮件", "写清楚：主题、现在的情况、谁做什么、什么时候。没确认的事要写明没确认。", "m", [["", X.m[0], X.m[1]]], 6);
    const r = rec(S(), sim.id), c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", "⑥ 三天后复测")); c.appendChild(kjEl("div", "", retestDue(r) ? "到时间了。不看笔记，直接走第 3 轮。" : lastL3(r) ? "第 3 轮已做过。三天后再走一遍，看还说不说得出来。" : "先做完第 3 轮，三天后这里会提醒你复测。")); if (retestDue(r)) c.appendChild(kjBtn("开始复测", "check-btn", () => { const s = S(); rec(s, sim.id).cur = null; W(s); kjOpen("kj-worksim", { id: sim.id, lv: 3 }); })); body.appendChild(c);
  }
  function who(sim) {
    const body = kjScreen("kj-worksim", "누가 · 누구에게", "谁说、对谁、谁做、敬谁", "这个情境", () => kjOpen("kj-worksim", { id: sim.id }));
    kjSavePos("kj-worksim", { id: sim.id, tab: "who" });
    body.appendChild(kjEl("div", "kj-note", "主体敬语（-(으)시-、께서）抬高「做动作的人」；谦语（드리다、저 / 제）放低自己、抬高「对象」。两个可以同时出现，也可以都没有。"));
    let n = 0, ok = 0, total = 0;
    [sim.who, KJ_WS_WHO2[sim.id]].forEach((w, wi) => {
      const c = kjEl("div", "kj-card"); const k = kjEl("div", "kj-ko", w.ko); k.appendChild(makeSpeakButton(w.ko)); c.appendChild(k); c.appendChild(kjEl("div", "kj-sub", w.zh));
      c.appendChild(kjEl("div", "kj-sub", w.to === "you" || w.to === "me" ? `情境：这是你和${sim.you}对话当中的一句。从内容判断是谁说的。` : `情境：对话结束后，你向${w.to === "boss" ? "经理" : "另一位同事"}转述。这里的「对方」仍然指${sim.you}。`));
      const qs = window.kjWhoQuiz(sim, w).slice(w.to === "you" || w.to === "me" ? 0 : 2)   /* 转述句已说明情境，不再问说话人和听话人 */; total += qs.length;
      qs.forEach(q => {
        c.appendChild(kjEl("div", "exercise-prompt-zh", q.q)); const o = kjEl("div", "mc-options"); let done = false;
        shuffle(q.opts).forEach(t => o.appendChild(kjBtn(t, "mc-option", e => {
          if (done) return; done = true; n++; const good = t === q.ans; if (good) ok++;
          [...o.children].forEach(b => { if (b.textContent === q.ans) b.classList.add("is-correct"); }); if (!good) e.currentTarget.classList.add("is-wrong"); if (q.why) o.after(kjEl("div", "kj-note", q.why));
          if (n === total) { const x = S(); rec(x, sim.id).who = { ok, n, at: kjToday() }; W(x); body.appendChild(kjEl("div", "kj-note", `做完了：${ok} / ${n}`)); }
        }))); c.appendChild(o);
      });
      body.appendChild(c);
    });
  }
})();
