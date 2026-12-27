// 哪裡會遇到野生人類：畫著水池、草皮、工地的「遇敵區」最容易遇到；其他地板也會，遇到的是最近那個遇敵區的人類。
// 例外是「牲畜專用道」：地上漆成綠色的一條路，把出口、便當店、商店、合成工廠和天王連起來。人類很守法，不敢踏進去，
// 想趕路的人走上面就不會被打斷。整條路是自動算出來的，換地圖不用另外畫。這裡只有規則，不碰畫面。
import { MAPS } from './data/maps/index.js';
import { TILES } from './data/tiles.js';

/** 每走一步遇到人類的機率：地板、遇敵區、特殊地點 */
export const RATE = { floor: 0.045, zone: 0.08, special: 0.12 };

const WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const key = (x, y) => y * 100 + x;
const tile = (m, x, y) => m.rows[y]?.[x] ?? '#';

function build(m) {
  const lane = new Set(), home = new Map();
  if (!m.encounters) return { lane, home, marks: [] };
  const floor = (x, y) => { const t = tile(m, x, y); return !!TILES[t] && !TILES[t].solid && t !== '~'; };
  const people = new Map((m.npcs ?? []).map((n) => [key(n.x, n.y), n]));
  const things = new Set(m.objects.map((o) => key(o.x, o.y)));
  // 一格要花多少力氣：遇敵區、小樹和石頭盡量繞開；擋路的訓練家打贏就會讓開，所以算走得過去；其他人是走不過去的
  const cost = (x, y) => {
    if (!floor(x, y)) return Infinity;
    const n = people.get(key(x, y));
    if (n && !n.trainer) return Infinity;
    return 1 + (n ? 6 : 0) + (things.has(key(x, y)) ? 30 : 0) + (m.encounters[tile(m, x, y)] ? 5 : 0);
  };
  const beside = (list) => new Set(list.flatMap(({ x, y }) => WAYS.map(([dx, dy]) => [x + dx, y + dy])).filter(([x, y]) => cost(x, y) < Infinity).map(([x, y]) => key(x, y)));
  const cells = (ch) => m.rows.flatMap((row, y) => [...row].map((c, x) => (c === ch ? { x, y } : null)).filter(Boolean));
  const goals = [
    ...(m.warps ?? []).map((w) => new Set([key(w.x, w.y)])),
    beside((m.signs ?? []).filter((s) => s.heal)),
    beside([...(m.signs ?? []), ...(m.npcs ?? [])].filter((s) => s.shop)),
    beside(cells('8')),
    beside((m.npcs ?? []).filter((n) => n.trainer?.leader)),
    beside((m.npcs ?? []).filter((n) => n.action === 'stamp')),
  ].filter((g) => g.size);

  /** 從已經鋪好的路（一開始是第一個出口）接到目標，盡量走直線 */
  const connect = (goal) => {
    const best = new Map(), todo = [];
    const push = (x, y, d, dir, from) => {
      const k = key(x, y) * 4 + Math.max(0, dir);
      if ((best.get(k) ?? Infinity) <= d) return;
      best.set(k, d);
      (todo[Math.round(d * 2)] ??= []).push({ x, y, d, dir, from });
    };
    for (const k of lane) push(k % 100, Math.floor(k / 100), 0, -1, null);
    for (let i = 0; i < todo.length; i++) for (const s of todo[i] ?? []) {
      if (goal.has(key(s.x, s.y))) {
        for (let p = s; p; p = p.from) lane.add(key(p.x, p.y));
        return;
      }
      WAYS.forEach(([dx, dy], dir) => {
        const c = cost(s.x + dx, s.y + dy);
        if (c < Infinity) push(s.x + dx, s.y + dy, s.d + c + (s.dir >= 0 && s.dir !== dir ? 1.5 : 0), dir, s);
      });
    }
  };
  const first = goals.shift();
  if (first) lane.add([...first][0]);
  goals.forEach(connect);
  // 鋪成兩格寬，手機上比較好走；不佔用畫好的遇敵區，也不蓋到人和東西
  for (const k of [...lane]) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) {
    const x = (k % 100) + dx, y = Math.floor(k / 100) + dy;
    if (floor(x, y) && !m.encounters[tile(m, x, y)] && !people.has(key(x, y)) && !things.has(key(x, y))) lane.add(key(x, y));
  }

  // 地上漆的「牲畜專用」四個字：直的、橫的路段都漆，隔遠一點才漆下一個
  const marks = [], far = (x, y) => marks.every((p) => Math.abs(p.x - x) + Math.abs(p.y - y) > 9);
  const full = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!lane.has(key(x + i, y + j))) return false; return true; };
  for (const k of [...lane].sort((a, b) => a - b)) {
    const x = k % 100, y = Math.floor(k / 100);
    if (!far(x, y)) continue;
    if (full(x, y, 4, 2)) marks.push({ x, y, flat: true });
    else if (full(x, y, 2, 4)) marks.push({ x, y, flat: false });
  }

  // 其他地板歸給最近的遇敵區（特殊地點和深水不算，那裡要真的走進去才有）；出口、櫃台前面那一格留白
  const calm = new Set([...lane, ...(m.warps ?? []).flatMap((w) => [[0, 0], ...WAYS].map(([dx, dy]) => key(w.x + dx, w.y + dy)))]);
  let edge = m.rows.flatMap((row, y) => [...row].map((c, x) => ('WFEV'.includes(c) && m.encounters[c] ? { x, y, t: c } : null)).filter(Boolean));
  const seen = new Set(edge.map((p) => key(p.x, p.y)));
  while (edge.length) {
    const next = [];
    for (const p of edge) for (const [dx, dy] of WAYS) {
      const x = p.x + dx, y = p.y + dy, k = key(x, y);
      if (seen.has(k) || !floor(x, y)) continue;
      seen.add(k);
      if (!m.encounters[tile(m, x, y)] && !calm.has(k)) home.set(k, p.t);
      next.push({ x, y, t: p.t });
    }
    edge = next;
  }
  return { lane, home, marks };
}

const cache = new Map();
const of = (m) => { if (!cache.has(m)) cache.set(m, build(m)); return cache.get(m); };

/** 牲畜專用道：不會遇到野生人類 */
export const onLane = (m, x, y) => of(m).lane.has(key(x, y));
/** 這一格會遇到哪個地區的人類（areas.js 的地區代號）；不會遇到就是 null */
export function zoneArea(m, x, y) {
  if (!m?.encounters || onLane(m, x, y)) return null;
  return m.encounters[tile(m, x, y)] ?? m.encounters[of(m).home.get(key(x, y))] ?? null;
}
/** 站在畫出來的遇敵區裡（不是普通地板） */
export const inZone = (m, x, y) => !!m?.encounters?.[tile(m, x, y)] && !onLane(m, x, y);
/** 地上「牲畜專用」四個字漆在哪裡：[{ x, y 左上角, flat 橫的還是直的 }] */
export const laneMarks = (m) => of(m).marks;
/** 這張地圖的路和會遇敵的格子（測試、統計用） */
export const layout = (id) => of(MAPS[id]);
