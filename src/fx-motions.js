// 招式動畫的「動作」（純計算，不碰畫面）：給進度 k（0～1），算出這一格要畫什麼，再交給 battle-fx.js 畫。
// go＝出招到打中為止；hit＝打中之後（跟扣血同時播）；補血、強化這類沒有打人的招，go 播完接著播 hit。
// 道具圖一律朝右，對手出招時整個左右翻面，所以這裡的橫向距離都乘 E.dir，角度 r 寫「朝右時順時針」就好。
// 哪一招用哪個動作、哪個道具，寫在 data/fx.js。

const TAU = Math.PI * 2;
const { sin, cos, abs, max, min, floor } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
/** 把整段時間的 a～b 這一截換成 0～1 */
const seg = (k, a, b) => clamp((k - a) / (b - a));
const out = (k) => 1 - (1 - k) ** 2; // 先快後慢
const inn = (k) => k * k; // 先慢後快
const pop = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // 彈出來，超過一點再回來
const bump = (k) => sin(clamp(k) * Math.PI); // 0 → 1 → 0
const frac = (v) => v - floor(v);
/** 固定的亂數：同一招每次播都一樣 */
const rnd = (i, j = 0) => frac(sin(i * 127.1 + j * 311.7 + 17.3) * 43758.5453);

/** 記下這一格要畫的東西。front 畫在人物前面，back 畫在人物後面 */
export class Pen {
  list = [];
  put(name, x, y, o = {}) { this.list.push({ t: 'put', name, x, y, ...o }); }
  dot(kind, x, y, size, life = 0.4, i = 0) { this.list.push({ t: 'dot', kind, x, y, size, life, i }); }
  burst(name, x, y, k, s = 1) { if (k >= 0 && k < 1) this.list.push({ t: 'burst', name, x, y, f: floor(k * 4), s }); }
  arc(x, y, r, a0, a1, color, a = 1, w = 3) { if (r > 0) this.list.push({ t: 'arc', x, y, r, a0, a1, color, a, w }); }
  line(x0, y0, x1, y1, color, a = 1, w = 2) { this.list.push({ t: 'line', x0, y0, x1, y1, color, a, w }); }
  zap(x0, y0, x1, y1, seed, a = 1) { this.list.push({ t: 'zap', x0, y0, x1, y1, seed, a }); }
  tint(color, a) { if (a > 0) this.list.push({ t: 'tint', color, a }); }
  shade(x, y, r, a) { this.list.push({ t: 'shade', x, y, r, a }); }
}

// ───── 小零件 ─────
/** 往四面八方噴開 */
const spray = (g, kind, x, y, k, { n = 12, r = 50, fall = 0, size = 5, seed = 0 } = {}) => {
  for (let i = 0; i < n; i++) {
    const a = rnd(i, seed) * TAU, d = r * (0.4 + 0.6 * rnd(i, seed + 1)) * out(k);
    g.dot(kind, x + cos(a) * d, y + sin(a) * d * 0.8 + fall * k * k, size * (1.2 - k * 0.7), k, i);
  }
};
/** 從腳邊一路往上飄（或 down 往下掉） */
const rise = (g, kind, x, y, k, { n = 12, w = 46, h = 96, size = 5, seed = 0, down = false } = {}) => {
  for (let i = 0; i < n; i++) {
    const q = k * 1.7 - rnd(i, seed) * 0.7;
    if (q <= 0 || q >= 1) continue;
    g.dot(kind, x + (rnd(i, seed + 1) - 0.5) * 2 * w + sin(q * 7 + i) * 3, y + (down ? q * h - h : -q * h), size * (0.8 + 0.5 * rnd(i, seed + 2)), q, i);
  }
};
/** 一股連續的水／火／風，從 p 噴到 q。lift：往上拱的高度 */
const stream = (g, kind, p, q, k, { n = 34, w = 9, size = 7, lift = 0, seed = 0, rate = 2.4, keep = false } = {}) => {
  const reach = seg(k, 0, 0.4), stop = keep ? 0 : seg(k, 0.85, 1);
  for (let i = 0; i < n; i++) {
    const t = frac((i + rnd(i, seed) * 0.8) / n + k * rate);
    if (t > reach || t < stop) continue;
    const s = (rnd(i, seed + 1) - 0.5) * 2 * w * (0.35 + t);
    g.dot(kind, lerp(p[0], q[0], t) + s * 0.3, lerp(p[1], q[1], t) - lift * 4 * t * (1 - t) + s, size * (0.7 + t * 0.7), t * 0.75, i);
  }
};
/** 同一個道具拖著殘影移動。at(q) 回傳位置 */
const trail = (g, name, at, q, o, gaps = [0.14, 0.07]) => {
  for (const d of gaps) if (q > d) { const [x, y] = at(q - d); g.put(name, x, y, { ...o, a: 0.28 * (o.a ?? 1) }); }
  const [x, y] = at(q);
  g.put(name, x, y, o);
  return [x, y];
};
/** 打中之後彈開、淡掉 */
const bounceOff = (k, E, s = 1, r = 0.5) => E.front.put(E.p, E.D.x - E.dir * 44 * out(k), E.D.y - 26 * bump(k * 0.7), { s: s * (1 - 0.15 * k), r: -r * k, a: 1 - inn(k) });
/** 往對方吹過去的風線 */
const gust = (g, E, k, { n = 14, kind = 'wind', spread = 74 } = {}) => {
  for (let i = 0; i < n; i++) {
    const q = seg(k, rnd(i, 3) * 0.55, rnd(i, 3) * 0.55 + 0.45);
    if (q <= 0 || q >= 1) continue;
    const [x, y] = E.P(q * 1.25 - 0.05, 8), off = (rnd(i, 4) - 0.5) * spread;
    const len = (22 + 30 * rnd(i, 5)) * bump(q), a = E.aim * E.dir;
    g.line(x, y + off, x - E.dir * len * cos(a), y + off - E.dir * len * sin(a), i % 3 ? '#e8fff4' : '#9fdcc0', 0.9 * bump(q), i % 2 ? 3 : 2);
    if (i % 4 === 0) g.dot(kind, x, y + off, 6, q);
  }
};

const M = {
  // ═════════ 打人的 ═════════
  /** 衝撞：道具在身前成形，自己跟在後面一起撞上去 */
  charge: { ms: 620, after: 280,
    go(k, E) {
      const a = seg(k, 0, 0.4), b = inn(seg(k, 0.4, 1));
      E.u.x = E.dir * (-14 * out(a) * (1 - b) + 44 * b);
      if (E.o.elec) for (let i = 0; i < 3; i++) if (frac(k * 9 + i / 3) < 0.5) E.front.zap(...E.P(0.16 + 0.84 * b - 0.16), ...E.P(0.16 + 0.84 * b), i + floor(k * 14));
      for (let i = 0; i < 9; i++) { const q = b - i * 0.05; if (q > 0) E.front.dot(E.kind, E.P(0.1 + 0.84 * q)[0] - E.dir * 24, E.P(0.1 + 0.84 * q)[1] + 30 - rnd(i, 1) * 16, 8 - i * 0.5, i / 10); }
      trail(E.front, E.p, (q) => { const [x, y] = E.P(0.16 + 0.84 * q); return [x + (b ? 0 : sin(k * 110) * 1.6), y]; }, b, { s: lerp(0.5, 1.1, pop(a)) + 0.2 * b, a: min(1, a * 2.5) });
    },
    hit(k, E) { bounceOff(k, E, 1.3, 0.35); } },

  /** 自己跳起來，整個人壓在對方身上 */
  pounce: { ms: 640, after: 320,
    go(k, E) {
      const a = seg(k, 0, 0.25), b = seg(k, 0.25, 1);
      Object.assign(E.u, { x: E.dx * 0.94 * b, y: (E.dy - 8) * b - 84 * bump(b), sy: 1 - 0.18 * bump(a), sx: 1 + 0.12 * bump(a) });
      E.back.shade(E.D.x, E.feetD, 14 + 30 * b, 0.35 * b);
      if (b > 0.6) rise(E.front, 'wind', E.D.x, E.D.y - 40, seg(b, 0.6, 1), { n: 6, h: 60 });
    },
    hit(k, E) {
      Object.assign(E.u, { x: E.dx * 0.94 * (1 - inn(k)), y: (E.dy - 8) * (1 - inn(k)) - 40 * bump(k), sy: 1 - 0.25 * bump(k * 3) });
      E.f.sy = 1 - 0.35 * bump(k * 1.6);
      spray(E.front, 'smoke', E.D.x, E.feetD - 6, k, { n: 14, r: 74, size: 10 });
    } },

  /** 丟出去：往後舉、甩出一道弧線，邊飛邊轉 */
  throw: { ms: 580, after: 260,
    go(k, E) {
      const a = seg(k, 0, 0.26), b = seg(k, 0.26, 1), hand = [E.A.x - E.dir * 16 * a, E.A.y - 14 - 34 * a];
      E.u.x = E.dir * (-9 * out(a) * (1 - b) + 12 * bump(b * 2));
      const lift = E.o.lift ?? 40, spin = (E.o.spin ?? 1) * TAU;
      const at = (q) => [lerp(hand[0], E.D.x, q), lerp(hand[1], E.D.y, q) - lift * 4 * q * (1 - q)];
      const [x, y] = trail(E.front, E.p, at, b, { r: spin * b - 0.4 * a * (1 - b), s: lerp(0.75, E.o.big ?? 1.1, b), a: min(1, a * 3) }, b ? [0.12, 0.06] : []);
      if (b && E.kind !== 'star') for (let i = 0; i < 6; i++) E.front.dot(E.kind, x - E.dir * (12 + i * 9), y + (rnd(i, floor(k * 20)) - 0.5) * 18 + i * 1.5, 7 - i * 0.7, 0.2 + i / 8);
    },
    hit(k, E) { bounceOff(k, E, E.o.big ?? 1.1, 1.4); } },

  /** 連發：一個接一個射過去。n＝一次射幾個；多段攻擊每一段再射一個 */
  volley: { ms: (o) => 380 + 110 * ((o.n ?? 1) - 1), after: 200,
    go(k, E) {
      const n = E.o.n ?? 1, w = n === 1 ? 1 : 0.5;
      E.u.x = E.dir * 7 * abs(sin(k * Math.PI * max(1, n - 1)));
      for (let i = 0; i < n; i++) {
        const j = i + E.i * 7, t0 = n === 1 ? 0 : ((1 - w) * i) / (n - 1), q = seg(k, t0, t0 + w), last = i === n - 1;
        const ox = last ? 0 : (rnd(j, 1) - 0.5) * 56, oy = last ? (rnd(j, 5) - 0.5) * 20 : (rnd(j, 2) - 0.5) * 50, bend = (rnd(j, 3) - 0.45) * (E.o.bend ?? 60);
        if (q <= 0) continue;
        const from = [E.A.x + E.dir * 26, E.A.y - 14];
        const at = (t) => [lerp(from[0], E.D.x + ox, t), lerp(from[1], E.D.y + oy, t) - bend * 4 * t * (1 - t)];
        if (q < 1 || (last && k >= 1)) trail(E.front, E.p, at, inn(q) * 0.4 + q * 0.6, { r: (E.o.spin ?? 0) * TAU * q + (E.o.spin ? 0 : E.aim * 0.7), s: 0.9 }, [0.1]);
        else if (k < t0 + w + 0.22) { const h = seg(k, t0 + w, t0 + w + 0.22); E.front.burst(E.o.small ?? E.burst, E.D.x + ox, E.D.y + oy, h, 0.55); }
      }
    },
    hit(k, E) { E.front.put(E.p, E.D.x + E.dir * 26 * k * (E.i % 2 ? 1 : -1), E.D.y - 30 * bump(k) + 40 * k * k, { r: 3 * k, s: 0.9 - 0.2 * k, a: 1 - k }); if (E.o.bits) E.front.put(E.o.bits, E.D.x, E.D.y - 10 + 20 * k, { s: 0.8 + 1.4 * out(k), r: k, a: 1 - inn(k) }); } },

  /** 直直射過去：箭、火花 */
  shoot: { ms: 440, after: 220,
    go(k, E) {
      const a = seg(k, 0, 0.35), b = inn(seg(k, 0.35, 1));
      E.u.x = -E.dir * 8 * out(a) * (1 - b);
      const at = (q) => E.P(0.14 + 0.86 * q);
      for (let i = 0; i < 12; i++) { const q = b - i * 0.035; if (q > 0) { const [x, y] = at(q); E.front.dot(E.kind, x - E.dir * 20, y + (rnd(i, floor(k * 24)) - 0.5) * 14, 8 - i * 0.5, i / 12); } }
      trail(E.front, E.p, at, b, { r: E.aim - E.tilt, s: 0.8 + 0.4 * out(a), a: min(1, a * 3) }, [0.16, 0.08]);
    },
    hit(k, E) { E.front.put(E.p, E.D.x + E.dir * 8, E.D.y, { r: E.aim - E.tilt, s: 1.2 + 0.3 * k, a: 1 - k }); } },

  /** 從天上掉下來壓住。slant：斜斜地砸過來 */
  drop: { ms: 600, after: 420,
    go(k, E) {
      const a = seg(k, 0, 0.3), b = inn(seg(k, 0.3, 1)), s = E.o.big ?? 1.15, sl = E.o.slant ?? 0;
      E.u.y = -7 * bump(a);
      E.back.shade(E.D.x, E.feetD, 16 + 34 * k, 0.45 * k);
      if (sl) for (let i = 0; i < 10; i++) { const q = b - i * 0.04; if (q > 0) E.front.dot(E.kind, E.D.x - E.dir * sl * (1 - q) - E.dir * (rnd(i, 1) - 0.3) * 20, E.D.y - 170 * (1 - q) - 12 * i, 11 - i * 0.7, i / 11); }
      trail(E.front, E.p, (q) => [E.D.x - E.dir * sl * (1 - q), lerp(-90, E.D.y + 8, q)], b, { s, r: (E.o.spin ?? 0) * (1 - b) }, b ? [0.12, 0.06] : []);
    },
    hit(k, E) {
      const q = bump(k * 2.2);
      E.f.sy = 1 - 0.3 * bump(k * 1.4);
      E.front.put(E.p, E.D.x, E.D.y + 8 + 10 * q, { s: E.o.big ?? 1.15, sy: 1 - 0.2 * q, sx: 1 + 0.12 * q, a: 1 - seg(k, 0.65, 1) });
      spray(E.front, E.o.dust ?? 'smoke', E.D.x, E.feetD - 4, k, { n: 14, r: 78, size: 9 });
    } },

  /** 一大堆從天上灑下來 */
  rain: { ms: 860, after: 260,
    go(k, E) {
      const n = E.o.n ?? 12;
      E.u.y = -6 * bump(k * 3);
      for (let i = 0; i < n; i++) {
        const t0 = (i / n) * 0.6, q = seg(k, t0, t0 + 0.4), x = E.D.x + (rnd(i, 1) - 0.5) * 104, y = E.feetD - 6 - rnd(i, 2) * 40;
        if (q > 0 && q < 1) E.front.put(E.p, x - E.dir * 30 * (1 - q), lerp(-40, y, inn(q)), { s: E.o.small ?? 0.6, r: (rnd(i, 3) - 0.5) * 2 + q * 3 });
        else if (q >= 1 && k < t0 + 0.55) spray(E.front, E.kind, x, y, seg(k, t0 + 0.4, t0 + 0.55), { n: 5, r: 22, size: 5, seed: i });
      }
      if (E.o.shake) E.front.put(E.p, E.D.x - E.dir * 26, 22 + 6 * sin(k * 40), { s: 1.2, r: 0.25 * sin(k * 40) });
      rise(E.front, E.kind, E.D.x, E.feetD, k, { n: 22, w: 54, h: 140, down: true, size: 4 });
    },
    hit(k, E) { spray(E.front, E.kind, E.D.x, E.D.y + 10, k, { n: 14, r: 60, fall: 30 }); } },

  /** 前面擋著一道磚牆，直接撞破衝過去 */
  smash: { ms: 780, after: 300,
    go(k, E) {
      const a = seg(k, 0, 0.3), b = inn(seg(k, 0.3, 1)), [wx, wy] = E.P(0.5), q = seg(b, 0.4, 1);
      E.u.x = -E.dir * 18 * out(a) * (1 - b) + E.dx * 0.84 * b; E.u.y = E.dy * 0.84 * b - (b ? 0 : 3 * abs(sin(k * 40)));
      E.front.put(q ? E.p : 'brickwall', wx, wy + 12, { s: 0.95, a: min(1, a * 4) * (1 - 0.9 * q) });
      if (q) { E.shake = 4; for (let i = 0; i < 16; i++) { const t = rnd(i, 1) * TAU; E.front.dot('brick', wx + cos(t) * 90 * q * (0.4 + rnd(i, 2)) + E.dir * 40 * q, wy + 12 + sin(t) * 60 * q + 60 * q * q, 6 + 7 * rnd(i, 3), q * 0.8); } }
    },
    hit(k, E) { E.u.x = E.dx * 0.84 * (1 - inn(k)); E.u.y = E.dy * 0.84 * (1 - inn(k)) - 34 * bump(k); } },

  /** 貼著地面橫掃一大片 */
  sweep: { ms: 560, after: 320,
    go(k, E) {
      const a = seg(k, 0, 0.35), b = inn(seg(k, 0.35, 1)), at = (q) => [E.D.x + E.dir * lerp(-96, 34, q), E.feetD - 40 + 8 * bump(q)];
      E.u.x = E.dir * (-8 * out(a) * (1 - b) + 22 * b);
      for (let i = 0; i < 16; i++) { const q = b - i * 0.045; if (q > 0) E.front.dot(E.kind, at(q)[0] + E.dir * 26, E.feetD - 4 - 26 * rnd(i, 1) * (i / 16), 9 - i * 0.4, i / 16); }
      trail(E.front, E.p, at, b, { r: lerp(-0.2, 1.1, b), s: 1.1, a: min(1, a * 3) }, [0.2, 0.1]);
    },
    hit(k, E) { E.f.y = -24 * bump(k); E.front.put(E.p, E.D.x + E.dir * (34 + 30 * out(k)), E.feetD - 40, { r: 1.1 + 0.3 * k, s: 1.1, a: 1 - inn(k) }); spray(E.front, E.kind, E.D.x, E.feetD - 8, k, { n: 14, r: 72, size: 8 }); } },

  /** 揮武器：從高處甩一大圈打下來。grip＝握把在圖上的位置 */
  swing: { ms: 500, after: 220,
    go(k, E) {
      const a = seg(k, 0, 0.45), b = inn(seg(k, 0.45, 1)), flipY = E.i % 2 ? -1 : 1;
      E.u.x = E.dir * (-6 * out(a) * (1 - b) + 18 * b);
      const x = E.D.x - E.dir * 56, y = E.D.y + 24 * flipY, th = (v) => flipY * lerp(-2.4, 0.05, v) - (flipY < 0 ? 0.3 : 0), [gx, gy] = E.o.grip ?? [0.08, 0.92];
      const o = { px: gx, py: gy, s: (E.o.big ?? 1.1) * lerp(0.6, 1, pop(a)), a: min(1, a * 3) };
      for (const d of [0.3, 0.2, 0.1]) if (b > d) E.front.put(E.p, x, y, { ...o, r: th(b - d) - E.tilt, a: 0.3 - d * 0.6 });
      E.front.put(E.p, x, y, { ...o, r: th(b) - 0.25 * out(a) * (1 - b) - E.tilt });
      if (b > 0.05) E.front.arc(x, y, 84, E.dir > 0 ? th(max(0, b - 0.5)) : Math.PI - th(max(0, b - 0.5)), E.dir > 0 ? th(b) : Math.PI - th(b), '#ffffff', 0.55 * b, 7);
    },
    hit(k, E) { const [gx, gy] = E.o.grip ?? [0.08, 0.92], f = E.i % 2 ? -1 : 1; E.front.put(E.p, E.D.x - E.dir * (56 + 10 * k), E.D.y + 24 * f, { px: gx, py: gy, s: E.o.big ?? 1.1, r: (f > 0 ? 0.05 : -0.35) + 0.2 * bump(k * 2) * -f - E.tilt, a: 1 - inn(k) }); } },

  /** 斬過去：一道光劃過對方 */
  slash: { ms: 420, after: 300,
    go(k, E) {
      const a = seg(k, 0, 0.4), b = out(seg(k, 0.4, 1)), at = (q) => [E.D.x + E.dir * lerp(-62, 56, q), E.D.y + lerp(-54, 50, q)];
      E.u.x = E.dir * 24 * b;
      E.front.line(...at(max(0, b - 0.7)), ...at(b), '#ffffff', b, 6); E.front.line(...at(max(0, b - 0.7)), ...at(b), '#a8f0ff', b, 3);
      trail(E.front, E.p, at, b, { r: 0.9 * b - 0.4, s: 1.1, a: min(1, a * 3) }, [0.2, 0.1]);
    },
    hit(k, E) {
      E.front.line(E.D.x - E.dir * 62, E.D.y - 54, E.D.x + E.dir * 56, E.D.y + 50, '#ffffff', 1 - k, 8 * (1 - k) + 1);
      E.front.put(E.p, E.D.x + E.dir * (56 + 20 * k), E.D.y + 50, { r: 0.5, s: 1.1, a: 1 - k });
      spray(E.front, 'water', E.D.x, E.D.y, k, { n: 12, r: 64 });
    } },

  /** 長兵器往前猛刺 */
  stab: { ms: 440, after: 240,
    go(k, E) {
      const a = seg(k, 0, 0.45), b = out(seg(k, 0.45, 0.95)), near = E.i ? 0.7 : 0.45;
      E.u.x = E.dir * (-10 * out(a) * (1 - b) + 26 * b);
      const j = E.i ? (rnd(E.i, 9) - 0.5) * 40 : 0, at = (q) => { const [x, y] = E.P(lerp(near - 0.12 * out(a), 0.9, q)); return [x, y + j * q]; };
      if (b) for (let i = 0; i < 5; i++) { const [x, y] = at(b); E.front.line(x - E.dir * (50 + i * 12), y + (i - 2) * 9 + 14, x - E.dir * (90 + i * 16), y + (i - 2) * 9 + 27, '#ffffff', 0.7 * (1 - b) + 0.15, 2); }
      const [x, y] = trail(E.front, E.p, at, b, { r: E.aim - E.tilt, s: 1.1, a: min(1, a * 3) }, [0.3, 0.15]);
      if (E.kind !== 'star') spray(E.front, E.kind, x + E.dir * 34, y - 10, frac(k * 3), { n: 6, r: 22, size: 6 });
    },
    hit(k, E) { const q = bump(k * 1.5), [x, y] = E.P(0.9); E.front.put(E.p, x - E.dir * (26 * k) + E.dir * 6 * q, y, { r: E.aim - E.tilt, s: 1.1, a: 1 - inn(k) }); } },

  /** 拳頭越飛越大 */
  punch: { ms: 420, after: 240,
    go(k, E) {
      const a = seg(k, 0, 0.38), b = inn(seg(k, 0.38, 1)), j = E.i ? (rnd(E.i, 4) - 0.5) * 46 : 0, jx = E.i ? (rnd(E.i, 6) - 0.5) * 40 : 0;
      E.u.x = E.dir * (-12 * out(a) * (1 - b) + 34 * b);
      const at = (q) => { const [x, y] = E.P(0.18 + 0.78 * q); return [x + jx * q, y + j * q]; }, [x, y] = at(b);
      if (b) for (let i = 0; i < 7; i++) { const o = (i - 3) * 12; E.front.line(x - E.dir * 34, y + o, x - E.dir * (60 + 60 * b * rnd(i, 2)), y + o + 14, '#ffffff', 0.55, 2); }
      if (E.o.elec) for (let i = 0; i < 3; i++) E.front.zap(x - E.dir * 50, y + (i - 1) * 20, x + E.dir * 20, y + (i - 1) * 12, i + floor(k * 18));
      trail(E.front, E.p, at, b, { r: E.aim - E.tilt, s: lerp(0.45, 0.8, a) + 0.75 * b, a: min(1, a * 3) }, E.o.ghost ? [0.42, 0.28, 0.14] : [0.16, 0.08]);
    },
    hit(k, E) { const jx = E.i ? (rnd(E.i, 6) - 0.5) * 40 : 0, j = E.i ? (rnd(E.i, 4) - 0.5) * 46 : 0; E.front.put(E.p, E.D.x - E.dir * (10 + 34 * k) + jx, E.D.y + 4 + j, { r: E.aim - E.tilt, s: 1.55 - 0.3 * k, a: 1 - inn(k) }); } },

  /** 噴射：道具在身前，一股水／火／光持續噴向對方 */
  beam: { ms: 820, after: 280,
    go(k, E) {
      const a = seg(k, 0, 0.2), b = seg(k, 0.2, 1), jig = b ? sin(k * 120) * 1.5 : 0;
      const x = E.A.x + E.dir * (44 + jig), y = E.A.y - 14, mouth = [x + E.dir * (E.o.mouth?.[0] ?? 34), y + (E.o.mouth?.[1] ?? -12)];
      E.u.x = -E.dir * 7 * min(1, b * 4);
      if (E.o.light) { // 光束：一整條亮帶
        const w = 26 * min(1, b * 3) * (0.8 + 0.2 * sin(k * 70)), q = seg(b, 0, 0.35), ex = lerp(mouth[0], E.D.x, q), ey = lerp(mouth[1], E.D.y, q);
        for (const [c, f] of [['#f8a838', 1], ['#ffd868', 0.66], ['#fffbe0', 0.3]]) E.front.line(...mouth, ex, ey, c, 0.8, w * f);
      } else stream(E.front, E.kind, mouth, [E.D.x, E.D.y], b, { w: E.o.wide ?? 11, n: 80, size: 8, keep: true });
      if (b > 0.4) { E.f.x = E.dir * 5 + sin(k * 90) * 2; E.front.burst(E.burst, E.D.x, E.D.y, frac((b - 0.4) * 3.3), 0.8); }
      E.front.put(E.p, x, y, { r: E.aim - E.tilt, s: lerp(0.5, 1, pop(a)), a: min(1, a * 3) });
    },
    hit(k, E) {
      const mouth = [E.A.x + E.dir * (44 + (E.o.mouth?.[0] ?? 34)), E.A.y - 14 + (E.o.mouth?.[1] ?? -12)];
      if (!E.o.light) stream(E.front, E.kind, mouth, [E.D.x, E.D.y], 0.85 + 0.15 * min(1, k * 2.5), { w: E.o.wide ?? 11, n: 80, size: 8, rate: 7 });
      E.front.put(E.p, E.A.x + E.dir * 44, E.A.y - 14, { r: E.aim - E.tilt, a: 1 - k }); spray(E.front, E.kind, E.D.x, E.D.y, k, { n: 16, r: 70, fall: 24, size: 7 }); } },

  /** 一整片蓋過去：雪崩、沙塵 */
  wave: { ms: 880, after: 280,
    go(k, E) {
      const b = k, at = (q) => { const [x, y] = E.P(lerp(-0.25, 1, q)); return [x, y + (1 - q) * 10]; };
      E.u.y = -5 * bump(k * 3);
      for (let i = 0; i < 26; i++) { const q = b - rnd(i, 1) * 0.3; if (q > 0) { const [x, y] = at(q); E.front.dot(E.kind, x + (rnd(i, 2) - 0.5) * 80, y + (rnd(i, 3) - 0.5) * 80 + 10, 5 + 6 * rnd(i, 4), frac(k * 2 + rnd(i, 5))); } }
      for (const [d, s, oy] of [[0.24, 0.8, 24], [0.12, 1, -18], [0, E.o.big ?? 1.4, 6]]) if (b > d) { const [x, y] = at(b - d); E.front.put(E.p, x, y + oy + sin(k * 26 + d * 30) * 5, { s, r: (E.o.spin ?? 0) * k * TAU + sin(k * 20 + d * 20) * 0.12, a: min(1, (b - d) * 5) * (d ? 0.75 : 1) }); }
      if (b > 0.75) E.f.x = sin(k * 100) * 4;
    },
    hit(k, E) { E.front.put(E.p, E.D.x + E.dir * 30 * k, E.D.y + 6 + 20 * k, { s: (E.o.big ?? 1.4) * (1 + 0.15 * k), a: 1 - k }); spray(E.front, E.kind, E.D.x, E.D.y + 10, k, { n: 22, r: 90, fall: 40, size: 8 }); } },

  /** 颳大風：道具在自己這邊搧／吹，風線掃過整個畫面 */
  gust: { ms: 860, after: 260,
    go(k, E) {
      const a = seg(k, 0, 0.18), w = E.o.fan ? sin(k * 22) * 0.6 : sin(k * 90) * 0.04;
      E.u.x = E.dir * 4 * sin(k * 22);
      E.front.put(E.p, E.A.x + E.dir * 46, max(E.o.fan ? 92 : 40, E.A.y - 20), { r: w, px: 0.5, py: E.o.fan ? 0.95 : 0.5, s: lerp(0.4, 1.1, pop(a)), a: min(1, a * 3) });
      if (E.o.light) E.front.tint(E.o.light, 0.22 * abs(sin(k * 16)));
      gust(E.front, E, seg(k, 0.12, 1), { n: 30 });
      if (k > 0.45) { E.f.x = E.dir * 14 * seg(k, 0.45, 1) + sin(k * 80) * 2; E.f.y = -6 * bump(seg(k, 0.45, 1)); }
    },
    hit(k, E) { E.front.put(E.p, E.A.x + E.dir * 46, max(E.o.fan ? 92 : 40, E.A.y - 20), { px: 0.5, py: E.o.fan ? 0.95 : 0.5, s: 1.1, a: 1 - k }); gust(E.front, E, 0.6 + 0.4 * k, { n: 20 }); } },

  /** 龍捲風：在對方腳下捲起來 */
  tornado: { ms: 900, after: 320,
    go(k, E) {
      const a = seg(k, 0, 0.18), b = seg(k, 0.2, 0.7);
      E.front.put(E.p, E.A.x + E.dir * 46, E.A.y - 18, { r: E.aim - E.tilt + sin(k * 90) * 0.05, s: lerp(0.4, 1.1, pop(a)), a: min(1, a * 3) });
      stream(E.front, 'wind', [E.A.x + E.dir * 74, E.A.y - 24], [E.D.x, E.D.y + 20], seg(k, 0.1, 0.8), { w: 7, n: 24 });
      twister(E, k, b);
      if (b > 0.3) { E.f.y = -26 * seg(k, 0.4, 1); E.f.sx = cos(k * 26); }
    },
    hit(k, E) { E.front.put(E.p, E.A.x + E.dir * 46, E.A.y - 18, { a: 1 - k }); twister(E, 1 + k * 0.4, 1 - k); E.f.y = -26 * (1 - inn(k)); } },

  /** 咬：上下兩排牙齒合起來 */
  bite: { ms: 440, after: 300,
    go(k, E) {
      const a = seg(k, 0, 0.5), b = inn(seg(k, 0.6, 1)), g = lerp(34, -13, b), s = lerp(1.7, 1.35, a), x = E.D.x - E.dir * 4;
      E.u.x = E.dir * 40 * inn(k);
      E.front.put(E.p, x, E.D.y - g, { s, half: 'top', r: -0.3 * (1 - b), a: a * 0.95 });
      E.front.put(E.p, x, E.D.y + g, { s, half: 'bottom', r: 0.3 * (1 - b), a: a * 0.95 });
    },
    hit(k, E) {
      const j = sin(k * 50) * 4 * (1 - k), x = E.D.x - E.dir * 4 + j, a = 1 - seg(k, 0.5, 1);
      E.f.x = j; E.u.x = E.dir * 40 * (1 - k);
      E.front.put(E.p, x, E.D.y + 13, { s: 1.35, half: 'top', a }); E.front.put(E.p, x, E.D.y - 13, { s: 1.35, half: 'bottom', a });
      if (E.o.tear) E.front.put(E.o.tear, E.D.x + E.dir * 50 * k, E.D.y - 20 - 60 * bump(k * 0.8), { r: 2.5 * k, a: 1 - seg(k, 0.7, 1) });
    } },

  /** 夾／纏：從外面套上去，一圈一圈勒緊 */
  wrap: { ms: 640, after: 420,
    go(k, E) {
      const a = seg(k, 0, 0.5), b = seg(k, 0.5, 1);
      const [x, y] = E.P(0.2 + 0.8 * out(a), 26);
      E.u.x = E.dir * 10 * bump(k);
      E.front.put(E.p, x, y + 10 * b, { s: lerp(0.6, 1.5, out(a)) - 0.2 * pop(b), r: (1 - out(a)) * 4 * (E.o.spin ?? 1) });
    },
    hit(k, E) {
      const q = abs(sin(k * Math.PI * 3)) * (1 - k * 0.5);
      E.f.sx = 1 - 0.24 * q; E.f.sy = 1 + 0.08 * q;
      E.front.put(E.p, E.D.x, E.D.y + 10, { s: 1.3, sx: 1 - 0.22 * q, sy: 1 + 0.06 * q, a: 1 - seg(k, 0.7, 1) });
      spray(E.front, E.kind, E.D.x, E.D.y + 6, frac(k * 2), { n: 8, r: 46, fall: 20, seed: floor(k * 2) });
    } },

  /** 貼著地面衝過去：推車、礦車、機車 */
  roll: { ms: 640, after: 320,
    go(k, E) {
      const a = seg(k, 0, 0.25), b = inn(seg(k, 0.25, 1)), at = (q) => [lerp(E.A.x - E.dir * 10, E.D.x - E.dir * 14, q), lerp(E.feetA - 26, E.feetD - 26, q) - 3 * abs(sin(q * 26))];
      E.u.x = E.dir * (-8 * out(a) * (1 - b) + 26 * bump(b));
      for (let i = 0; i < 12; i++) { const q = b - i * 0.045; if (q > 0) { const [x, y] = at(q); E.front.dot(E.kind, x - E.dir * 36, y + 18 - i * 1.6 - (E.kind === 'gem' ? 40 * rnd(i, 2) : 0), 5 + i * 0.6, i / 12, i); } }
      trail(E.front, E.p, at, b, { r: (E.o.lean ?? 0) * bump(b) - 0.12 * out(a) * (1 - b), s: lerp(0.6, 1.1, pop(a)), a: min(1, a * 3) }, b ? [0.1, 0.05] : []);
    },
    hit(k, E) { E.front.put(E.p, E.D.x - E.dir * (14 + 40 * out(k)), E.feetD - 26 - 34 * bump(k), { r: -0.7 * k, s: 1.1, a: 1 - inn(k) }); } },

  /** 圍著對方轉圈，越轉越大。behind：像法陣一樣在背後轉 */
  spin: { ms: 780, after: 320,
    go(k, E) {
      const s = lerp(0.3, E.o.big ?? 1.35, out(k));
      E.u.y = -5 * bump(k * 3);
      (E.o.behind ? E.back : E.front).put(E.p, E.D.x, E.D.y, { s, r: k * TAU * (E.o.turns ?? 1.5), a: min(1, k * 4) });
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + k * 9, r = 46 * s; E.front.dot(E.kind, E.D.x + cos(a) * r, E.D.y + sin(a) * r, 5 + 4 * rnd(i, 1), frac(k * 3 + i / 14)); }
    },
    hit(k, E) { (E.o.behind ? E.back : E.front).put(E.p, E.D.x, E.D.y, { s: (E.o.big ?? 1.35) * (1 + 0.4 * k), r: k * 3, a: 1 - k }); spray(E.front, E.kind, E.D.x, E.D.y, k, { n: 18, r: 84, size: 7 }); } },

  /** 從高空俯衝，穿過對方再飛走 */
  swoop: { ms: 600, after: 320,
    go(k, E) {
      const b = inn(seg(k, 0.12, 1)) * 0.6 + seg(k, 0.12, 1) * 0.4, from = [E.A.x - E.dir * 60, -30];
      const at = (q) => [lerp(from[0], E.D.x, q), lerp(from[1], E.D.y, q) + 74 * bump(q)];
      E.u.y = -10 * bump(k * 2);
      const [x, y] = trail(E.front, E.p, at, b, { r: lerp(0.8, -0.5, b) * (E.o.turn ?? 1), s: lerp(0.8, 1.2, b) }, [0.14, 0.07]);
      for (let i = 0; i < 5; i++) E.front.line(x - E.dir * (40 + i * 7), y - 16 + i * 8, x - E.dir * (74 + i * 11), y - 26 + i * 8, '#ffffff', 0.5, 2);
      if (E.o.rope) E.front.line(lerp(E.A.x, E.D.x, 0.6), -4, x, y - 24, '#8a6a44', 0.9, 3);
    },
    hit(k, E) { E.front.put(E.p, E.D.x + E.dir * 150 * inn(k), E.D.y - 110 * inn(k), { r: -0.6 * (E.o.turn ?? 1), s: 1.2 - 0.3 * k, a: 1 - seg(k, 0.7, 1) }); } },

  /** 迴力鏢：畫一個大彎飛過去，打中再飛回來 */
  boomerang: { ms: 540, after: 460,
    go(k, E) {
      E.u.x = E.dir * 10 * bump(k * 2);
      trail(E.front, E.p, (q) => E.P(0.1 + 0.9 * q, 40), k, { r: k * TAU * 2.5 }, [0.12, 0.06]);
    },
    hit(k, E) { trail(E.front, E.p, (q) => E.P(1 - 0.9 * q, -30), k, { r: k * TAU * 2.5, a: 1 - seg(k, 0.85, 1) }, [0.12, 0.06]); } },

  /** 扭打成一團 */
  brawl: { ms: 760, after: 260,
    go(k, E) {
      const b = out(seg(k, 0, 0.4)), [x, y] = E.P(0.15 + 0.85 * b);
      E.u.x = E.dx * 0.8 * b; E.u.y = E.dy * 0.8 * b; E.u.a = 1 - seg(k, 0.3, 0.45);
      E.f.x = sin(k * 70) * 5 * b;
      E.front.put(E.p, x + sin(k * 60) * 5, y + cos(k * 47) * 4, { s: 0.7 + 0.55 * b + 0.07 * sin(k * 50), r: sin(k * 34) * 0.2 });
      for (let i = 0; i < 7; i++) { const q = frac(k * 2.4 + i / 7), a = i * 2.4; E.front.dot('star', x + cos(a) * 76 * q, y + sin(a) * 60 * q, 8 * (1 - q) + 2, q); }
    },
    hit(k, E) { E.front.put(E.p, E.D.x, E.D.y, { s: 1.25 + 0.5 * k, a: 1 - k }); E.u.x = E.dx * 0.8 * (1 - k); E.u.y = E.dy * 0.8 * (1 - k); E.u.a = k; } },

  /** 拿到對方頭上，倒下去 */
  pour: { ms: 800, after: 300,
    go(k, E) {
      const a = seg(k, 0, 0.35), b = seg(k, 0.35, 1), x = E.D.x - E.dir * 34, y = lerp(E.A.y - 30, max(24, E.D.y - 66), out(a));
      E.front.put(E.p, lerp(E.A.x, x, out(a)), y, { s: 1, r: (E.o.still ? 0.25 : 1.5) * out(seg(b, 0, 0.3)) });
      if (b > 0.15) stream(E.front, E.kind, [x + E.dir * 24, y + 14], [E.D.x + E.dir * 4, E.D.y + 30], seg(b, 0.15, 1.1), { n: 60, w: 16, size: 9, rate: 3, keep: true });
      if (b > 0.5) E.front.burst(E.burst, E.D.x, E.D.y + 10, frac((b - 0.5) * 3), 0.7);
    },
    hit(k, E) { E.front.put(E.p, E.D.x - E.dir * (34 + 20 * k), max(24, E.D.y - 66) - 20 * k, { r: E.o.still ? 0.25 : 1.5, a: 1 - k }); spray(E.front, E.kind, E.D.x, E.D.y + 20, k, { n: 20, r: 76, fall: 26, size: 8 }); } },

  /** 端著往對方潑過去 */
  splash: { ms: 620, after: 320,
    go(k, E) {
      const a = seg(k, 0, 0.3), b = seg(k, 0.3, 1), x = E.A.x + E.dir * (40 + 16 * out(b)), y = E.A.y - 22;
      E.u.x = E.dir * (-8 * out(a) * (1 - b) + 14 * out(b));
      for (let i = 0; i < 26; i++) {
        const q = seg(b, rnd(i, 1) * 0.3, 0.7 + rnd(i, 1) * 0.3);
        if (q > 0 && q < 1) E.front.dot(E.kind, lerp(x + E.dir * 24, E.D.x + (rnd(i, 2) - 0.5) * 70, q), lerp(y - 8, E.D.y + (rnd(i, 3) - 0.5) * 70, q) - (30 + 50 * rnd(i, 4)) * 4 * q * (1 - q) * 0.7, 5 + 7 * rnd(i, 5), q * 0.5);
      }
      E.front.put(E.p, x, y, { r: -0.35 * out(a) * (1 - b) + (E.o.tip ?? 0.7) * out(b), s: lerp(0.5, 1.05, pop(a)), a: min(1, a * 3) * (1 - 0.4 * seg(b, 0.7, 1)) });
    },
    hit(k, E) { spray(E.front, E.kind, E.D.x, E.D.y, k, { n: 24, r: 76, fall: 34, size: 9 }); rise(E.front, E.kind, E.D.x, E.D.y + 50, k, { n: 8, h: 60, down: true, size: 6 }); } },

  /** 從對方腳下冒出來 */
  spikes: { ms: 560, after: 460,
    go(k, E) {
      const b = seg(k, 0.45, 1);
      for (let i = 0; i < 7; i++) { const t = i / 7, q = seg(k, t * 0.4, t * 0.4 + 0.25); if (q > 0 && q < 1) { const [x, y] = [lerp(E.A.x + E.dir * 40, E.D.x - E.dir * 20, t), lerp(E.feetA, E.feetD, t)]; E.front.put(E.p, x, y, { py: 1, s: 0.34, sy: pop(q), a: 1 - inn(q) }); } }
      if (b) E.front.put(E.p, E.D.x, E.feetD + 4, { py: 1, s: 1.15, sy: pop(b) });
    },
    hit(k, E) { E.f.y = -14 * bump(k * 1.3); E.front.put(E.p, E.D.x, E.feetD + 4, { py: 1, s: 1.15, a: 1 - seg(k, 0.6, 1) }); spray(E.front, E.kind, E.D.x, E.D.y + 20, k, { n: 14, r: 70, size: 7 }); } },

  /** 一步一步踩過去 */
  steps: { ms: 700, after: 320,
    go(k, E) {
      const n = 7;
      E.u.y = -5 * abs(sin(k * Math.PI * 4)); E.u.x = E.dir * 30 * k;
      for (let i = 0; i < n; i++) {
        const q = seg(k, (i / n) * 0.85, (i / n) * 0.85 + 0.12), t = (i + 0.8) / n, x = lerp(E.A.x + E.dir * 30, E.D.x, t), y = lerp(E.feetA - 4, E.feetD - 6, t) + (i % 2 ? 7 : -7);
        if (q <= 0) continue;
        E.front.put(E.p, x, y, { r: 1.25 + E.aim, s: lerp(1.3, 0.8, q), sy: 0.75 });
        rise(E.front, 'fire', x, y, frac(k * 2 + i / n), { n: 5, w: 10, h: 34, seed: i });
      }
    },
    hit(k, E) { rise(E.front, 'fire', E.D.x, E.feetD, k, { n: 26, w: 46, h: 110, size: 8 }); } },

  /** 甩竿：釣線飛出去勾住，往回拉 */
  cast: { ms: 560, after: 420,
    go(k, E) {
      const a = seg(k, 0, 0.3), b = out(seg(k, 0.3, 1)), hand = [E.A.x + E.dir * (24 - 30 * a * (1 - b)), E.A.y - 34 - 14 * a], at = [lerp(hand[0], E.D.x, b), lerp(hand[1], E.D.y - 6, b) - 46 * bump(b)];
      E.u.x = E.dir * (-10 * a * (1 - b) + 10 * b);
      E.front.line(...hand, (hand[0] + at[0]) / 2, (hand[1] + at[1]) / 2 - 14 * bump(b), '#f4f4f4', 0.9, 2); E.front.line((hand[0] + at[0]) / 2, (hand[1] + at[1]) / 2 - 14 * bump(b), ...at, '#f4f4f4', 0.9, 2);
      E.front.put(E.p, ...at, { r: b * TAU, s: 1 });
    },
    hit(k, E) {
      const pull = bump(k * 1.1) * 40; E.f.x = -E.dir * pull; E.u.x = -E.dir * 10 * bump(k);
      const at = [E.D.x - E.dir * pull, E.D.y - 6];
      E.front.line(E.A.x + E.dir * 24, E.A.y - 48, ...at, '#f4f4f4', 1 - seg(k, 0.7, 1), 2); E.front.put(E.p, ...at, { a: 1 - seg(k, 0.7, 1) });
    } },

  /** 吊在線上，像擺錘一樣盪過去 */
  pendulum: { ms: 860, after: 300,
    go(k, E) {
      const top = [E.D.x - E.dir * 20, -20], th = 1.15 * cos(k * Math.PI * 3) * (1 - 0.45 * k), L = E.D.y + 24, x = max(30, min(354, top[0] - E.dir * sin(th) * L)), y = top[1] + cos(th) * L;
      E.u.y = -5 * bump(k * 3);
      E.front.line(...top, x, y - 20, '#f4f4f4', 0.8, 2);
      E.front.put(E.p, x, y, { r: -th * 0.6, s: min(1.1, 0.4 + k * 3) });
      for (let i = 0; i < 3; i++) if (k > 0.3) E.front.arc(E.D.x, E.D.y, 20 + 46 * frac(k * 1.5 + i / 3), 0, TAU, '#c8b8f8', 0.6 * (1 - frac(k * 1.5 + i / 3)), 3);
    },
    hit(k, E) { E.front.put(E.p, E.D.x - E.dir * 20, E.D.y - 60 * k, { a: 1 - k, s: 1.1 }); } },

  /** 魔杖失控：火花亂噴，最後連自己都炸到 */
  misfire: { ms: 820, after: 320,
    go(k, E) {
      const a = seg(k, 0, 0.2), x = E.A.x + E.dir * 44, y = E.A.y - 26, cs = ['heal', 'star', 'magic'];
      E.u.x = sin(k * 80) * 3;
      for (let i = 0; i < 30; i++) {
        const q = seg(k, 0.15 + rnd(i, 1) * 0.35, 0.65 + rnd(i, 1) * 0.35), r = 40 * sin(q * 9 + i);
        if (q > 0 && q < 1) E.front.dot(cs[i % 3], lerp(x + E.dir * 26, E.D.x, q) + cos(i) * r * 0.5, lerp(y - 22, E.D.y, q) + r * (1 - q * 0.6), 4 + 5 * rnd(i, 3), q * 0.6);
      }
      for (const [t, dx, dy] of [[0.4, 60, -50], [0.6, 120, 6], [0.75, 170, -76]]) E.front.burst('smoke', E.A.x + E.dir * dx, E.A.y + dy, seg(k, t, t + 0.24) || -1, 0.6);
      E.front.put(E.p, x, y, { r: sin(k * 50) * 0.35, s: lerp(0.5, 1.15, pop(a)), a: min(1, a * 3) });
    },
    hit(k, E) { E.front.put(E.p, E.A.x + E.dir * 44, E.A.y - 26 - 30 * bump(k), { r: k * 5, a: 1 - k }); for (const [i, c] of ['heal', 'magic', 'star'].entries()) spray(E.front, c, E.D.x, E.D.y, k, { n: 9, r: 84, seed: i * 5, size: 7 }); } },

  /** 紅布一揮，自己從後面衝出去 */
  cape: { ms: 860, after: 320,
    go(k, E) {
      const a = seg(k, 0, 0.5), b = inn(seg(k, 0.55, 1)), x = E.D.x - E.dir * 40, y = E.D.y + 6;
      E.u.x = E.dir * (-20 * out(a)) * (1 - b) + E.dx * 0.82 * b; E.u.y = E.dy * 0.82 * b + 2 * sin(k * 60) * (1 - b);
      for (let i = 0; i < 10; i++) { const q = b - i * 0.05; if (q > 0) E.front.dot('smoke', E.A.x + E.dx * 0.8 * q - E.dir * 30, E.feetA + E.dy * 0.8 * q - 6, 9 - i * 0.6, i / 10); }
      E.front.put(E.p, x, y - 40, { px: 0.5, py: 0, s: 1.1, r: sin(k * 24) * 0.35 * (1 - b) - 1.2 * b, sx: 1 - 0.15 * sin(k * 40), a: min(1, a * 4) * (1 - seg(k, 0.9, 1)) });
    },
    hit(k, E) { E.u.x = E.dx * 0.82 * (1 - inn(k)); E.u.y = E.dy * 0.82 * (1 - inn(k)) - 30 * bump(k); E.f.y = -26 * bump(k); E.front.put(E.p, E.D.x - E.dir * 40 + E.dir * 90 * k, E.D.y - 34 - 60 * out(k), { r: 2 * k, a: 1 - k }); } },

  /** 吸過來：一股東西從對方身上流到自己這邊 */
  drain: { ms: 860, after: 420,
    go(k, E) {
      const a = seg(k, 0, 0.3), b = seg(k, 0.3, 1);
      E.u.x = E.dir * 16 * out(a);
      E.f.sx = 1 - 0.1 * abs(sin(k * 18)) * (b ? 1 : 0); E.f.sy = 1 + 0.06 * abs(sin(k * 18)) * (b ? 1 : 0);
      E.front.put(E.p, E.A.x + E.dir * 46, E.A.y + 22, { s: lerp(0.5, 1, pop(a)), r: -0.1 + 0.08 * sin(k * 30), a: min(1, a * 3) });
      stream(E.front, E.kind, [E.D.x, E.D.y + 14], [E.A.x + E.dir * 52, E.A.y + 2], b, { lift: 30, w: 6, n: 60, rate: 3 });
    },
    hit(k, E) { E.front.put(E.p, E.A.x + E.dir * 46, E.A.y + 22 - 10 * bump(k), { a: 1 - seg(k, 0.6, 1) }); rise(E.front, 'heal', E.A.x, E.feetA, k, { n: 12 }); } },

  // ═════════ 給對方找麻煩的 ═════════
  /** 大喊：道具在頭邊狂抖，一圈一圈的聲波傳過去 */
  shout: { ms: 760, after: 380,
    go(k, E) {
      const a = seg(k, 0, 0.2), x = E.A.x + E.dir * 40, y = E.A.y - 34, base = E.dir > 0 ? E.aim : Math.PI - E.aim;
      E.u.sx = 1 + 0.05 * sin(k * 70); E.u.x = sin(k * 90) * 2;
      for (let i = 0; i < 5; i++) { const q = seg(k, 0.12 + i * 0.12, 0.62 + i * 0.12); if (q > 0 && q < 1) for (const [c, d] of [['#ffffff', 0], [E.o.color ?? '#ffd860', 6]]) E.front.arc(x, y, 24 + 250 * q - d, base - 0.42, base + 0.42, c, 0.85 * (1 - q * 0.6), 4); }
      if (E.o.smoke) stream(E.front, 'smoke', [x + E.dir * 30, y], [E.D.x, E.D.y], seg(k, 0.1, 1), { w: 24, n: 30, size: 13 });
      E.front.put(E.p, x + sin(k * 120) * 3, y + cos(k * 100) * 2, { s: lerp(0.4, 1.1, pop(a)) + 0.06 * sin(k * 60), r: sin(k * 80) * 0.12, a: min(1, a * 3) });
      if (k > 0.55) E.f.x = sin(k * 110) * 5;
      if (E.o.quake) E.shake = 4;
    },
    hit(k, E) { E.front.put(E.p, E.A.x + E.dir * 40, E.A.y - 34, { s: 1.1, a: 1 - k * 2 }); E.f.x = sin(k * 60) * 5 * (1 - k); } },

  /** 飄過去：好幾個慢慢晃到對方身上 */
  float: { ms: 940, after: 480,
    go(k, E) {
      const n = E.o.n ?? 3;
      E.u.y = 3 * sin(k * 20);
      for (let i = 0; i < n; i++) {
        const q = seg(k, (i / n) * 0.35, 0.65 + (i / n) * 0.35);
        if (q <= 0 || (q >= 1 && k < 1)) continue;
        const [x, y] = E.P(0.12 + 0.88 * q, 22);
        E.front.put(E.p, x, y + sin(q * 10 + i * 2) * 13, { r: sin(q * 8 + i) * 0.22 * (E.o.sway ?? 1), s: (n > 1 ? 0.75 + 0.2 * (i % 2) : 0.7 + 0.5 * q), a: min(1, q * 5) * (1 - seg(q, 0.9, 1) * 0.5) });
      }
    },
    hit(k, E) { E.front.arc(E.D.x, E.D.y, 20 + 50 * out(k), 0, TAU, '#ffffff', 1 - k, 3); E.front.put(E.p, E.D.x, E.D.y, { s: 1 + 0.7 * k, a: (1 - k) * 0.7 }); } },

  /** 在對方旁邊冒出來搗亂 */
  popup: { ms: 860, after: 420,
    go(k, E) {
      const a = seg(k, 0.1, 0.45), x = E.D.x - E.dir * 52, y = E.feetD - 26;
      E.front.burst('smoke', x, y, seg(k, 0, 0.35) || -1, 0.8);
      E.front.put(E.p, x, y + 40 * (1 - pop(a)) - 5 * abs(sin(seg(k, 0.5, 1) * Math.PI * 3)), { s: 1.1, r: 0.16 * sin(k * 22), a: a > 0 ? 1 : 0 });
      if (k > 0.5) E.f.x = sin(k * 60) * 4;
    },
    hit(k, E) { E.front.put(E.p, E.D.x - E.dir * 52, E.feetD - 26 + 60 * inn(k), { s: 1.1, a: 1 - seg(k, 0.6, 1) }); } },

  /** 數羊：一隻接一隻跳過柵欄 */
  hop: { ms: 1300, after: 480,
    go(k, E) {
      const fx = E.D.x - E.dir * 66, fy = E.feetD - 14;
      for (let i = 0; i < 4; i++) { const q = seg(k, i * 0.2, i * 0.2 + 0.4); if (q > 0 && q < 1) E.front.put(E.p, fx + E.dir * lerp(-104, 104, q), fy - 6 - 58 * bump(q) + (1 - q) * 14, { r: -0.35 + 0.7 * q, s: 1 }); }
      E.front.put('fence', fx, fy + 4, { s: 0.9, a: min(1, k * 8) });
      E.f.sy = 1 + 0.03 * sin(k * 14);
    },
    hit(k, E) { E.front.put('fence', E.D.x - E.dir * 66, E.feetD - 10, { s: 0.9, a: 1 - k }); } },

  /** 月亮升起來，天色暗下來，月光照在對方身上 */
  moon: { ms: 1200, after: 520,
    go(k, E) {
      const a = out(seg(k, 0, 0.45)), b = seg(k, 0.4, 1), x = lerp(E.A.x, E.D.x, 0.5), y = lerp(150, 34, a);
      E.back.tint('#182050', 0.55 * a); E.front.put(E.p, x, y, { s: 1, noflip: true });
      for (let i = 0; i < 4; i++) E.front.line(x + E.dir * (10 + i * 6), y + 8, E.D.x + E.dir * (i * 22 - 34), E.feetD, '#fff8c8', 0.22 * min(1, b * 3), 12);
      rise(E.front, 'star', E.D.x, E.D.y - 50, b, { n: 12, w: 50, h: 100, down: false, size: 4 });
    },
    hit(k, E) { const x = lerp(E.A.x, E.D.x, 0.5); E.back.tint('#182050', 0.55 * (1 - k)); E.front.put(E.p, x, 34, { a: 1 - k, noflip: true }); } },

  /** 閃光燈：舉起來，喀嚓 */
  flash: { ms: 700, after: 480,
    go(k, E) {
      const a = seg(k, 0, 0.35), x = E.A.x + E.dir * 46, y = max(46, E.A.y - 40);
      E.front.put(E.p, x, y, { s: lerp(0.4, 1.15, pop(a)), r: 0.12 * sin(k * 16), a: min(1, a * 3) });
      if (k > 0.45) for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU, r = 60 * seg(k, 0.45, 1); E.front.line(x + cos(t) * 20, y - 14 + sin(t) * 20, x + cos(t) * (20 + r), y - 14 + sin(t) * (20 + r), '#ffffff', 0.8, 3); }
      E.front.tint('#ffffff', seg(k, 0.85, 1));
    },
    hit(k, E) { E.front.put(E.p, E.A.x + E.dir * 46, max(46, E.A.y - 40), { s: 1.15, a: 1 - seg(k, 0.5, 1) }); E.front.tint('#ffffff', (1 - k) ** 2); } },

  /** 躲起來：砰一陣煙，原地只剩道具 */
  vanish: { ms: 860, after: 420,
    go(k, E) {
      const n = E.o.n ?? 1;
      E.u.a = k > 0.22 ? 0 : 1;
      for (let i = 0; i < n; i++) { const q = seg(k, 0.22 + i * 0.08, 0.55 + i * 0.08), ox = n > 1 ? (i - (n - 1) / 2) * 44 : 0; if (q > 0) E.front.put(E.p, E.A.x + ox, lerp(E.A.y - 30, E.o.air ? E.A.y - 6 - 8 * sin(k * 9 + i) : E.feetA - 18, q) - 22 * bump(q), { s: pop(q), r: n > 1 ? (i - (n - 1) / 2) * 0.35 : 0.5 * (1 - q) }); }
      for (const [i, d] of [0, -34, 34].entries()) E.front.burst('smoke', E.A.x + d, E.A.y + (i ? 14 : -10), seg(k, 0.05 + i * 0.05, 0.55 + i * 0.05) || -1, 1.25);
      if (k > 0.6) E.f.x = 6 * sin(k * 30);
    },
    hit(k, E) { const n = E.o.n ?? 1; E.u.a = k > 0.3 ? 1 : 0; for (let i = 0; i < n; i++) E.front.put(E.p, E.A.x + (n > 1 ? (i - (n - 1) / 2) * 44 : 0), E.o.air ? E.A.y - 6 : E.feetA - 18, { r: n > 1 ? (i - (n - 1) / 2) * 0.35 : 0, a: 1 - seg(k, 0.1, 0.4) }); E.front.burst('smoke', E.A.x, E.A.y, k, 1.4); } },

  /** 吹牛皮：越吹越大，最後漏氣亂飛 */
  inflate: { ms: 1000, after: 480,
    go(k, E) {
      const a = seg(k, 0, 0.55), b = seg(k, 0.6, 1), x = E.A.x + E.dir * 54, y = E.A.y - 34;
      E.u.sy = 1 + 0.04 * sin(k * 40);
      if (!b) { E.front.put(E.p, x, y - 20 * a, { s: 0.3 + 1.1 * a + 0.05 * sin(k * 50) }); return; }
      const px = lerp(x, E.D.x, b) + 34 * sin(b * 13), py = lerp(y - 20, E.D.y, b) + 40 * cos(b * 11) - 40;
      E.front.put(E.p, px, py, { s: lerp(1.4, 0.6, b), r: b * 14 });
      for (let i = 0; i < 8; i++) E.front.dot('smoke', px - E.dir * i * 7, py + (rnd(i, floor(k * 20)) - 0.5) * 18, 9 - i, i / 8);
    },
    hit(k, E) { E.front.burst('smoke', E.D.x, E.D.y, k * 1.5, 0.9); } },

  // ═════════ 對自己用的 ═════════
  /** 補血：道具端出來，綠色十字往上飄 */
  heal: { ms: 860, after: 320, self: true,
    go(k, E) {
      const a = seg(k, 0, 0.25), y = E.A.y - 6 - 8 * bump(seg(k, 0.25, 1));
      E.back.arc(E.A.x, E.A.y + 10, 58 + 5 * sin(k * 20), 0, TAU, '#b8ffb0', 0.5 * a, 5);
      if (k > 0.55) E.u.w = 0.5 * bump(seg(k, 0.55, 1));
      E.front.put(E.p, E.A.x, y, { s: lerp(0.3, E.o.big ?? 1.1, pop(a)) * (E.o.beat ? 1 + 0.22 * bump(frac(k * 3) * 2) : 1), r: E.o.beat ? 0 : 0.08 * sin(k * 18), a: min(1, a * 3) * (1 - seg(k, 0.82, 1)) });
      rise(E.front, 'heal', E.A.x, E.feetA, k, { n: 16, w: 50, h: 118, size: 8 });
      if (E.o.zz) zzz(E.front, E.A.x + E.dir * 30, E.A.y - 40, k);
      if (E.o.float) for (let i = 0; i < 3; i++) { const q = seg(k, 0.2 + i * 0.12, 0.7 + i * 0.12); if (q > 0 && q < 1) E.front.put(E.o.float, E.A.x + (i - 1) * 40, E.A.y + 20 - 76 * q, { s: 0.8, r: 0.3 * sin(q * 9 + i), a: bump(q) }); }
      if (E.o.extra) rise(E.front, E.o.extra, E.A.x, E.A.y - 20, k, { n: 8, w: 40, h: 60, seed: 9 });
    },
    hit(k, E) { rise(E.front, 'heal', E.A.x, E.feetA, 0.6 + 0.4 * k, { n: 16, w: 50, h: 118, size: 8 }); E.u.w = 0.4 * (1 - k); } },

  /** 強化：道具浮在頭上發光，氣勢從腳底衝上來 */
  aura: { ms: 860, after: 420, self: true,
    go(k, E) {
      const a = seg(k, 0, 0.3), y = max(30, E.A.y - 68);
      for (let i = 0; i < 3; i++) { const q = frac(k * 2 + i / 3); E.back.arc(E.A.x, E.A.y + 6, 20 + 60 * q, 0, TAU, E.o.color ?? '#ffb040', 0.7 * (1 - q), 4); }
      for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU + k * 1.5; E.back.line(E.A.x + cos(t) * 30, y + sin(t) * 30, E.A.x + cos(t) * (46 + 8 * sin(k * 30 + i)), y + sin(t) * (46 + 8 * sin(k * 30 + i)), E.o.color ?? '#ffd860', 0.75 * a, 4); }
      rise(E.front, E.kind, E.A.x, E.feetA, k, { n: 24, w: 50, h: 130, size: 7 });
      E.front.put(E.p, E.A.x, y - 6 * bump(k), { s: lerp(0.3, 1.15, pop(a)) + 0.04 * sin(k * 36), r: 0.06 * sin(k * 24), a: min(1, a * 3) });
      E.u.x = sin(k * 90) * 1.5; E.u.sy = 1 + 0.05 * bump(k * 2);
      if (E.o.wind) gust(E.front, E, seg(k, 0.3, 1), { n: 16 });
      if (E.o.quake) E.shake = 3;
    },
    hit(k, E) { E.front.put(E.p, E.A.x, max(30, E.A.y - 68) + 40 * inn(k), { s: 1.15 * (1 - 0.6 * k), a: 1 - k }); E.u.w = 0.7 * (1 - k); } },

  /** 穿上身：從頭上套下來，閃一下 */
  wear: { ms: 740, after: 420, self: true,
    go(k, E) {
      const a = out(seg(k, 0, 0.45)), b = seg(k, 0.45, 1), s = E.o.big ?? 1.25;
      E.u.sy = 1 - 0.1 * bump(b * 2);
      E.front.put(E.p, E.A.x, lerp(E.A.y - 110, E.A.y + 6, a), { s: s * (1 + 0.14 * bump(b * 2)), r: (E.o.spin ?? 0) * TAU * (1 - a), a: 0.95 * min(1, k * 5) });
      if (b) { shine(E, b, 52); spray(E.front, E.kind, E.A.x, E.A.y + 6, b, { n: 14, r: 74, size: 6 }); }
    },
    hit(k, E) { E.front.put(E.p, E.A.x, E.A.y + 6, { s: (E.o.big ?? 1.25) * (1 - 0.1 * k), a: 0.95 * (1 - k) }); E.u.w = 0.55 * bump(k); } },

  /** 築牆：從地上長出來擋在身前 */
  wall: { ms: 760, after: 420, self: true,
    go(k, E) {
      const b = seg(k, 0.12, 0.7), x = E.A.x + E.dir * 30, y = E.feetA - 2;
      E.front.put(E.p, x, y, { py: 1, s: E.o.big ?? 1.2, rise: pop(b) });
      for (let i = 0; i < 12; i++) { const q = frac(k * 2.4 + rnd(i, 1)); if (k < 0.8) E.front.dot(E.kind, x + (rnd(i, 2) - 0.5) * 110, y - 20 * q, 7 * (1 - q) + 3, q); }
      if (k > 0.7) shine(E, seg(k, 0.7, 1), 50, 30);
      if (k < 0.7) E.shake = 2;
    },
    hit(k, E) { E.front.put(E.p, E.A.x + E.dir * 30, E.feetA - 2, { py: 1, s: E.o.big ?? 1.2, a: 1 - seg(k, 0.4, 1) }); } },

  /** 繞著自己轉成一圈保護 */
  orbit: { ms: 860, after: 420, self: true,
    go(k, E) {
      const n = E.o.n ?? 3;
      for (let i = 0; i < n; i++) {
        const t = k * 8 + (i / n) * TAU, z = sin(t), pen = z > 0 ? E.front : E.back;
        for (let j = 0; j < 4; j++) { const u = t - j * 0.2; pen.dot(E.kind, E.A.x + cos(u) * 62, E.A.y + 6 + sin(u) * 20 - 16 * bump(k) + (i - 1) * 16, 9 - j * 1.6, j / 4); }
        pen.put(E.p, E.A.x + cos(t) * 58, E.A.y + 4 + z * 20 + (i - (n - 1) / 2) * 12, { s: (E.o.small ?? 0.55) * (1 + 0.25 * z), a: min(1, k * 4), noflip: true, sx: cos(t + 1.57) > 0 ? 1 : -1 });
      }
    },
    hit(k, E) { E.front.arc(E.A.x, E.A.y + 4, 40 + 30 * out(k), 0, TAU, '#d8f4ff', 1 - k, 5); E.u.w = 0.5 * (1 - k); } },

  /** 噴出一個透明泡泡把自己包住 */
  bubble: { ms: 860, after: 420, self: true,
    go(k, E) {
      const a = seg(k, 0, 0.25), b = out(seg(k, 0.25, 1)), t = k * 7;
      E.front.put(E.p, E.A.x + E.dir * cos(t) * 56, E.A.y - 10 + sin(t) * 26, { s: lerp(0.4, 1, pop(a)), sx: cos(t) > 0 ? -1 : 1, a: 1 - seg(k, 0.85, 1) });
      stream(E.front, E.o.mist ?? 'smoke', [E.A.x + E.dir * cos(t) * 40, E.A.y - 14 + sin(t) * 26], [E.A.x - E.dir * cos(t) * 24, E.A.y], frac(k * 2) * 0.7 + 0.1, { n: 18, w: 14, size: 7 });
      E.front.arc(E.A.x, E.A.y + 2, 60 * b, 0, TAU, '#e8fbff', 0.8 * b, 4); E.front.arc(E.A.x, E.A.y + 2, 52 * b, 3.5, 4.4, '#ffffff', b, 5);
    },
    hit(k, E) { E.front.arc(E.A.x, E.A.y + 2, 60 + 4 * sin(k * 20), 0, TAU, '#e8fbff', 0.8 * (1 - k), 4); shine(E, k, 52); } },
};

/** 旋轉的龍捲風本體 */
function twister(E, k, b) {
  for (let i = 0; i < 11; i++) {
    const h = i / 10, w = lerp(12, 58, h) * b, y = E.feetD - 4 - h * 112 * b, a = k * 16 + i * 0.9, x = E.D.x + sin(k * 9 + i * 0.5) * 7;
    for (const [pen, a0, c] of [[E.back, Math.PI, '#8fc8b0'], [E.front, 0, i % 2 ? '#f0fff8' : '#b8ecd4']]) pen.list.push({ t: 'oval', x, y, rx: w, ry: w * 0.24, a0: a0 + sin(a) * 0.5, a1: a0 + Math.PI * 0.95 + sin(a) * 0.5, color: c, a: 0.85 * min(1, b * 2), w: 5 });
    if (i % 2) E.front.dot('wind', x + cos(a) * w, y + sin(a) * w * 0.24, 6, 0.3);
  }
}
/** 斜斜掃過去的一道反光 */
function shine(E, k, w, dx = 0) {
  const x = E.A.x + E.dir * dx + lerp(-w, w, k);
  E.front.line(x - 12, E.A.y + 46, x + 12, E.A.y - 46, '#ffffff', 0.8 * bump(k), 7); E.front.line(x + 2, E.A.y + 46, x + 24, E.A.y - 46, '#ffffff', 0.6 * bump(k), 3);
}
/** 睡著的 Z Z Z */
function zzz(g, x, y, k) {
  for (let i = 0; i < 3; i++) { const q = seg(k, i * 0.2, i * 0.2 + 0.6); if (q > 0 && q < 1) g.list.push({ t: 'z', x: x + i * 8 + 6 * sin(q * 6), y: y - 36 * q - i * 6, s: 1.5 + i * 0.6 + q, a: 1 - inn(q) }); }
}
/** 能力升降、睡著、燒傷的記號：一看就知道這招有什麼用 */
const STAT_COL = { atk: '#ff7038', def: '#58a8ff', acc: '#c090ff' };
function drawMark(E, k) {
  const e = E.effect;
  const at = e.target === 'self' ? E.A : E.D, feet = e.target === 'self' ? E.feetA : E.feetD;
  if (e.status === 'sleep') zzz(E.front, at.x + 14, at.y - 26, k);
  else if (e.status === 'burn') rise(E.front, 'fire', at.x, feet, k, { n: 18, w: 40, h: 90, size: 8 });
  else if (e.stat) for (let i = 0; i < 6; i++) {
    const q = seg(k, rnd(i, 7) * 0.35, 0.6 + rnd(i, 7) * 0.4), up = e.stages > 0;
    if (q > 0 && q < 1) E.front.list.push({ t: 'arrow', x: at.x + (i - 2.5) * 19, y: feet - 24 - (up ? q : 1 - q) * 74, up, color: STAT_COL[e.stat], a: bump(q) });
  }
}

export const MOTIONS = M;

/**
 * 準備一次出招。A＝出招的人、D＝對方（都是身體中心）；miss 時目標會偏掉；i＝多段攻擊的第幾段
 * u／f 是出招的人／對方這一格的位移、變形，每一格重設：x y 位移、sx sy 變形、a 透明度、w 變白
 */
export function makeStage({ A, D, dir, recipe, tilt = 0, element = null, effect = null, status = false, miss = false, i = 0 }) {
  const [motion, prop, o = {}] = recipe, aside = miss && ['drop', 'rain', 'swing', 'slash', 'bite', 'wrap', 'spin', 'pour', 'spikes', 'steps', 'pendulum', 'tornado', 'popup', 'cape', 'brawl', 'pounce'].includes(motion);
  const target = !miss ? D : aside ? { x: D.x - dir * 74, y: D.y + 22 } : { x: D.x + dir * 140, y: D.y - dir * 34 };
  const base = { FIRE: 'fire', WATER: 'water', EARTH: 'rock', WIND: 'wind' }[element] ?? 'star';
  const E = {
    A, D: target, dir, p: prop, o, i, effect, miss, tilt,
    kind: o.kind ?? o.burst ?? base, burst: o.burst ?? base,
    dx: target.x - A.x, dy: target.y - A.y, feetA: A.y + 50, feetD: target.y + 50,
    aim: Math.atan2(target.y - A.y, abs(target.x - A.x)),
    P: (k, lift = 0) => [lerp(A.x + dir * 20, target.x, k), lerp(A.y - 8, target.y, k) - lift * 4 * k * (1 - k)],
  };
  if (o.still) E.tilt = E.aim; // 這個道具要直直擺著，不跟著瞄準方向轉
  const m = M[motion];
  E.ms = typeof m.ms === 'function' ? m.ms(o) : m.ms;
  E.after = m.after;
  E.frame = (part, k) => {
    Object.assign(E, { front: new Pen(), back: new Pen(), u: { x: 0, y: 0, sx: 1, sy: 1, a: 1, w: 0 }, f: { x: 0, y: 0, sx: 1, sy: 1, a: 1, w: 0 }, shake: 0 });
    m[part](k, E);
    if (part === 'hit' && status && effect) drawMark(E, k);
    if (miss) { E.f = { x: dir * 22 * bump(seg(k, 0.55, 1.2)), y: -10 * bump(seg(k, 0.55, 1.2)), sx: 1, sy: 1, a: 1, w: 0 }; E.fade = 1 - seg(k, 0.8, 1); }
    return E;
  };
  return E;
}
