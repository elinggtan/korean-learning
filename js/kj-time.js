/* =====================================================================
   kj-time.js — 钟点：说清楚错在哪、同一时间的两种说法都接受
   · kjClock(s)        "3:30" / "세 시 반" / "3시 30분" / "오후 네 시에" → {h, m}
   · kjTimeWhy(选的, 对的, 听力?)  漏听 반 / 把 세 听成 네 …… 说不准就返回 ""
   · kjSameTime(a, b)  只差「반 ↔ 삼십 분」的两句。翻译、造句算对；听写不算（要写听到的那句）
   ===================================================================== */
(function () {
  "use strict";
  const NAT = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10, 열한: 11, 열두: 12 };
  const SHORT = Object.fromEntries(Object.entries(NAT).map(([k, v]) => [v, k]));
  const D = { 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9 };
  const sino = s => { const m = /^(?:([이삼사오])?(십))?([일이삼사오육칠팔구])?$/.exec(s); return !m || !s ? null : (m[2] ? (m[1] ? D[m[1]] : 1) * 10 : 0) + (m[3] ? D[m[3]] : 0); };
  const kjClock = window.kjClock = function (s) {
    s = String(s || "").replace(/🕒/g, "").trim(); let m = /(?:^|\D)(\d{1,2}):(\d{2})(?!\d)/.exec(s); if (m) return { h: +m[1], m: +m[2] };
    m = /(?:^|[^가-힣])(열한|열두|다섯|여섯|일곱|여덟|아홉|한|두|세|네|열|\d{1,2})\s*시(?!간)(?:\s*(반|(\d{1,2}|[일이삼사오육칠팔구십]+)\s*분))?/.exec(s); if (!m) return null;
    const mi = !m[2] ? 0 : m[2] === "반" ? 30 : /^\d/.test(m[3]) ? +m[3] : sino(m[3]); return mi == null ? null : { h: NAT[m[1]] || +m[1], m: mi };
  };
  window.kjTimeWhy = function (given, answer, heard) {
    const a = kjClock(answer), g = kjClock(given); if (!a || !g || (a.h === g.h && a.m === g.m)) return "";
    const v = heard ? "听" : "看", out = [];
    if (a.h !== g.h && SHORT[a.h] && SHORT[g.h]) out.push(`把 ${SHORT[a.h]}（${a.h}）${v}成了 ${SHORT[g.h]}（${g.h}）`);
    if (a.m === 30 && g.m === 0) out.push(`漏${v}了 반（半）：有 반 就是半点`); else if (a.m === 0 && g.m === 30) out.push(`多加了 반：这里没有 반，是整点`);
    else if (a.m !== g.m) out.push(`「分」没对上：分钟用汉字数字，这里是 ${a.m} 分`);
    return out.join("；");
  };
  const half = s => kjNoSpace(s).replace(/시(삼십|30)분/g, "시반");
  window.kjSameTime = (a, b) => half(a) === half(b) && kjNoSpace(a) !== kjNoSpace(b);
})();
