// 點地圖走路：算出走到那一格的路。純規則，不碰畫面（測試在 field.test.mjs）。
const STEPS = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };

/**
 * 從 from 走到 to，回傳 { path: 方向的陣列, far: 走完離目的地還有幾格 }。to 站不上去（人、招牌、牆）就走到最靠近它的地方。
 * open(x, y)：能不能站。stop(x, y)：可以走到、但不能穿過去（出口）。cost(x, y)：這一格算幾步（遇敵區算貴一點，會先走牲畜專用道）
 */
export function pathTo(from, to, { w, h, open, stop = () => false, cost = () => 1 }) {
  const id = (x, y) => y * w + x, far = (c) => Math.abs(c.x - to.x) + Math.abs(c.y - to.y);
  const best = new Map([[id(from.x, from.y), 0]]), came = new Map();
  const shelf = [[{ x: from.x, y: from.y }]]; // 第 n 層：走到那裡要 n 步的格子
  let end = { x: from.x, y: from.y, far: far(from) };
  for (let n = 0; n < shelf.length && end.far; n++) {
    for (const c of shelf[n] ?? []) {
      if (best.get(id(c.x, c.y)) !== n) continue; // 後來找到更近的走法了
      if (far(c) < end.far) end = { ...c, far: far(c) };
      if (n && stop(c.x, c.y)) continue;
      for (const [dir, [dx, dy]] of Object.entries(STEPS)) {
        const x = c.x + dx, y = c.y + dy;
        if (x < 0 || y < 0 || x >= w || y >= h || !open(x, y)) continue;
        const m = n + cost(x, y), k = id(x, y);
        if (m >= (best.get(k) ?? Infinity)) continue;
        best.set(k, m);
        came.set(k, { x: c.x, y: c.y, dir });
        (shelf[m] ??= []).push({ x, y });
      }
    }
  }
  const path = [];
  for (let p = came.get(id(end.x, end.y)); p; p = came.get(id(p.x, p.y))) path.unshift(p.dir);
  return { path, far: end.far };
}
