/* =====================================================================
   kj-sound.js — 全站共用播放引擎
   音源顺序：① 已核实、逐句相同的真人录音 → ② 你指定的同一句录音（未确认）
            → ③ 你选的韩语合成声音 → ④ 设备自带的 ko-KR 声音 → 都没有：阅读模式
   · 没有韩语声音时不会改用外语声音念。
   · 同一时间只播一段；切题、连点、失败都不会叠声、卡住，也不会判错。
   ===================================================================== */
(function () {
  "use strict";
  const KEY = "kj_sound_v1", has = "speechSynthesis" in window;
  const DEF = { voice: "", vol: 1, rep: 1, gap: 0.8, rate: 0.9, slow: 0.75, checks: {}, tones: {} };
  const P = () => Object.assign({}, DEF, readJSON(KEY, {}));
  const set = o => writeJSON(KEY, Object.assign(P(), o));
  const isKoV = v => !!(v && v.lang && /^ko([-_]|$)/i.test(v.lang));
  const voices = () => has ? speechSynthesis.getVoices().filter(isKoV) : [];
  const pick = () => { const l = voices(), p = P().voice; return l.find(v => v.voiceURI === p) || l.find(v => /^ko[-_]kr$/i.test(v.lang)) || l[0] || null; };
  window.pickKoreanVoice = pick;
  /* 声音列表是异步加载的：等 voiceschanged，最多等 ms 毫秒 */
  const waitVoice = ms => new Promise(ok => {
    const v = pick(); if (v || !has) return ok(v);
    let t; const end = () => { clearTimeout(t); speechSynthesis.removeEventListener && speechSynthesis.removeEventListener("voiceschanged", on); ok(pick()); };
    const on = () => { if (pick()) end(); }; if (speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", on); t = setTimeout(end, ms || 1500);
  });

  /* ---------- 逐句匹配的录音 ---------- */
  /* 匹配键 = 句子本身 + 语气。空格、句中标点照样区分；只统一全角半角、引号和多余空白。
     「가요.」和「가요?」是两句话，绝不互相代替 */
  const parse = t => {
    let s = String(t || "").normalize("NFC").replace(/["'“”‘’「」『』]/g, "").replace(/…/g, ".").replace(/？/g, "?").replace(/！/g, "!").replace(/。/g, ".").replace(/[~～·]/g, " ");
    s = s.replace(/\s*([.,!?]+)\s*/g, (m, p) => /\?/.test(p) ? "? " : /!/.test(p) ? "! " : /\./.test(p) ? ". " : " ").replace(/\s+/g, " ").trim();
    const m = /^(.*?)\s*([.?!])?$/.exec(s); return { body: m[1], tone: { ".": "s", "?": "q", "!": "e" }[m[2]] || "n" };
  };
  const norm = t => { const p = parse(t); return p.body && p.body + "|" + p.tone; };
  /* 没写句末标点：名词短语当陈述；-요、-어 这类结尾两可，不猜 */
  const AMB = /(요|죠|지|어|아|여|해|야|네|래|까|니|냐|게|데|걸|든|대|자|나|가)$/;
  const sameTone = (a, b, body) => a === b || a + b === "ns" || a + b === "sn" ? a === b || !AMB.test(body) : false;
  /* 选段太长就不是单句（例如整章录音），不拿来代替一句话 */
  const segMax = t => 4 + (String(t).match(/[가-힣0-9]/g) || []).length * 0.9;
  const segOK = s => +s.b > +(s.a || 0) && s.b - (s.a || 0) <= segMax(s.text);
  const segKeys = s => { const p = parse(s.text), tone = s.tone || p.tone; if (!p.body) return []; return [{ body: p.body, tone }].concat((s.also || []).map(parse).filter(x => x.body && sameTone(x.tone, tone, x.body)).map(x => ({ body: x.body, tone: x.tone }))); };
  let index = null;
  async function build() {
    const m = new Map(); index = m; if (!window.kjAudioDB) return m;
    let clips = []; try { clips = await kjAudioDB.clips(); } catch (e) { return m; }
    if (index !== m) return index || build();   /* 建到一半音频库变了：重来 */
    clips.forEach(c => (c.segs || []).forEach(s => { if (!s.use || !segOK(s)) return; const human = c.voice === "human" && s.checked === true;
      segKeys(s).forEach(k => { if (!m.has(k.body)) m.set(k.body, []); m.get(k.body).push({ clip: c.id, a: s.a, b: s.b, human, tone: k.tone, toneOk: human && s.toneOk === true }); }); }));
    return m;
  }
  const match = async text => { const p = parse(text), l = ((index || await build()).get(p.body) || []).filter(x => sameTone(p.tone, x.tone, p.body)); return l.sort((a, b) => (b.toneOk - a.toneOk) || (b.human - a.human))[0] || null; };
  /* 音频库改动后，下次播放前重建索引 */
  const dirty = () => { index = null; };
  /* 记下这题实际听到了什么：听力题计分要看它 */
  const heard = (o, src) => { const b = o.btn && o.btn.closest && o.btn.closest(".exercise-box"); if (b) { b.dataset.heard = "1"; b.dataset.src = src.kind; if (b.dataset.tone) { b.dataset.toneOk = src.toneOk ? "1" : "0"; b.kjToneTag && b.kjToneTag(); } } };
  const ttsTone = v => { const t = v && P().tones[v.voiceURI]; return !!(t && t.q === "ok" && t.s === "ok"); };

  /* ---------- 播放 ---------- */
  let token = 0, au = null, url = null, timer = null, curBtn = null, keep = null, lastSrc = null;
  function clean() { clearTimeout(timer); if (au) { au.onended = au.onerror = au.ontimeupdate = null; try { au.pause(); } catch (e) {} au = null; } if (url) { URL.revokeObjectURL(url); url = null; } if (has) { try { speechSynthesis.cancel(); } catch (e) {} } if (curBtn) { curBtn.classList.remove("is-speaking"); curBtn = null; } }
  function stop() { token++; clean(); }
  function label(kind, name) {
    lastSrc = { kind, name }; let p = document.getElementById("kj-src-pill"); if (!p) { p = document.createElement("button"); p.type = "button"; p.id = "kj-src-pill"; p.addEventListener("click", () => window.kjOpen && kjOpen("kj-sound")); document.body.appendChild(p); }
    p.textContent = { human: "🎙 真人录音", user: "🎧 你的录音（待确认）", tts: "🔈 合成语音" }[kind] + (kind === "tts" && name ? " · " + name : ""); p.classList.add("is-on"); clearTimeout(label.t); label.t = setTimeout(() => p.classList.remove("is-on"), 3500);
  }
  async function playClip(m, rate, my, onStart) {
    const f = await kjAudioDB.file(m.clip); if (my !== token) return "cancel"; if (!f) throw new Error("missing");
    return new Promise((ok, no) => {
      au = new Audio(); url = URL.createObjectURL(f.blob); au.src = url; au.volume = P().vol; au.preservesPitch = true; au.playbackRate = rate;
      const end = r => { if (au) { au.ontimeupdate = au.onended = au.onerror = null; au.pause(); } au = null; if (url) { URL.revokeObjectURL(url); url = null; } ok(r); };
      au.onerror = () => { au = null; no(new Error("broken")); };
      au.onloadedmetadata = () => { if (my !== token) return ok("cancel"); au.currentTime = m.a || 0; Promise.resolve(au.play()).then(() => { if (my === token && onStart) onStart(); }).catch(e => { if (my !== token) ok("cancel"); else no(e); }); };
      au.ontimeupdate = () => { if (my !== token) return end("cancel"); if (m.b && au.currentTime >= m.b) end("end"); }; au.onended = () => end("end");
    });
  }
  function playTTS(text, v, rate, my, onStart) {
    return new Promise((ok, no) => {
      const u = new SpeechSynthesisUtterance(sanitizeForSpeech(text)); keep = u;      /* 留引用：Chrome 会回收还在念的句子 */
      u.lang = "ko-KR"; u.voice = v; u.rate = rate; u.volume = P().vol; let started = false, done = false; const fin = (f, x) => { if (done) return; done = true; clearInterval(w); f(x); };
      const t0 = Date.now(), max = 6000 + text.length * 450 / rate;
      const w = setInterval(() => { if (my !== token) return fin(ok, "cancel"); const d = Date.now() - t0; if (!started && d > 300 && speechSynthesis.speaking) begin(); if (!started && d > 5000 && !speechSynthesis.speaking) fin(no, new Error("no-start")); if (d > max) fin(ok, "end"); }, 250);
      const begin = () => { if (started) return; started = true; if (my === token && onStart) onStart(); };
      /* 有的浏览器不发 start；也有的没出声就立刻报「念完」。瞬间结束算没播出来，不算听过 */
      u.onstart = u.onboundary = begin; u.onend = () => { if (my !== token) return fin(ok, "cancel"); if (!started && Date.now() - t0 < 120) return fin(no, new Error("silent")); begin(); fin(ok, "end"); }; u.onerror = e => my !== token || /cancel|interrupt/.test(e.error || "") ? fin(ok, "cancel") : fin(no, new Error(e.error || "tts"));
      speechSynthesis.speak(u);
    });
  }
  /* 播一句。结果：end / cancel / fail。选中的录音坏了就退回合成，不会没声音又不说 */
  async function one(text, o, my) {
    const m = o.plain ? null : await match(text).catch(() => null); if (my !== token) return "cancel";
    const base = o.rate || P().rate;
    if (m) { try { return await playClip(m, o.slow ? P().slow : o.rate && o.rate < 0.8 ? o.rate : 1, my, () => { if (!o.quiet) label(m.human ? "human" : "user"); heard(o, { kind: m.human ? "human" : "user", toneOk: m.toneOk }); }); } catch (e) { if (my !== token) return "cancel"; if (!o.quiet) showToast("这段录音放不出来，先用合成语音。"); } }
    const v = await waitVoice(); if (my !== token) return "cancel"; if (!v) return "fail";
    try { return await playTTS(text, v, o.slow ? P().slow : base, my, () => { if (!o.quiet) label("tts", v.name); heard(o, { kind: "tts", toneOk: ttsTone(v) }); }); } catch (e) { return my !== token ? "cancel" : "fail"; }
  }
  async function seq(lines, o) {
    o = o || {}; stop(); const my = token; if (o.btn) { document.querySelectorAll(".speak-btn.is-speaking").forEach(b => b.classList.remove("is-speaking")); curBtn = o.btn; curBtn.classList.add("is-speaking"); }
    let r = "end"; const rep = o.exam ? 1 : o.rep || 1;
    for (let k = 0; k < rep && r === "end"; k++) for (let i = 0; i < lines.length && r === "end"; i++) {
      if (i || k) { await new Promise(z => { timer = setTimeout(z, (o.gap != null ? o.gap : P().gap) * 1000); setTimeout(z, 5000); }); if (my !== token) return "cancel"; }
      r = await one(lines[i], o, my);
    }
    if (my !== token) return "cancel";
    if (curBtn) { curBtn.classList.remove("is-speaking"); curBtn = null; }
    if (r === "fail") fallback(lines, o); return r;
  }
  /* 没声音 → 阅读模式。听力题改阅读后不计分、不进错题本 */
  function fallback(lines, o) {
    if (o.onfail) return o.onfail();
    const box = o.btn && o.btn.closest(".exercise-box"); if (!box) { showToast(pick() ? "韩语声音没有放出来，请再按一次；还是不行就去「声音设置」换一个。" : "这台设备没有韩语声音，现在只能看文字。安装方法在「声音设置」。"); return; }
    box.dataset.nosound = "1"; if (box.querySelector(".kj-noread")) return; const n = kjEl("div", "kj-note kj-noread", (pick() ? "韩语声音没有放出来。" : "这台设备没有可用的韩语声音。") + "可以改成阅读模式：能看到原文，但这题不计听力分。");
    n.appendChild(kjBtn("改成阅读模式", "kj-link", e => { box.dataset.reading = "1"; e.target.closest("button").replaceWith(kjEl("div", "kj-ko", lines.join(" / "))); }));
    n.appendChild(kjBtn("再试一次", "kj-link", () => { n.remove(); seq(lines, o); })); box.appendChild(n);
  }
  window.speak = function (text, btn, rate) { return seq([text], { btn, rep: P().rep, slow: rate === 0.55, rate: rate === 0.55 ? undefined : rate }); };
  const S = window.kjSound = { P, set, voices, pick, waitVoice, match, norm, parse, sameTone, segOK, segMax, dirty, ttsTone, rebuild: () => { index = null; return build(); }, play: (t, o) => seq([t], o), seq, stop, KEY, last: () => lastSrc, token: () => token };
  if (typeof BACKUP_STORAGE_KEYS !== "undefined" && !BACKUP_STORAGE_KEYS.includes(KEY)) BACKUP_STORAGE_KEYS.push(KEY);
  /* 离开页面、切换画面时停掉；不会带着上一题的声音进下一题 */
  addEventListener("pagehide", stop); document.addEventListener("visibilitychange", () => { if (document.hidden && !document.querySelector("[data-kj-exam]")) stop(); });
  const _rec = recordAnswerResult;
  window.recordAnswerResult = function (l, key, type, ok, d) { const b = window.kjLastExBox; if (b && b.dataset && /listen/.test(type || "") && (b.dataset.reading || b.dataset.nosound && !b.dataset.heard || b.dataset.tone && b.dataset.toneOk !== "1")) return; return _rec(l, key, type, ok, d); };
  /* 语调题（ex.tone）：没有听辨确认过的声源时只当示范，不计分 */
  const _bx = buildExerciseFromData;
  window.buildExerciseFromData = function (ex, key) {
    const el = _bx(ex, key); if (!ex.tone || !el || !el.dataset) return el; el.dataset.tone = parse(ex.audioText).tone;
    const t = kjEl("div", "kj-ex-tag kj-tone-tag"); el.kjToneTag = () => { t.innerHTML = ""; const good = el.dataset.toneOk === "1"; t.appendChild(kjEl("span", "", good ? "🎧 听语调（这个声音的语调已确认，计分）" : "🎧 听语调 · 示范题，不计分：这个声音的升降还没有人听过确认")); if (!good) t.appendChild(kjBtn("去听辨确认", "kj-link", () => kjOpen("kj-sound"))); };
    el.kjToneTag(); el.insertBefore(t, el.firstChild); return el;
  };

  /* ---------- 声音设置页 ---------- */
  const TESTS = ["세 시 반", "네 시 반", "세 시", "한 시", "두 시", "여섯 시", "열두 시", "십육", "육월", "시월", "읽어요", "같이", "좋아요", "합니다", "먹습니다", "한국어", "감사합니다"];
  const SAY = { "십육": "[심뉵]", "육월": "6 月写作 유월、读 [유월]；这里照字面念 육월，只用来检查机器怎么读", "시월": "[시월]（10 月，ㅂ 脱落）", "읽어요": "[일거요]", "같이": "[가치]", "좋아요": "[조아요]", "합니다": "[함니다]", "먹습니다": "[먹씀니다]", "한국어": "[한구거]", "감사합니다": "[감사함니다]", "여섯 시": "[여섣 씨]", "열두 시": "[열뚜 시]" };
  window.kjRegisterRoute && kjRegisterRoute("kj-sound", function () {
    const body = kjScreen("kj-sound", "소리 설정", "声音设置与发音检查", "首页", () => showDashboard()); kjSavePos("kj-sound");
    body.appendChild(kjEl("div", "zone-intro", "站内的 🔊 按这个顺序找声音：同一句的真人录音 → 你指定的录音 → 你选的韩语合成声音 → 设备自带的韩语声音。播放时左下角会写明用了哪一种。"));
    const card = kjEl("div", "kj-card"); body.appendChild(card); card.appendChild(kjEl("div", "kj-h2", "韩语合成声音"));
    const list = kjEl("div"); card.appendChild(list);
    const draw = async () => {
      list.innerHTML = ""; list.appendChild(kjEl("div", "kj-sub", "正在读取……")); await waitVoice(); const vs = voices(), cur = pick(); list.innerHTML = "";
      if (!vs.length) { list.appendChild(kjEl("div", "kj-wrong-sent", "这台设备没有韩语声音，所以 🔊 不会出声，听力题可以改成阅读模式。")); list.appendChild(kjEl("div", "kj-sub", "Windows：设置 → 时间和语言 → 语言 → 添加「한국어」，勾选语音包。iPhone：设置 → 辅助功能 → 朗读内容 → 声音 → 韩语。Android：设置 → 文字转语音 → 安装韩语语音数据。装好后重开浏览器。")); }
      vs.forEach(v => { const r = kjEl("div", "kj-row"); r.appendChild(kjBtn((cur && v.voiceURI === cur.voiceURI ? "✓ " : "") + v.name + (v.localService ? "" : "（需要联网）"), "scene-tab" + (cur && v.voiceURI === cur.voiceURI ? " is-active" : ""), () => { set({ voice: v.voiceURI }); draw(); })); r.appendChild(kjBtn("试听", "kj-link", e => { set({ voice: v.voiceURI }); seq(["안녕하세요. 지금 세 시 반이에요."], { btn: e.target, plain: true }).then(draw); })); list.appendChild(r); });
      list.appendChild(kjBtn("重新读取声音列表", "kj-link", draw)); list.appendChild(kjEl("div", "kj-sub", "浏览器没有提供男声 / 女声的资料，请用试听来选。"));
    }; draw();
    const c2 = kjEl("div", "kj-card"); body.appendChild(c2);
    const opt = (t, k, vals, f) => { c2.appendChild(kjEl("div", "kj-h2", t)); const r = kjEl("div", "kj-row"); vals.forEach(v => { const b = kjBtn(f(v), "scene-tab" + (P()[k] === v ? " is-active" : ""), () => { set({ [k]: v }); r.querySelectorAll(".scene-tab").forEach(x => x.classList.remove("is-active")); b.classList.add("is-active"); }); r.appendChild(b); }); c2.appendChild(r); };
    opt("🔊 平常速度", "rate", [0.5, 0.75, 0.9, 1, 1.25], v => v + "×"); opt("🐢 慢速", "slow", [0.5, 0.75, 0.9], v => v + "×"); opt("音量", "vol", [0.4, 0.7, 1], v => Math.round(v * 100) + "%"); opt("每次念几遍", "rep", [1, 2, 3], v => v + " 遍"); opt("两遍之间停多久", "gap", [0.5, 0.8, 1.5, 3], v => v + " 秒");
    c2.appendChild(kjBtn("🔊 正常 → 🐢 慢速 对照", "check-btn", async e => { const b = e.target; const r = await seq(["지금 세 시 반이에요."], { btn: b }); if (r === "end") seq(["지금 세 시 반이에요."], { btn: b, slow: true }); }));
    /* 语调确认：按声音分别记 */
    const ct = kjEl("div", "kj-card kj-tone-card"); body.appendChild(ct); ct.appendChild(kjEl("div", "kj-h2", "语调确认（问句和陈述）")); ct.appendChild(kjEl("div", "kj-sub", "「가요.」（去。）句尾往下，「가요?」（去吗？）句尾往上。两句都听得出来，才把听语调的题算分；听不出来就选「听不出」，那些题只当示范。换声音要重新确认。"));
    [["s", "가요.", "句尾往下"], ["q", "가요?", "句尾往上"]].forEach(([k, t, z]) => { const r = kjEl("div", "kj-au-unit"); r.appendChild(kjEl("span", "kj-ko", t)); const st = kjEl("span", "kj-sub"); let hv = null; const show = () => { const v = pick(), x = v && P().tones[v.voiceURI]; st.textContent = x && x[k] ? { ok: "听得出 ✓", bad: "听不出" }[x[k]] + "（" + x.at + "）" : "还没确认"; };
      r.appendChild(kjBtn("🔊 听", "kj-link", async e => { const v = pick(); const res = await seq([t], { btn: e.target.closest("button"), plain: true }); if (res === "end") hv = v; }));
      [["ok", "听得出" + z], ["bad", "听不出"]].forEach(([s, n]) => r.appendChild(kjBtn(n, "kj-link", () => { const v = pick(); if (!v || !hv || hv.voiceURI !== v.voiceURI) { showToast("先用现在选的声音听完一遍。"); return; } const a = P().tones; a[v.voiceURI] = Object.assign({}, a[v.voiceURI], { [k]: s, at: kjToday() }); set({ tones: a }); show(); }))); r.appendChild(st); ct.appendChild(r); show(); });
    const c3 = kjEl("div", "kj-card"); body.appendChild(c3); c3.appendChild(kjEl("div", "kj-h2", "发音检查（用耳朵听）")); c3.appendChild(kjEl("div", "kj-sub", "程序只能确认「有没有播放」，读得准不准要靠人听。听完自己标记，会记下当时的声音名称。整句自然连读和单音节拆读不同，这里都按整句念。"));
    TESTS.forEach(t => { const r = kjEl("div", "kj-au-unit"), k = P().checks[t]; r.appendChild(kjEl("span", "kj-ko", t)); r.appendChild(makeSpeakButton(t)); if (SAY[t]) r.appendChild(kjEl("span", "kj-sub", "应读 " + SAY[t])); const st = kjEl("span", "kj-sub", k ? `${k.r}（${k.at}，${k.v}）` : "还没听"); ["清楚", "有问题"].forEach(x => r.appendChild(kjBtn(x, "kj-link", () => { const c = P().checks, v = lastSrc ? (lastSrc.name || { human: "真人录音", user: "你的录音" }[lastSrc.kind]) : ""; if (!v) { showToast("先按 🔊 听一遍。"); return; } c[t] = { r: x, at: kjToday(), v, ua: /iPhone|iPad|Android|Windows|Mac/.exec(navigator.userAgent + "")?.[0] || "" }; set({ checks: c }); st.textContent = `${x}（${c[t].at}，${v}）`; }))); r.appendChild(st); c3.appendChild(r); });
  });
})();
