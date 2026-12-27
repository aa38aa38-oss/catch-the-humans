// 執行：node src/fx.test.mjs。每一招都要有動畫、道具圖都要在，每一格算出來的位置都要是正常的數字
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MOVES } from './data/moves.js';
import { FX, TILT } from './data/fx.js';
import { PROPS } from './data/fx-atlas.js';
import { MOTIONS, makeStage } from './fx-motions.js';

const used = new Set(['brickwall', 'fence']);
let frames = 0;
for (const [id, m] of Object.entries(MOVES)) {
  const r = FX[id];
  assert.ok(r, `${m.name} 沒有動畫`);
  assert.ok(MOTIONS[r[0]], `${m.name} 的動作 ${r[0]} 不存在`);
  for (const p of [r[1], r[2]?.tear, r[2]?.float, r[2]?.bits]) if (p) { assert.ok(PROPS[p], `${m.name} 的道具 ${p} 沒有圖`); used.add(p); }
  assert.ok(m.kind === 'attack' || MOTIONS[r[0]].hit, `${m.name} 沒有收尾`);
  for (const dir of [1, -1]) for (const miss of [false, true]) for (const i of [0, 1, 4]) {
    const ends = [{ x: 72, y: 136 }, { x: 316, y: 58 }], [A, D] = dir > 0 ? ends : [ends[1], ends[0]];
    const E = makeStage({ A, D, dir, recipe: r, tilt: TILT[r[1]] ?? 0, element: m.element, effect: m.effect, status: m.kind === 'status', miss, i });
    assert.ok(E.ms >= 300 && E.ms <= 1400 && E.after <= 600, `${m.name} 的動畫太長或太短`);
    for (const part of ['go', 'hit']) for (let k = 0; k <= 1.0001; k += 0.05) {
      const f = E.frame(part, Math.min(1, k));
      for (const c of [...f.front.list, ...f.back.list]) for (const [key, v] of Object.entries(c)) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${m.name} ${part} ${k.toFixed(2)}：${c.t}.${key} 不是數字`);
      for (const b of [f.u, f.f]) assert.ok(Object.values(b).every(Number.isFinite), `${m.name} ${part}：身體位置不是數字`);
      assert.ok(f.front.list.length + f.back.list.length < 260, `${m.name} 一格畫太多東西`);
      frames++;
    }
  }
}
for (const id of Object.keys(FX)) assert.ok(MOVES[id], `動畫 ${id} 沒有這一招`);
const SOON = ['resume', 'diploma', 'firelaptop', 'coffee', 'boba', 'sealcup', 'cash', 'goldbrick', 'vane', 'unlike']; // 第四批（社會新鮮人）才會用到
const idle = Object.keys(PROPS).filter((p) => !used.has(p) && !SOON.includes(p));
assert.deepEqual(idle, [], '這些道具圖沒有招式在用');
for (const n of ['props1', 'props2', 'props3', 'props4', 'bursts']) assert.ok(readFileSync(new URL(`../art/fx/${n}.png`, import.meta.url)).length > 5000, `${n}.png 不見了`);
// ───── 手機很慢（一格 100 毫秒）的時候，動畫也要走得完；以前會停在原地，整場戰鬥卡死 ─────
let clock = 0, ticks = 0;
const dummy = () => new Proxy(() => {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? () => [].values() : dummy()), set: () => true, apply: () => dummy() });
globalThis.window = { addEventListener() {} };
globalThis.document = { getElementById: dummy, querySelector: dummy, querySelectorAll: () => [], addEventListener() {} };
Object.defineProperty(globalThis, 'performance', { value: { now: () => clock }, configurable: true });
for (const gap of [100, 16]) {
  globalThis.requestAnimationFrame = (step) => setImmediate(() => {
    if (++ticks > 9000) { console.error(`一格 ${gap} 毫秒的手機，招式動畫走不完`); process.exit(1); }
    clock += gap;
    step(clock);
  });
  const { cast, impact } = await import('./battle-fx.js');
  for (const move of ['SHURIKEN', 'TACKLE', 'HEAL', ...Object.keys(MOVES).slice(0, 12)].filter((id) => MOVES[id])) {
    const stand = { A: { x: 72, y: 136 }, D: { x: 316, y: 58 }, dir: 1, user: {}, foe: {} };
    await cast({ move }, stand);
    if (MOVES[move].kind === 'attack') for (let n = 0; n < 2; n++) await impact({ n, mult: 2 });
    assert.ok(!stand.user.fx && !stand.foe.fx, `${MOVES[move].name} 播完沒有收乾淨`);
  }
}
console.log(`招式動畫：${Object.keys(MOVES).length} 招、${Object.keys(PROPS).length} 個道具，檢查 ${frames} 格 ✓`);
