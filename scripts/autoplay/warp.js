(() => { // 把遊戲的時間加快 K 倍（只有測試用）
  const K = __K__, n0 = performance.now.bind(performance), t0 = n0(), st = setTimeout.bind(window), si = setInterval.bind(window), raf = requestAnimationFrame.bind(window);
  performance.now = () => t0 + (n0() - t0) * K;
  window.__realTimeout = st; window.__realNow = n0;
  window.setTimeout = (f, ms = 0, ...a) => st(f, ms / K, ...a);
  window.setInterval = (f, ms = 0, ...a) => si(f, Math.max(4, ms / K), ...a);
  window.requestAnimationFrame = (f) => raf(() => f(performance.now()));
})();
