// 彈力寶貝球的收服拉鋸（純邏輯）。
// 圈圈一拍一拍往寶貝球縮，碰到球的瞬間按一下 A，球就收緊一大截；按得越準收得越緊。
// 一拍只算第一下，亂按沒有用，所以抓一隻只要按 3～5 下。人類同時會自動「掙扎」，哪一條先滿就決定結果。

export const BEAT = 0.9; // 一拍幾秒
export const HIT_AT = 0.62; // 一拍裡的第幾秒，圈圈剛好縮到球上
export const WINDOW = { perfect: 0.08, good: 0.18 }; // 差幾秒以內算「完美」「不錯」
export const GRIP = { perfect: 0.36, good: 0.26, early: 0.17, late: 0.17 }; // 收緊多少（1 = 抓到）
export const SLIP_PER_SEC = 0.02; // 球會慢慢鬆開
export const BASE_STRUGGLE = 0.6; // 滿血、標準力道時，每秒掙扎多少（約 1.7 秒撐破）

/**
 * @param hpRatio 人類剩餘體力比例 0~1
 * @param asleep  人類是否睡著（掙扎力道打七折）
 * @param strength 人類種類的力道（見 humans.js）
 * @param gradeStruggle 肉質等級的力道加成（見 GRADES）
 * @param ball 寶貝球種類的力道倍率（見 data/items.js，黏膠球 0.7）
 */
export function createCapture({ hpRatio, asleep = false, strength = 1, gradeStruggle = 1, ball = 1 }) {
  return {
    tight: 0,
    struggle: 0,
    wave: 0.5, // 掙扎的力道起伏 0~1
    power: BASE_STRUGGLE * strength * gradeStruggle * (0.2 + 0.8 * hpRatio) * (asleep ? 0.7 : 1) * ball,
    t: 0, // 開始幾秒了
    pressed: -1, // 最後一次按是在第幾拍
    judge: null, // 最後一次按得準不準 { kind, t }
    result: null, // 'caught' | 'escaped'
  };
}

/** 圈圈現在的位置：gap 1（一拍開始，離球最遠）→ 0（剛好碰到球）→ 負的（錯過了）；used：這一拍按過了 */
export function ring(c) {
  const beat = Math.floor(c.t / BEAT);
  const off = c.t - beat * BEAT - HIT_AT;
  return { gap: -off / HIT_AT, near: Math.abs(off) <= WINDOW.good, used: c.pressed === beat };
}

/** 按一下 A。回傳 'perfect' | 'good' | 'early' | 'late'；這一拍已經按過就回傳 null */
export function press(c) {
  if (c.result) return null;
  const beat = Math.floor(c.t / BEAT);
  if (c.pressed === beat) return null;
  c.pressed = beat;
  const off = c.t - beat * BEAT - HIT_AT;
  const kind = Math.abs(off) <= WINDOW.perfect ? 'perfect' : Math.abs(off) <= WINDOW.good ? 'good' : off < 0 ? 'early' : 'late';
  c.tight = Math.min(1, c.tight + GRIP[kind]);
  c.judge = { kind, t: c.t };
  if (c.tight >= 1) c.result = 'caught';
  return kind;
}

export function update(c, dt, rng = Math.random) {
  if (c.result) return;
  c.t += dt;
  c.wave = Math.max(0, Math.min(1, c.wave + (rng() - 0.5) * dt * 6));
  c.struggle = Math.min(1, c.struggle + c.power * (0.6 + 0.8 * c.wave) * dt);
  c.tight = Math.max(0, c.tight - SLIP_PER_SEC * dt);
  if (c.struggle >= 1) c.result = 'escaped';
}

// ───────── 快速收服 ─────────
// 同一種人類抓滿 QUICK_AFTER 隻之後，可以不用按，直接用機率決定。
// 機率是照一般玩家（按的時間差 0.1 秒左右）的實測結果換算的：力道越小越好抓。
export const QUICK_AFTER = 4;

/** 快速收服的成功率（0～1），參數跟 createCapture 一樣 */
export function quickChance(opts) {
  const effort = createCapture(opts).power / BASE_STRUGGLE; // 1 = 滿血、標準力道
  return Math.max(0, Math.min(1, (0.7 - effort) / 0.32));
}
