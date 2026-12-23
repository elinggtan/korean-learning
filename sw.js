/* 2026-12：缓存升到 v3，APP_SHELL 加入新增的 css/js。
   只清理本应用自己的旧缓存（kj-shell-*），不碰同源下其他应用的缓存。
   新增静态文件时：把路径加进 APP_SHELL，并把版本号 +1。 */
const CACHE_PREFIX = "kj-shell-";
const CACHE_NAME = CACHE_PREFIX + "v12";
const APP_SHELL = [
  "./", "./index.html", "./manifest.webmanifest",
  "./css/kj-upgrade.css",
  "./js/kj-core.js", "./js/kj-sound.js",
  "./js/content-foundations.js",
  "./js/content-grammar.js", "./js/content-grammar-a1.js", "./js/content-grammar-a1b.js", "./js/content-grammar-a2a.js", "./js/content-grammar-a2b.js", "./js/content-a0-topup.js", "./js/content-b1-topup.js", "./js/content-b2-topup.js", "./js/content-c1-topup.js", "./js/content-c2-topup.js",
  "./js/content-honorific.js",
  "./js/content-confusables.js",
  "./js/content-business.js",
  "./js/content-listening.js",
  "./js/content-topik.js", "./js/topik-paper-a.js", "./js/topik-paper-b.js", "./js/topik-paper-b2.js", "./js/topik-drill.js", "./js/topik-writing-bank.js", "./js/content-graduation.js", "./js/kj-graduation-v2.js", "./js/content-grammar-b1a.js", "./js/content-grammar-b1b.js", "./js/content-gap-a.js", "./js/content-gap-b1.js", "./js/content-gap-b2.js", "./js/content-gap-c1.js", "./js/content-gap-c2.js", "./js/content-gap-integ.js", "./js/content-explain-fix.js", "./js/grammar-census.js", "./js/content-grammar-a0gap.js", "./js/content-grammar-ab1gap.js", "./js/content-honorific-deep.js", "./js/content-honorific-drill.js", "./js/content-grammar-b2deep.js", "./js/content-grammar-c1c2deep.js", "./js/content-breakdown-a.js", "./js/content-vocab-a.js", "./js/content-grammar-eli5.js", "./js/kj-grammar-v2.js", "./js/content-audit.js", "./js/content-audit-items.js",
  "./js/content-phrasebook.js",
  "./js/kj-vocab.js",
  "./js/kj-study.js", "./js/content-route.js", "./js/content-route-steps.js", "./js/kj-time.js", "./js/kj-route.js",
  "./js/kj-audit-v2.js",
  "./js/content-review3-fix.js", "./js/content-vocab-base.js", "./js/content-vocab-a2.js", "./js/content-vocab-b1.js", "./js/content-vocab-b2.js", "./js/content-vocab-b2b.js", "./js/content-vocab-b2c.js", "./js/content-vocab-c1.js", "./js/content-vocab-c2.js", "./js/content-vocab-c1b.js", "./js/content-vocab-c1c.js", "./js/content-vocab-c1d.js", "./js/content-vocab-c2b.js", "./js/content-vocab-c2c.js", "./js/content-vocab-c2d.js", "./js/content-vocab-c2e.js", "./js/content-vocab-ex.js", "./js/content-vocab-ex2.js", "./js/content-vocab-colloc.js", "./js/content-grammar-sub.js", "./js/content-grammar-sub2.js", "./js/kj-grammar-sub.js", "./js/content-ibt-a.js", "./js/content-ibt-b.js", "./js/kj-ibt.js", "./js/content-worksims.js", "./js/content-worksim-extra.js", "./js/kj-worksim.js", "./js/kj-external.js", "./js/content-audio-links.js", "./js/content-audio-books.js", "./js/content-external-tasks.js", "./js/kj-audio-lab.js", "./js/kj-audio-backup.js", "./js/kj-audio-books.js", "./js/content-audio-plan.js", "./js/kj-audio-plan.js", "./js/kj-corpus.js", "./js/kj-morph.js", "./js/kj-bd-rules.js", "./js/kj-autobd.js", "./js/content-breakdown-reviewed-a.js", "./js/content-breakdown-reviewed-b.js", "./js/content-breakdown-reviewed-c.js", "./js/content-breakdown-reviewed-d.js", "./js/content-breakdown-reviewed-e.js", "./js/content-breakdown-reviewed-f.js", "./js/content-breakdown-reviewed-g.js", "./js/content-breakdown-reviewed-h.js", "./js/content-breakdown-reviewed-i.js", "./js/content-breakdown-reviewed-j.js", "./js/content-breakdown-reviewed-k.js", "./js/content-breakdown-reviewed-l.js", "./js/content-breakdown-reviewed-m.js", "./js/content-breakdown-reviewed-n.js", "./js/content-breakdown-reviewed-o.js", "./js/content-breakdown-reviewed-p.js", "./js/content-breakdown-reviewed-q.js", "./js/content-breakdown-fix.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      /* addAll is all-or-nothing; add one by one so a missing optional file
         cannot block the whole offline shell from installing. */
      Promise.all(APP_SHELL.map((u) => cache.add(u).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; /* 外链（字体、外部资源）不拦截，失效也不阻断学习 */

  /* HTML / JS / CSS 走 network-first：改了内容立刻生效，断网时回落到缓存。 */
  const isShell =
    event.request.mode === "navigate" ||
    event.request.destination === "document" ||
    /\.(html|js|css)$/.test(url.pathname);

  if (isShell) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(event.request, copy)).catch(() => {}); }
          return res;
        })
        .catch(() => caches.match(event.request, { ignoreSearch: true }).then((cached) => cached || (event.request.mode === "navigate" ? caches.match("./index.html") : Response.error())))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((res) => {
          if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(event.request, copy)).catch(() => {}); }
          return res;
        })
        .catch(() => cached || Response.error());
    })
  );
});
