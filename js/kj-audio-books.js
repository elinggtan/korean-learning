/* =====================================================================
   kj-audio-books.js — 教材资源管理：识别、导入预览、去重、批量修改、撤销、分级目标、下载清单
   ===================================================================== */
(function () {
  "use strict";
  const A = kjAudioDB, B = KJ_AUDIO_BOOKS, BY = {}; B.forEach(b => { BY[b.id] = b; });
  const TOP = { biz: "商务韩语", hr: "HR 与 Payroll", topik: "TOPIK 听力" };
  const okExt = f => /\.(mp3|wav|m4a)$/i.test(f.name) || /^audio\//.test(f.type);
  const uid = () => "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* sure：文件名（旧版 1 还要字节数）对过原文件。guess：按 1A 的命名规则或文件夹名推断，要你确认 */
  const V1 = [["단모음", "a0-m1-l1"], ["단자음", "a0-m1-l2"], ["음절구조", "a0-m1-l3"], ["경음", "a0-m1-l4"], ["격음", "a0-m1-l4"], ["이중모음", "a0-m1-l5"], ["겹받침", "a0-m1-l6"], ["받침", "a0-m1-l5"], ["연음", "a0-m1-l6"], ["연습하기", "a0-m1-l6"]];
  /* 비타민 한국어：文件名格式和字节数都对得上才算 sure；只有名字对得上算 guess */
  function vitamin(name, size) {
    const m = /^비타민 ?한국어([1-6])_(\d{3})(?:_(.+))?\.mp3$/i.exec(String(name).normalize("NFC")); if (!m) return null;
    const b = BY["vit" + m[1]], t = +m[2], rest = m[3] || ""; if (!b || t < 1 || t > b.expect) return null;
    let ch, u = 0, what = "";
    if (+m[1] > 4) { if (rest) return null; ch = Math.ceil(t / 8); const k = (t - 1) % 8; if (k < 3) { u = k + 1; what = "听力"; } else what = "复习 " + (k - 2); }
    else {
      const r = /^([1-5])(?:-[1-3])?장_(정리|연습하기_)(.+)$/.exec(rest), x = /^([1-5])-([1-3])_(.+)$/.exec(rest);
      if (r) { ch = +r[1]; what = "复习 " + r[3]; } else if (x) { ch = +x[1]; u = +x[2]; what = x[3].replace("대화", "对话").replace("듣기쓰기", "听写 ").replace("듣기", "听力 "); } else return null;
    }
    const han = m[1] === "1" && ch === 1, un = u ? b.units[(ch - 1) * b.per + u - 1] : null, z = han ? V1.find(v => rest.includes(v[0])) : null, l = han ? (z ? z[1] : "") : un ? un[1] : "", ok = l && LESSONS[l] ? l : "";
    return { conf: size === b.sizes[t - 1] ? "sure" : "guess", src: b.id, licence: b.lic, lesson: ok, level: ok ? kjClipLevel(ok) : han ? "A0" : b.level, bookLevel: han ? "A0" : b.level, title: `Vitamin ${m[1]} ${u ? `${ch}-${u} ${un[0]}` : `第 ${ch} 章`} · ${what} · ${m[2]}` };
  }
  function identify(name, size, path) {
    const s = kjSejongFile(name) || kjSejong1File(name, size); if (s) return Object.assign({ conf: "sure" }, s); const v = vitamin(name, size); if (v) return v;
    const m = /^SJ_S_([1-4][AB])_(\d{2})_(\d+)\.(mp3|wav|m4a)$/i.exec(name);
    if (m && BY["sj" + m[1].toLowerCase()] && m[1].toUpperCase() !== "1A") { const b = BY["sj" + m[1].toLowerCase()], n = +m[2], u = b.units[n - 1]; if (n > 12) return null; return { conf: "guess", src: b.id, licence: "licensed", lesson: u && LESSONS[u[1]] ? u[1] : "", level: u ? kjClipLevel(u[1]) : b.level, title: `${m[1].toUpperCase()} 第 ${n} 课 ${u ? u[0] : ""} · 第 ${+m[3]} 段` }; }
    const p = String(path || "").normalize("NFC"); if (p) {
      const r = /(기본교재|익힘책)_([1-4][AB])_음원/.exec(p); let b = r ? BY[(r[1] === "익힘책" ? "wb" : "sj") + r[2].toLowerCase()] : null;
      if (!b) { const q = /한국어_([56][AB])/.exec(p); if (q) b = BY["ksi" + q[1].toLowerCase()]; } if (!b) { const q = /세종한국어([2-8])_mp3/.exec(p); if (q) b = BY["old" + q[1]]; }
      if (b) return { conf: "guess", src: b.id, licence: "licensed", lesson: "", level: b.level, title: `${b.title} · ${name.replace(/\.[^.]+$/, "")}` };
    }
    return null;
  }
  async function fp(c) { if (c.fp) return c.fp; const f = await A.file(c.id); return f ? kjAudioBackup.sha(f.blob) : ""; }
  async function preview(files, src) {
    const have = await A.clips(), out = [], seen = new Map();
    for (const f of files) {
      const r = { f, name: f.name, size: f.size, state: "new" }; out.push(r);
      if (!okExt(f) || !f.size) { r.state = "bad"; continue; }
      r.fp = await kjAudioBackup.sha(f); if (seen.has(r.fp)) { r.state = "dup"; r.why = "和这次选的「" + seen.get(r.fp) + "」内容相同"; continue; } seen.set(r.fp, f.name);
      for (const c of have.filter(c => c.size === f.size)) if (await fp(c) === r.fp) { r.state = "dup"; r.why = "已经导入过：" + (c.title || c.name); break; } if (r.state === "dup") continue;
      if (have.some(c => c.name === f.name)) r.note = "库里有同名、内容不同的文件，会另存一段";
      r.id = identify(f.name, f.size, f.webkitRelativePath) || (src && BY[src] ? { conf: "book", src, licence: BY[src].lic || "licensed", level: BY[src].level, lesson: "", title: `${BY[src].title} · ${f.name.replace(/\.[^.]+$/, "")}` } : null); if (!r.id) r.state = "unknown";
    }
    return out;
  }
  async function commit(rows, lesson) {
    const ids = []; try { for (const r of rows) { const m = Object.assign({ id: uid(), name: r.name, size: r.size, fp: r.fp, lesson: "", level: "", src: "", srcNote: "", licence: "unknown", voice: "unknown", script: "", segs: [], log: [], at: kjToday() }); if (r.id) { const { conf, ...x } = r.id; Object.assign(m, x, { match: conf }); } if (lesson) { m.lesson = lesson; m.level = kjClipLevel(lesson); m.match = "manual"; } await A.add(m, r.f); ids.push(m.id); } }
    catch (e) { for (const id of ids) await A.del(id).catch(() => 0); throw e; }
    return ids;
  }
  /* 教材难度和关联课程分开：简单录音绑到高级课，也只算教材的难度 */
  const bookLevel = c => { if (c.bookLevel) return c.bookLevel; if (c.src === "sj1a") return /入门/.test(c.title || "") ? "A0" : "A1"; if (c.src === "sj1") return /预备/.test(c.title || "") ? "A0" : "A1"; return BY[c.src] ? BY[c.src].level : c.level || ""; };
  const topic = c => c.topic || (BY[c.src] && BY[c.src].topic) || "";
  function coverage(clips) {
    const uniq = new Map(); clips.filter(c => c.voice === "human").forEach(c => uniq.set(c.fp || c.name + "|" + c.size, c)); const h = [...uniq.values()];
    const ext = (window.KJ_EXTERNAL_TASKS || []);
    return { unique: h.length, rows: KJ_AUDIO_TARGETS.map(([k, t, d]) => { const inRow = c => TOP[k] ? topic(c) === k : !topic(c) && bookLevel(c) === k, n = h.filter(inRow).length, imp = clips.filter(inRow).length;   /* 归了专题就只算专题，不再算进等级 */ return { k, name: TOP[k] || k, target: t, desc: d, human: n, imported: imp, ext: ext.filter(e => e.row === k && e.cls === "full").length }; }) };
  }
  const status = (b, n) => n ? (b.expect && n < b.expect ? `已导入 ${n} / ${b.expect}` : "已导入") : b.status === "unverified" ? "尚无法核实" : b.own ? "自备文件，还没导入" : b.login ? "可核实下载（需登录）" : "可核实下载";
  const csv = rows => "\ufeff" + rows.map(r => r.map(x => '"' + String(x == null ? "" : x).replace(/"/g, '""') + '"').join(",")).join("\r\n");
  const listRows = clips => [["教材", "版次", "建议等级（本站估计）", "状态", "压缩包名", "预计段数", "已导入", "官方页面", "许可", "核对日期"]].concat(B.map(b => { const n = clips.filter(c => c.src === b.id).length; return [b.title, b.ed, b.level, status(b, n), b.own ? "自备文件" : b.zip || "未知", b.expect || "未知", n, b.url, b.status === "unverified" ? "未核实" : b.licence, b.checked]; }), (window.KJ_EXTERNAL_TASKS || []).map(e => [e.title, e.date, e.row, "仅可在线使用", "", "", "", e.url, "只放链接，不复制", e.checked]));
  window.kjAudioBooks = { identify, preview, commit, coverage, breakdown, need, bookLevel, topic, status, listRows, csv, BY };

  let undo = null;
  window.kjAudioImportCard = function (refresh, preset) {
    const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", "导入音频（先预览，再写入）")); let lesson = (preset && preset.lesson) || "", src = (preset && preset.src) || "";
    const sel = (label, opts, val, on) => { const w = document.createElement("label"); w.className = "kj-au-field"; w.appendChild(kjEl("span", "kj-sub", label)); const s = document.createElement("select"); s.className = "kj-input"; opts.forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; s.appendChild(o); }); s.value = val; s.addEventListener("change", () => on(s.value)); w.appendChild(s); return w; };
    c.appendChild(sel("全部绑定到同一课（一般不用选，会自动判断）", [["", "自动判断"]].concat(Object.values(LESSONS).map(l => [l.id, `${l.id} · ${l.titleZh}`])), lesson, v => { lesson = v; }));
    c.appendChild(sel("认不出来的文件算哪一册", [["", "不指定"]].concat(B.map(b => [b.id, `${b.title}（${b.ed}）`])), BY[src] ? src : "", v => { src = v; }));
    const mk = (t, dir) => { const i = document.createElement("input"); i.type = "file"; i.multiple = true; if (dir) i.webkitdirectory = true; else i.accept = ".mp3,.wav,.m4a,audio/*"; i.hidden = true; i.setAttribute("aria-label", t); i.addEventListener("change", () => go([...i.files], i)); c.appendChild(i); return kjBtn(t, dir ? "kj-btn kj-btn-ghost" : "check-btn", () => i.click()); };
    const row = kjEl("div", "kj-row"); row.appendChild(mk("选择音频文件", false)); if (!/iPhone|iPad|Android/.test(navigator.userAgent)) row.appendChild(mk("选择解压后的文件夹", true)); c.appendChild(row);
    c.appendChild(kjEl("div", "kj-sub", "支持 MP3、WAV、M4A。压缩包要先解压。1A、旧版 1 和 Vitamin Korean 1–6 能确定识别；其他册按命名规则或文件夹名推断，会标「请确认」。不要导入有真实同事、员工信息的录音。"));
    const msg = kjEl("div", "kj-sub"); msg.setAttribute("role", "status"); c.appendChild(msg); const out = kjEl("div"); c.appendChild(out);
    async function go(files, inp) {
      if (!files.length) return; msg.textContent = `正在核对 ${files.length} 个文件……`; out.innerHTML = ""; let rows; try { rows = await preview(files.filter(f => !/^(\.|Thumbs|desktop)/i.test(f.name)), src); } catch (e) { msg.textContent = "读不了这些文件：" + e.message; return; } inp.value = "";
      const n = s => rows.filter(r => r.state === s).length, sure = rows.filter(r => r.id && r.id.conf === "sure").length, guess = rows.filter(r => r.id && r.id.conf !== "sure").length;
      msg.textContent = `还没写入。确定识别 ${sure}，需要你确认 ${guess}，认不出 ${n("unknown")}，重复 ${n("dup")}，格式不对 ${n("bad")}。`;
      const d = document.createElement("details"); d.open = rows.length <= 12; d.appendChild(Object.assign(document.createElement("summary"), { textContent: "逐个看" }));
      rows.forEach(r => { const w = document.createElement("label"); w.className = "kj-au-unit"; const cb = document.createElement("input"); cb.type = "checkbox"; r.on = r.state === "new" || r.state === "unknown"; cb.checked = r.on; cb.disabled = !r.on; cb.addEventListener("change", () => { r.on = cb.checked; }); const h = kjEl("span"); h.appendChild(cb); h.appendChild(document.createTextNode(" " + r.name)); w.appendChild(h); w.appendChild(kjEl("span", "kj-sub", r.state === "dup" ? "重复，跳过：" + r.why : r.state === "bad" ? "格式不支持" : r.state === "unknown" ? "认不出是哪一册，会先不绑定" : `${r.id.title}${r.id.conf === "sure" ? "" : "（推断，请确认）"}${r.id.lesson ? " → " + LESSONS[r.id.lesson].titleZh : ""}${r.note ? "。" + r.note : ""}`)); d.appendChild(w); });
      out.appendChild(d);
      out.appendChild(kjBtn("写入选中的文件", "check-btn", async () => { const pick = rows.filter(r => r.on); if (!pick.length) { showToast("没有选中的文件。"); return; } msg.textContent = "正在写入……"; try { const ids = await commit(pick, lesson); undo = { t: `刚导入的 ${ids.length} 段`, f: async () => { for (const i of ids) await A.del(i); } }; out.innerHTML = ""; msg.textContent = `存好 ${ids.length} 段。声音类型先标「还没确认」，听过再改。`; refresh && refresh(); } catch (e) { msg.textContent = (e.name === "QuotaExceededError" ? "浏览器空间不够。" : "写入失败。") + "这一批全部撤回了。"; } }));
    }
    return c;
  };
  /* 各种数量分开报，不能相加：同一段原音切多少句、关联几课、换几种速度，都还是一段 */
  function breakdown(clips) {
    const key = c => c.fp || c.name + "|" + c.size, segs = clips.flatMap(c => (c.segs || []).filter(s => s.use).map(s => ({ c, s }))), hs = segs.filter(x => x.c.voice === "human" && x.s.checked), uq = l => new Set(l.map(key)).size, ex = window.KJ_EXTERNAL_TASKS || [];
    return { originals: uq(clips), human: uq(clips.filter(c => c.voice === "human")), tts: uq(clips.filter(c => c.voice === "tts")), unknown: uq(clips.filter(c => c.voice !== "human" && c.voice !== "tts")), segs: hs.length, segsOther: segs.length - hs.length, tone: hs.filter(x => x.s.toneOk).length, lesson: uq(clips.filter(c => c.lesson)), ext: ex.filter(e => e.cls === "full").length, extAll: ex.length, siteTts: (typeof KJ_LISTEN_TRACKS === "undefined" ? [] : KJ_LISTEN_TRACKS).length };
  }
  function need(clips) { return clips.filter(c => c.voice !== "human" && c.voice !== "tts").sort((a, b) => { const w = c => (/^(biz|hr)$/.test(topic(c)) ? 0 : { A2: 1, B1: 2, B2: 2, C1: 2, C2: 2, A1: 3 }[bookLevel(c)] || 4); return w(a) - w(b) || String(a.title || a.name).localeCompare(String(b.title || b.name), undefined, { numeric: true }); }); }
  window.kjAudioBreakdownCard = function (clips) {
    const b = breakdown(clips), c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", "各种数量（分开算，不能相加）"));
    [["不重复的原始录音", b.originals + " 段"], ["　其中你听过、确认是真人", b.human + " 段"], ["　其中确认是合成", b.tts + " 段"], ["　还没有人听过确认", b.unknown + " 段"], ["切好并核对过原文的真人单句", b.segs + " 句"], ["　其中语调也确认过", b.tone + " 句"], ["切好但声音还没确认的单句", b.segsOther + " 句"], ["整段关联到课程的录音", b.lesson + " 段"], ["在线真实节目任务（要联网）", b.ext + " 个完整任务，共 " + b.extAll + " 个"], ["站内合成语音听力", b.siteTts + " 篇"]].forEach(([t, v]) => { const r = kjEl("div", "kj-au-count"); r.appendChild(kjEl("span", "", t)); r.appendChild(kjEl("b", "", v)); c.appendChild(r); });
    if (b.unknown) c.appendChild(kjBtn(`👂 开始听辨（还有 ${b.unknown} 段）`, "check-btn", () => kjOpen("kj-audio-check"))); return c;
  };
  /* 听辨队列：一次一段，听过才能标 */
  kjRegisterRoute("kj-audio-check", async function () {
    const body = kjScreen("kj-audio-check", "목소리 확인", "听辨：是真人还是合成", "教材音频管理", () => { stop(); kjOpen("kj-audio-books"); }); kjSavePos("kj-audio-books");
    let au = null, url = null; const stop = () => { if (au) { au.pause(); au = null; } if (url) { URL.revokeObjectURL(url); url = null; } };
    body.appendChild(kjEl("div", "zone-intro", "一次放一段，听几秒就能分辨：真人有呼吸、停顿长短不一，语气会变；合成语音每句的节奏几乎一样。**拿不准就跳过**，不要猜。进阶和职场材料排在前面。"));
    const box = kjEl("div", "kj-card"); body.appendChild(box); const skip = new Set(); let last = null;
    const next = async () => {
      stop(); box.innerHTML = ""; let l; try { l = need(await A.clips()); } catch (e) { box.appendChild(kjEl("div", "kj-wrong-sent", "音频库打不开。")); return; }
      const c = l.find(x => !skip.has(x.id)); if (last) { const u = last; box.appendChild(kjBtn("↩ 撤回上一段的标记", "kj-link", async () => { const x = (await A.clips()).find(k => k.id === u); if (x) { x.voice = "unknown"; await A.save(x); } last = null; next(); })); }
      if (!c) { box.appendChild(kjEl("div", "review-empty-box", l.length ? `这一轮听完了，跳过了 ${l.length} 段。` : "全部确认过了。")); return; }
      const f = await A.file(c.id); box.appendChild(kjEl("div", "kj-h2", c.title || c.name)); box.appendChild(kjEl("div", "kj-sub", `教材难度 ${bookLevel(c) || "未填"} · 还剩 ${l.length} 段`));
      if (!f || !f.blob) { box.appendChild(kjEl("div", "kj-wrong-sent", "这一段的音频文件不见了，请用原文件重新导入。")); box.appendChild(kjBtn("下一段", "kj-btn", () => { skip.add(c.id); next(); })); return; }
      au = document.createElement("audio"); au.controls = true; url = URL.createObjectURL(f.blob); au.src = url; box.appendChild(au); let sec = 0, t0 = null; au.addEventListener("timeupdate", () => { if (!au) return; if (!box.isConnected || !box.offsetParent) return stop(); if (t0 != null && au.currentTime > t0) sec += Math.min(1, au.currentTime - t0); t0 = au.currentTime; if (sec >= 3) row.querySelectorAll("button").forEach(b => { b.disabled = false; }); });
      const row = kjEl("div", "kj-row"); [["🎙 真人录音", "human"], ["🤖 合成语音", "tts"]].forEach(([t, v]) => { const b = kjBtn(t, "kj-btn", async () => { const x = (await A.clips()).find(k => k.id === c.id); if (x) { x.voice = v; x.voiceAt = kjToday(); await A.save(x); } last = c.id; next(); }); b.disabled = true; row.appendChild(b); }); box.appendChild(row);
      box.appendChild(kjEl("div", "kj-sub", "先听满 3 秒，按钮才会亮。")); box.appendChild(kjBtn("拿不准，跳过", "kj-link", () => { skip.add(c.id); next(); }));
    }; next();
  });
  window.kjAudioCoverageCard = function (clips) {
    const c = kjEl("div", "kj-card"), v = coverage(clips); c.appendChild(kjEl("div", "kj-h2", "分级真人听力目标")); c.appendChild(kjEl("div", "kj-sub", "只有你标成「真人录音」的才算；重复文件只算一次。按教材难度算，不按绑到哪一课算。目标是本站的教学设计，不是官方规定。"));
    v.rows.forEach(r => { const w = kjEl("div", "kj-au-count"); const l = kjEl("span"); l.appendChild(kjEl("div", "", r.name)); l.appendChild(kjEl("div", "kj-sub", r.desc)); w.appendChild(l); w.appendChild(kjEl("b", "", `${r.human} / ${r.target}`)); const x = kjEl("div", "kj-sub", `已导入 ${r.imported} 段${r.ext ? `，在线任务 ${r.ext} 个` : ""}`); w.lastChild.appendChild(x); c.appendChild(w); });
    c.appendChild(kjEl("div", "kj-sub", `全站不重复的真人音源：${v.unique} 段。`)); return c;
  };

  kjRegisterRoute("kj-audio-books", function () {
    const body = kjScreen("kj-audio-books", "교재 음원 관리", "教材音频管理", "真人听力", () => kjOpen("kj-audio")); kjSavePos("kj-audio-books");
    body.appendChild(kjEl("div", "zone-intro", "步骤：打开官方页面 → 登录 → 点「Listening Material」下载压缩包 → 在电脑上解压 → 回到这里导入。已经导入的不用重下。Vitamin Korean 1–6 用你自己的 MP3：不用登录，直接选文件夹导入，建议一次一册。"));
    const slot = kjEl("div"), draw = async () => {
      let clips; try { clips = await A.clips(); } catch (e) { slot.textContent = "这个浏览器打不开本机音频库。"; return; } slot.innerHTML = "";
      if (undo) slot.appendChild(kjBtn(`↩ 撤销：${undo.t}`, "kj-btn kj-btn-ghost", async () => { const u = undo; undo = null; await u.f(); showToast("已撤销。"); draw(); }));
      slot.appendChild(kjAudioImportCard(draw));
      slot.appendChild(kjAudioBreakdownCard(clips)); slot.appendChild(kjAudioCoverageCard(clips));
      slot.appendChild(batch(clips, draw));
      const t = kjEl("div", "kj-card"); t.appendChild(kjEl("div", "kj-h2", "按册查看")); slot.appendChild(t);
      B.forEach(b => { const mine = clips.filter(c => c.src === b.id), d = document.createElement("details"); d.appendChild(Object.assign(document.createElement("summary"), { textContent: `${b.title}（${b.ed}）· ${status(b, mine.length)}` }));
        [["建议等级", b.level + "（本站估计）"], ["压缩包", b.own ? "没有，用你自己的 MP3 文件夹" : b.zip || "未知"], ["预计段数", b.expect || "未知（没有下载核对过）"], ["已导入", mine.length], ["许可", b.status === "unverified" ? "未核实" : b.licence], ["核对日期", b.checked]].concat(b.linkNote ? [["链接", "无法核实：" + b.linkNote]] : []).forEach(([k, v]) => { const r = kjEl("div", "kj-au-count"); r.appendChild(kjEl("span", "", k)); r.appendChild(kjEl("b", "", String(v))); d.appendChild(r); });
        if (b.id === "sj1a" || b.id === "sj1") { const miss = missing(b.id, mine); if (mine.length) d.appendChild(kjEl("div", "kj-sub", miss.length ? "还缺：" + miss.join("、") : "不缺。")); }
        if (b.own && mine.length) { const have = new Set(mine.map(c => +(/_(\d{3})/.exec(c.name) || [])[1])), miss = b.sizes.map((_, i) => i + 1).filter(n => !have.has(n)); d.appendChild(kjEl("div", "kj-sub", miss.length ? "还缺音轨：" + miss.join("、") : "不缺。")); }
        if (b.url) { const a = document.createElement("a"); a.href = b.url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.className = "kj-link"; a.textContent = "打开官方页面 ↗"; d.appendChild(a); }
        if (b.units.length) d.appendChild(kjEl("div", "kj-sub", "章节主题：" + b.units.map((u, i) => `${b.per ? Math.floor(i / b.per) + 1 + "-" + (i % b.per + 1) : i + 1} ${u[0]}`).join("；")));
        t.appendChild(d); });
      const un = clips.filter(c => !BY[c.src]); if (un.length) t.appendChild(kjEl("div", "kj-sub", `没有归到任何一册：${un.length} 段（${un.slice(0, 5).map(c => c.name).join("、")}${un.length > 5 ? "……" : ""}）`));
      t.appendChild(kjBtn("⬇️ 导出下载清单（CSV）", "check-btn", () => { const u = URL.createObjectURL(new Blob([csv(listRows(clips))], { type: "text/csv" })); const a = document.createElement("a"); a.href = u; a.download = "korean-journey-audio-list.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9000); }));
      slot.appendChild(kjAudioBackupCard(draw));
    };
    body.appendChild(slot); draw();
  });
  function missing(id, mine) {
    if (id === "sj1") { const have = new Set(mine.map(c => +(/TRACK\s*(\d{2})/i.exec(c.name) || [])[1])); return Array.from({ length: 73 }, (_, i) => i + 1).filter(n => !have.has(n)).map(n => "Track " + n); }
    return mine.length >= 40 ? [] : [`${40 - mine.length} 段（官方包共 40 段，用原压缩包再导入一次，会自动跳过已有的）`];
  }
  function batch(clips, draw) {
    const c = document.createElement("details"); c.className = "kj-card"; c.appendChild(Object.assign(document.createElement("summary"), { textContent: `批量修改（${clips.length} 段）` })); const picked = new Set();
    const act = kjEl("div", "kj-row"); c.appendChild(kjEl("div", "kj-sub", "先听过再标「真人录音」。改错了可以撤销。原来手动绑定的课程不会被自动覆盖。")); c.appendChild(act);
    const by = {}; clips.forEach(k => (by[k.src || "其他"] = by[k.src || "其他"] || []).push(k)); const boxes = [];
    const apply = async (t, ch) => { if (!picked.size) { showToast("先勾选音频。"); return; } const old = clips.filter(k => picked.has(k.id)).map(k => JSON.parse(JSON.stringify(k))); for (const k of old) await A.save(Object.assign({}, k, ch)); undo = { t: `${t}（${old.length} 段）`, f: async () => { for (const k of old) await A.save(k); } }; if (window.kjSound) kjSound.rebuild(); showToast(`已修改 ${old.length} 段。`); draw(); };
    [["我听过：真人录音", { voice: "human" }], ["合成语音", { voice: "tts" }], ["改回还没确认", { voice: "unknown" }], ["归到商务", { topic: "biz" }], ["归到 HR / Payroll", { topic: "hr" }], ["归到 TOPIK", { topic: "topik" }]].forEach(([t, ch]) => act.appendChild(kjBtn(t, "scene-tab", () => apply(t, ch))));
    Object.entries(by).forEach(([s, l]) => { const g = document.createElement("details"); g.appendChild(Object.assign(document.createElement("summary"), { textContent: `${BY[s] ? BY[s].title : "其他"}（${l.length}）` })); g.appendChild(kjBtn("全选这一册", "kj-link", () => { boxes.filter(b => b.s === s).forEach(b => { b.el.checked = true; picked.add(b.id); }); }));
      l.forEach(k => { const w = document.createElement("label"); w.className = "kj-au-unit"; const h = kjEl("span"), i = document.createElement("input"); i.type = "checkbox"; i.addEventListener("change", () => i.checked ? picked.add(k.id) : picked.delete(k.id)); boxes.push({ s, id: k.id, el: i }); h.appendChild(i); h.appendChild(document.createTextNode(" " + (k.title || k.name))); w.appendChild(h); w.appendChild(kjEl("span", "kj-sub", `教材难度 ${bookLevel(k) || "未填"} · 关联课程 ${k.lesson && LESSONS[k.lesson] ? LESSONS[k.lesson].titleZh : "没有"} · ${{ human: "真人", tts: "合成", unknown: "声音还没确认" }[k.voice]}`)); g.appendChild(w); }); c.appendChild(g); });
    return c;
  }

  /* 课程页：直接看到这一课的音频 */
  const _show = showLessonScreen;
  window.showLessonScreen = function (id, o) {
    _show(id, o); document.querySelectorAll(".kj-lesson-audio").forEach(e => e.remove()); const sec = document.getElementById("section-pronunciation"); if (!sec || !LESSONS[id]) return;
    A.clips().then(cs => {
      if (typeof currentLessonId !== "undefined" && currentLessonId && currentLessonId !== id) return; const mine = cs.filter(c => c.lesson === id); if (!mine.length) return; document.querySelectorAll(".kj-lesson-audio").forEach(e => e.remove());
      const c = document.createElement("details"); c.className = "kj-card kj-lesson-audio"; c.appendChild(Object.assign(document.createElement("summary"), { textContent: `🎧 这一课的教材录音（${mine.length} 段）` })); c.appendChild(kjEl("div", "kj-sub", "整课录音用来扩展听力，内容可能比本课难。点开可以分段、AB 循环、听写、跟读；返回键回到这一课。"));
      mine.forEach(k => { const r = kjBtn("", "kj-lesson-row", () => kjOpen("kj-audio", { clip: k.id, from: id })); r.appendChild(kjEl("span", "", k.title || k.name)); r.appendChild(kjEl("span", "kj-pill", (k.log || []).length ? `练过 ${k.log.length} 次` : bookLevel(k))); c.appendChild(r); }); sec.parentNode.insertBefore(c, sec);
    }).catch(() => 0);
  };
})();
