/* =====================================================================
   kj-audio-backup.js — 完整音频备份 / 恢复
   文件格式（.kjaudio）：KJAUDIO1 + 8 位十六进制清单长度 + 清单 JSON + 音频原始数据
   · 清单里有每个文件的大小、位置、SHA-256；恢复前逐个校验，坏一个就整包不写入。
   · 大文件分卷，每卷都能单独恢复；读取时一次只处理一个文件，不把整包读进内存。
   · 只在本机处理，不上传。
   ===================================================================== */
(function () {
  "use strict";
  const MAGIC = "KJAUDIO1", VOL = 200 * 1024 * 1024, A = () => window.kjAudioDB;
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  const sha = async blob => hex(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()));
  const mb = n => (n / 1048576).toFixed(1) + " MB";
  class Cancel extends Error {}
  const step = (o, d, t, s) => { if (o.cancelled && o.cancelled()) throw new Cancel("cancel"); o.progress && o.progress(d, t, s); };

  async function make(o) {
    o = Object.assign({ recs: false, volume: VOL }, o); const clips = await A().clips(), items = []; let n = 0; const missing = [];
    for (const c of clips) {
      step(o, n++, clips.length, "校验 " + (c.title || c.name)); const f = await A().file(c.id); if (!f || !f.blob) { missing.push(c.name); continue; }
      items.push({ kind: "clip", id: c.id, meta: c, type: f.blob.type || "", size: f.blob.size, sha: await sha(f.blob), blob: f.blob });
      if (o.recs) for (const r of await A().recs(c.id)) items.push({ kind: "rec", id: r.id, meta: { id: r.id, clip: r.clip, at: r.at }, type: r.blob.type || "", size: r.blob.size, sha: await sha(r.blob), blob: r.blob });
    }
    const vols = [[]]; let sz = 0; items.forEach(i => { if (sz && sz + i.size > o.volume) { vols.push([]); sz = 0; } vols[vols.length - 1].push(i); sz += i.size; });
    const at = new Date().toISOString(), set = Math.random().toString(36).slice(2, 10);
    return { missing, count: items.length, files: vols.map((v, k) => {
      let off = 0; const list = v.map(({ blob, ...m }) => { const r = Object.assign({ off }, m); off += m.size; return r; });
      const man = new Blob([JSON.stringify({ app: "korean-journey", format: 1, at, set, vol: k + 1, vols: vols.length, items: list })]);
      return { name: `korean-journey-audio-${at.slice(0, 10)}${vols.length > 1 ? `-${k + 1}of${vols.length}` : ""}.kjaudio`, count: v.length, blob: new Blob([MAGIC, man.size.toString(16).padStart(8, "0"), man, ...v.map(i => i.blob)], { type: "application/octet-stream" }) };
    }) };
  }
  async function read(file) {
    const head = await file.slice(0, 16).text(); if (head.slice(0, 8) !== MAGIC || !/^[0-9a-f]{8}$/.test(head.slice(8))) throw new Error("这不是本站的音频备份文件。");
    const len = parseInt(head.slice(8), 16); let m; try { m = JSON.parse(await file.slice(16, 16 + len).text()); } catch (e) { throw new Error("备份文件的清单坏了，没有写入任何内容。"); }
    if (m.format !== 1 || !Array.isArray(m.items)) throw new Error("备份版本不认识，没有写入任何内容。");
    const base = 16 + len, total = m.items.reduce((n, i) => n + i.size, 0); if (file.size !== base + total) throw new Error("备份文件不完整（大小对不上），没有写入任何内容。");
    return { man: m, total, get: i => file.slice(base + i.off, base + i.off + i.size, i.type) };
  }
  /* 预览：新增 / 完全相同 / 有冲突（同一段，但标题、绑定、分段不一样） */
  async function plan(b) {
    const have = await A().clips(), byId = new Map(have.map(c => [c.id, c])), fps = new Map(); const out = { add: [], same: [], conflict: [], recs: [] };
    for (const i of b.man.items) {
      if (i.kind === "rec") { out.recs.push(i); continue; }
      let cur = byId.get(i.id);
      if (cur) { const f = await A().file(cur.id); if (!f || f.blob.size !== i.size || await sha(f.blob) !== i.sha) { out.conflict.push({ i, cur, file: true }); continue; } }
      else for (const c of have.filter(c => c.size === i.size)) { if (!fps.has(c.id)) { const f = await A().file(c.id); fps.set(c.id, f ? await sha(f.blob) : ""); } if (fps.get(c.id) === i.sha) { cur = c; break; } }
      if (!cur) out.add.push({ i }); else { const strip = m => { const { id, at, ...r } = m; return JSON.stringify(Object.keys(r).sort().map(k => [k, r[k]])); }; (strip(cur) === strip(i.meta) ? out.same : out.conflict).push({ i, cur }); }
    }
    return out;
  }
  /* mode：local 保留本机资料 / backup 用备份资料 / merge 合并分段和练习记录，绑定以本机为准 */
  const merge = (a, b) => { const u = (x, y) => { const s = new Set(); return x.concat(y).filter(v => { const k = JSON.stringify(v); if (s.has(k)) return false; s.add(k); return true; }); }; const m = Object.assign({}, b, Object.fromEntries(Object.entries(a).filter(([, v]) => v !== "" && v !== "unknown" && v != null))); m.segs = (() => { const s = new Set(); return (a.segs || []).concat(b.segs || []).filter(g => { const k = [g.a, g.b, g.text || ""].join("|"); if (s.has(k)) return false; s.add(k); return true; }); })().sort((x, y) => x.a - y.a);   /* 同一段同一句只留一条，以本机的勾选为准 */ m.log = u(a.log || [], b.log || []).sort((x, y) => x.at < y.at ? -1 : x.at > y.at ? 1 : 0).slice(-200); return m; };
  async function restore(b, p, o) {
    o = Object.assign({ mode: "merge", recs: true }, o); const need = p.add.concat(p.conflict.filter(c => c.file && o.mode !== "local")).map(x => x.i).concat(o.recs ? p.recs : []), bytes = need.reduce((n, i) => n + i.size, 0);
    if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); const free = (e.quota || 0) - (e.usage || 0); if (e.quota && free < bytes * 1.1) throw new Error(`空间不够：需要 ${mb(bytes)}，只剩 ${mb(free)}。没有写入任何内容。`); }
    let n = 0; for (const i of need) { step(o, n++, need.length * 2, "校验"); if (await sha(b.get(i)) !== i.sha) throw new Error(`「${i.meta.title || i.meta.name || i.id}」校验不过，备份文件坏了。没有写入任何内容。`); }
    const undo = [], map = {}, res = { added: 0, merged: 0, kept: 0, recs: 0 };
    try {
      for (const { i } of p.add) { step(o, n++, need.length * 2, "写入 " + (i.meta.title || i.meta.name)); const buf = await b.get(i).arrayBuffer(); await A().add(i.meta, new Blob([buf], { type: i.type })); undo.push(() => A().del(i.id)); res.added++; }
      for (const c of p.same) { map[c.i.id] = c.cur.id; res.kept++; }
      for (const c of p.conflict) {
        map[c.i.id] = c.cur.id; step(o, n, need.length * 2, "处理冲突");
        if (o.mode === "local") { res.kept++; continue; }
        if (c.file) { /* 同一编号、内容不同：两段都留 */ const id = c.i.id + "-r" + Math.random().toString(36).slice(2, 6); const buf = await b.get(c.i).arrayBuffer(); await A().add(Object.assign({}, c.i.meta, { id }), new Blob([buf], { type: c.i.type })); undo.push(() => A().del(id)); map[c.i.id] = id; res.added++; continue; }
        const old = JSON.parse(JSON.stringify(c.cur)), m = o.mode === "backup" ? Object.assign({}, c.i.meta, { id: c.cur.id }) : Object.assign(merge(c.cur, c.i.meta), { id: c.cur.id }); await A().save(m); undo.push(() => A().save(old)); res.merged++;
      }
      if (o.recs) for (const i of p.recs) { step(o, n++, need.length * 2, "写入跟读录音"); const clip = map[i.meta.clip] || i.meta.clip, have = (await A().recs(clip)).some(r => r.id === i.id); if (have) continue; const buf = await b.get(i).arrayBuffer(); await A().addRec(Object.assign({}, i.meta, { clip, blob: new Blob([buf], { type: i.type }) })); undo.push(() => A().delRec(i.id)); res.recs++; }
    } catch (e) { for (const f of undo.reverse()) { try { await f(); } catch (x) {} } if (e instanceof Cancel) throw new Error("已取消，写入的部分都撤回了。"); throw new Error((e && e.name === "QuotaExceededError" ? "空间不够。" : (e && e.message) || "写入失败。") + " 已经撤回，原来的音频没有变。"); }
    if (window.kjSound) kjSound.rebuild(); return res;
  }
  window.kjAudioBackup = { make, read, plan, restore, sha, merge };

  window.kjAudioBackupCard = function (refresh) {
    const c = kjEl("div", "kj-card"); c.appendChild(kjEl("div", "kj-h2", "完整音频备份"));
    c.appendChild(kjEl("div", "kj-sub", "音频只在这个浏览器里：换设备、换浏览器、本机网址和 GitHub 网址之间都不会同步，清除网站数据会删掉。普通学习备份（JSON）不含音频，请另外做这一份。文件只存到你的电脑，不上传。"));
    const rec = document.createElement("label"); const cb = document.createElement("input"); cb.type = "checkbox"; rec.appendChild(cb); rec.appendChild(document.createTextNode(" 连同我的跟读录音")); c.appendChild(rec);
    const msg = kjEl("div", "kj-sub"); msg.setAttribute("role", "status"); let stopIt = false, busy = false;
    const cancel = kjBtn("取消", "kj-link", () => { stopIt = true; }); cancel.hidden = true;
    const run = async f => { if (busy) return; busy = true; stopIt = false; cancel.hidden = false; try { await f({ cancelled: () => stopIt, progress: (d, t, s) => { msg.textContent = `${s}（${d}/${t}）`; } }); } catch (e) { msg.textContent = e instanceof Cancel ? "已取消，没有产生文件。" : e.message || "没有成功。"; } busy = false; cancel.hidden = true; };
    const row = kjEl("div", "kj-row"); c.appendChild(row);
    row.appendChild(kjBtn("⬇️ 做一份音频备份", "check-btn", () => run(async o => {
      const r = await make(Object.assign(o, { recs: cb.checked })); if (!r.count) { msg.textContent = "还没有音频可以备份。"; return; }
      msg.textContent = `备份好了，共 ${r.count} 个文件${r.files.length > 1 ? `，分成 ${r.files.length} 卷，请逐个保存` : ""}。` + (r.missing.length ? `有 ${r.missing.length} 段只剩资料、找不到音频，没有放进去：${r.missing.join("、")}。` : "没有缺失的文件。") + (cb.checked ? "" : " 跟读录音没有放进去（没有勾选）。"); out.innerHTML = "";
      r.files.forEach(f => { const a = document.createElement("a"); const u = URL.createObjectURL(f.blob); a.href = u; a.download = f.name; a.className = "kj-link"; a.textContent = `保存 ${f.name}（${mb(f.blob.size)}）`; out.appendChild(a); if (r.files.length === 1) a.click(); setTimeout(() => URL.revokeObjectURL(u), 1800000); });
    })));
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".kjaudio"; inp.hidden = true; inp.setAttribute("aria-label", "选择音频备份文件");
    row.appendChild(kjBtn("⬆️ 从备份恢复", "kj-btn kj-btn-ghost", () => inp.click())); row.appendChild(cancel); c.appendChild(inp); c.appendChild(msg); const out = kjEl("div"); c.appendChild(out);
    inp.addEventListener("change", () => { const f = inp.files[0]; inp.value = ""; if (!f) return; run(async o => {
      out.innerHTML = ""; msg.textContent = "正在检查备份……"; const b = await read(f), p = await plan(b); msg.textContent = `备份时间 ${b.man.at.slice(0, 10)}${b.man.vols > 1 ? `，第 ${b.man.vol} / ${b.man.vols} 卷` : ""}。还没有写入。`;
      out.appendChild(kjEl("div", "", `新增 ${p.add.length} 段 · 完全相同 ${p.same.length} 段（会跳过）· 资料不同 ${p.conflict.length} 段 · 跟读录音 ${p.recs.length} 条`));
      let mode = "merge"; if (p.conflict.length) { const r = kjEl("div", "kj-row"); [["merge", "合并（本机绑定优先）"], ["local", "保留本机的"], ["backup", "用备份里的"]].forEach(([v, t]) => { const x = kjBtn(t, "scene-tab" + (v === mode ? " is-active" : ""), () => { mode = v; r.querySelectorAll(".scene-tab").forEach(y => y.classList.remove("is-active")); x.classList.add("is-active"); }); r.appendChild(x); }); out.appendChild(r); }
      out.appendChild(kjBtn("开始恢复", "check-btn", () => run(async q => { const r = await restore(b, p, Object.assign(q, { mode })); out.innerHTML = ""; msg.textContent = `恢复完成：新增 ${r.added} 段，更新 ${r.merged} 段，没动 ${r.kept} 段，跟读录音 ${r.recs} 条。`; refresh && refresh(); })));
    }); });
    return c;
  };
})();
