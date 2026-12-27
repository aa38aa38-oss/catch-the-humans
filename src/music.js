// 配樂。平常播的是 audio/版本/場景.mp3（4 種版本可以在「設定 → 配樂版本」切換，清單在 src/data/tracks.js）。
// 音檔讀不到的時候（沒網路等），改放下面用 Web Audio 即時合成的備用曲子。
//
// 備用曲子的寫法：
// 一首曲子：bpm、chords（一小節一個和弦）、lead（主旋律，字串）、bass / arp / drum 的型態。
// 旋律寫法：「音名:長度」，長度單位是 16 分音符，例如 E5:2；休止符是 -:2。每小節 16，總長要等於 和弦數 × 16。
// 只要寫主旋律和和弦，低音、琶音、鼓會照型態自動配。

import { TRACKS } from './data/tracks.js';

const SONGS = {
  // 標題：大調、昂揚的出發感
  title: { bpm: 132, bass: 'march', arp: 'up', drum: 'march', chords: 'C G Am F C F G G', lead: `
    G4:2 C5:2 E5:2 G5:4 E5:2 G5:4   F5:3 E5:1 D5:4 B4:4 D5:4   C5:2 E5:2 A5:4 G5:2 E5:2 C5:4   A4:2 C5:2 F5:6 E5:2 D5:4
    G4:2 C5:2 E5:2 G5:4 A5:2 G5:4   A5:3 G5:1 F5:4 C5:4 F5:4   D5:2 G5:2 B5:4 A5:2 G5:2 F5:4   D5:4 E5:4 F5:4 D5:4` },
  // 台北車站：輕快的小鎮
  town: { bpm: 112, bass: 'walk', arp: 'off', drum: 'light', chords: 'F C Dm Bb F C Bb C', lead: `
    A4:4 C5:2 A4:2 F5:4 C5:4   G4:4 C5:2 E5:2 G5:6 E5:2   F5:2 E5:2 D5:4 A4:4 D5:4   D5:2 C5:2 A#4:4 F4:4 A#4:4
    A4:2 A#4:2 C5:4 F5:4 A5:4   G5:3 F5:1 E5:4 C5:4 G4:4   A#4:2 D5:2 F5:4 E5:2 D5:2 C5:4   C5:6 -:2 E5:4 G5:4` },
  // 養殖場：陰森的華爾滋感
  ranch: { bpm: 84, bass: 'slow', arp: 'slow', drum: null, chords: 'Am Am Dm E Am F E E', lead: `
    A4:6 C5:2 E5:8   D5:4 C5:4 B4:8   D5:6 F5:2 A5:8   G#5:4 F5:4 E5:8
    A5:6 G5:2 E5:4 C5:4   F5:6 E5:2 C5:8   B4:4 C5:4 D5:4 F5:4   E5:12 -:4` },
  // 自強號道館：火車行進的節奏
  train: { bpm: 140, bass: 'eighth', arp: 'off', drum: 'train', chords: 'Em Em C D Em G C B', lead: `
    E5:2 -:2 E5:2 G5:2 B5:4 G5:4   A5:2 G5:2 E5:4 B4:8   C5:2 E5:2 G5:4 E5:2 C5:2 G4:4   D5:2 F#5:2 A5:4 F#5:2 D5:2 A4:4
    E5:4 G5:2 B5:2 E6:6 D6:2   B5:4 G5:4 D5:4 G5:4   E5:2 G5:2 C6:4 B5:2 G5:2 E5:4   F#5:4 D#5:4 B4:8` },
  // 士林夜市：熱鬧、五聲音階
  night: { bpm: 126, bass: 'walk', arp: 'up', drum: 'festival', chords: 'G Em C D G Em Am D', lead: `
    D5:2 E5:2 G5:4 E5:2 D5:2 B4:4   E5:3 G5:1 E5:4 B4:4 G4:4   C5:2 D5:2 E5:4 G5:4 E5:4   D5:2 E5:2 D5:2 B4:2 A4:8
    D5:2 E5:2 G5:4 A5:2 B5:2 A5:4   G5:3 E5:1 G5:4 B5:4 G5:4   A5:2 G5:2 E5:4 C5:4 E5:4   D5:4 A5:4 G5:8` },
  // 高雄港：搖擺的海風
  harbor: { bpm: 96, bass: 'slow', arp: 'up', drum: 'light', chords: 'D A Bm G D A G A', lead: `
    F#5:6 E5:2 D5:4 A4:4   C#5:6 E5:2 A5:8   B5:6 A5:2 F#5:4 D5:4   G5:4 F#5:4 E5:4 D5:4
    A5:6 F#5:2 D5:4 F#5:4   E5:6 C#5:2 A4:8   B4:4 D5:4 G5:4 B5:4   A5:10 -:2 E5:4` },
  // 太魯閣：遼闊、厚重
  gorge: { bpm: 100, bass: 'march', arp: 'slow', drum: 'march', chords: 'Dm Bb C Dm F C Bb A', lead: `
    D5:6 A4:2 D5:4 F5:4   F5:4 D5:4 A#4:8   E5:6 C5:2 E5:4 G5:4   F5:4 E5:4 D5:8
    A5:6 F5:2 C5:4 F5:4   G5:4 E5:4 C5:8   D5:4 F5:4 A#5:4 A5:4   G5:4 E5:4 C#5:8` },
  // 101 樓頂：高空、清亮
  tower: { bpm: 120, bass: 'eighth', arp: 'up', drum: 'light', chords: 'Bb C Am Dm Bb C D D', lead: `
    F5:4 A#5:4 D6:6 C6:2   C6:4 G5:4 E5:4 G5:4   E5:4 A5:4 C6:6 B5:2   A5:8 F5:4 D5:4
    D5:2 F5:2 A#5:4 A5:2 F5:2 D5:4   E5:2 G5:2 C6:4 A#5:2 G5:2 E5:4   F#5:4 A5:4 D6:8   C6:4 A5:4 F#5:8` },
  // 野生戰鬥：快、緊張、半音下行的前奏
  battle: { bpm: 168, bass: 'drive', arp: 'fast', drum: 'battle', chords: 'Am Am F G Am C F E', lead: `
    A5:1 G#5:1 G5:1 F#5:1 F5:1 E5:1 D#5:1 D5:1 E5:2 A5:2 E6:4   A5:2 C6:2 B5:2 A5:2 E5:4 A5:4   F5:2 A5:2 C6:4 A5:2 F5:2 C5:4   G5:2 B5:2 D6:4 B5:2 G5:2 D5:4
    E5:3 A5:3 C6:2 B5:3 A5:3 B5:2   C6:3 G5:3 E5:2 G5:4 C6:4   A5:2 F5:2 A5:2 C6:2 F6:4 E6:4   E6:2 D6:2 B5:2 G#5:2 E5:4 G#5:4` },
  // 訓練家戰鬥：更有節奏感
  trainer: { bpm: 160, bass: 'drive', arp: 'off', drum: 'battle', chords: 'Em C D B Em C Am B', lead: `
    B4:2 E5:2 -:2 E5:2 G5:4 F#5:2 E5:2   C5:2 E5:2 -:2 G5:2 C6:4 B5:4   D5:2 F#5:2 -:2 A5:2 D6:4 C6:2 A5:2   B5:6 A5:2 F#5:4 D#5:4
    E6:4 B5:2 G5:2 E5:4 G5:4   E5:2 G5:2 C6:4 E6:4 D6:4   C6:2 B5:2 A5:4 E5:4 A5:4   B5:2 A5:2 F#5:2 D#5:2 B4:4 -:4` },
  // 天王戰：小調、壓迫感
  boss: { bpm: 176, bass: 'drive', arp: 'fast', drum: 'boss', chords: 'Cm Cm Ab G Cm Eb Fm G', lead: `
    C5:3 C5:1 D#5:2 G5:2 C6:6 B5:2   C6:2 G5:2 D#5:2 C5:2 F#5:4 G5:4   G#5:4 D#5:4 C6:4 A#5:2 G#5:2   G5:6 D5:2 B4:4 D5:4
    C6:3 C6:1 D6:2 D#6:2 G6:6 F6:2   D#6:4 A#5:4 G5:4 A#5:4   G#5:2 C6:2 F6:4 D#6:2 C6:2 G#5:4   B5:4 D6:4 G5:4 B5:4` },
  // 冠軍：打贏四大天王
  champion: { bpm: 108, bass: 'march', arp: 'up', drum: 'march', chords: 'C F G C Am F G C', lead: `
    G5:6 E5:2 G5:4 C6:4   A5:6 F5:2 C5:4 F5:4   D5:4 G5:4 B5:4 D6:4   C6:12 -:4
    E5:4 A5:4 C6:4 E6:4   F6:6 E6:2 C6:8   D6:4 B5:4 G5:4 B5:4   C6:16` },
};

/** 只有合成版的曲子（四個配樂版本都一樣）：垃圾車的《給愛麗絲》，三拍，bar 是一小節幾格 */
const TRUCK = {
  garbage: { bpm: 126, bar: 12, bass: 'elise', arp: null, drum: null, chords: '- - Am E Am - Am E Am C G Am E - - Am E Am', lead: `
    -:8 E6:2 D#6:2   E6:2 D#6:2 E6:2 B5:2 D6:2 C6:2   A5:4 -:2 C5:2 E5:2 A5:2   B5:4 -:2 E5:2 G#5:2 B5:2   C6:4 -:2 E5:2 E6:2 D#6:2
    E6:2 D#6:2 E6:2 B5:2 D6:2 C6:2   A5:4 -:2 C5:2 E5:2 A5:2   B5:4 -:2 E5:2 C6:2 B5:2   A5:4 -:2 B5:2 C6:2 D6:2
    E6:6 G5:2 F6:2 E6:2   D6:6 F5:2 E6:2 D6:2   C6:6 E5:2 D6:2 C6:2   B5:4 -:2 E5:2 E6:2 D#6:2
    -:2 E6:2 D#6:2 E6:2 D#6:2 -:2   E6:2 D#6:2 E6:2 B5:2 D6:2 C6:2   A5:4 -:2 C5:2 E5:2 A5:2   B5:4 -:2 E5:2 C6:2 B5:2   A5:12` },
};

/** 只播一次的短曲（戰鬥勝利、收服、升級、回復） */
const JINGLES = {
  victory: { bpm: 150, notes: 'G5:2 G5:2 G5:2 C6:6 A#5:2 C6:2 D6:2 E6:10' },
  capture: { bpm: 140, notes: 'C5:2 E5:2 G5:2 C6:4 -:2 A5:2 C6:8' },
  levelup: { bpm: 160, notes: 'C5:2 E5:2 G5:2 C6:2 G5:2 C6:6' },
  rest: { bpm: 100, notes: 'E5:3 G5:3 C6:4 B5:2 C6:8' },
  badge: { bpm: 126, notes: 'C5:2 C5:1 C5:1 F5:4 G5:4 A5:4 A#5:2 A5:2 C6:12' },
};

const STEPS = { C: 0, 'C#': 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
export const freq = (name) => {
  const m = name.match(/^([A-G][#b]?)(\d)$/);
  return 440 * 2 ** ((STEPS[m[1]] + (Number(m[2]) + 1) * 12 - 69) / 12);
};
/** 旋律字串 → [{ at, len, f }]（f = null 是休止） */
export function parseNotes(str) {
  let at = 0;
  return str.trim().split(/\s+/).map((tok) => {
    const [n, l] = tok.split(':');
    const note = { at, len: Number(l), f: n === '-' ? null : freq(n) };
    at += note.len;
    return note;
  });
}
/** 和弦 → 三個音的 MIDI 半音（根音在第 3 個八度） */
function chord(name) {
  if (name === '-') return null; // 這一小節沒有伴奏
  const m = name.match(/^([A-G][#b]?)(m?)$/);
  const root = 48 + STEPS[m[1]];
  return [root, root + (m[2] ? 3 : 4), root + 7];
}
const mf = (midi) => 440 * 2 ** ((midi - 69) / 12);

// 伴奏型態：每小節裡 [第幾個 16 分音符, 長度, 和弦的第幾音（3 = 高八度根音）]
const BASS = {
  march: [[0, 3, 0], [4, 3, 2], [8, 3, 0], [12, 3, 2]],
  walk: [[0, 3, 0], [4, 3, 1], [8, 3, 2], [12, 3, 1]],
  slow: [[0, 8, 0], [8, 8, 2]],
  eighth: [0, 2, 4, 6, 8, 10, 12, 14].map((i) => [i, 1.5, i % 4 ? 2 : 0]),
  drive: [0, 2, 4, 6, 8, 10, 12, 14].map((i) => [i, 1.5, i % 4 === 2 ? 3 : 0]),
  elise: [[0, 2, 0], [2, 2, 2], [4, 3, 3]],
};
const ARP = {
  up: [0, 2, 4, 6, 8, 10, 12, 14].map((i, k) => [i, 1.5, [0, 1, 2, 3][k % 4]]),
  off: [[2, 1.5, 1], [6, 1.5, 2], [10, 1.5, 1], [14, 1.5, 2]],
  slow: [[0, 4, 0], [4, 4, 1], [8, 4, 2], [12, 4, 1]],
  fast: Array.from({ length: 16 }, (_, i) => [i, 0.8, [0, 2, 3, 2][i % 4]]),
};
// 鼓：k 大鼓、s 小鼓、h 鈸
const DRUMS = {
  light: 'k...h...s...h...',
  march: 'k...s..sk.k.s...',
  train: 'k.hsk.hsk.hsk.hs',
  festival: 'k.h.s.hkk.h.s.ss',
  battle: 'k.h.s.h.kkh.s.hh',
  boss: 'k.khs.khk.khs.ss',
};

let ac = null, out = null, noise = null;
let enabled = true;
try { enabled = localStorage.getItem('cth-music') !== 'off'; } catch {}
let muted = false; // 右上角「聲音」開關
let now = null;    // 現在應該放的曲子名稱
let playing = null; // 正在放的背景音樂 { name, ver, gain, level, end }
let tune = null;    // 正在放的短曲 { gain, end }
let trial = null;   // 配樂選單的試聽 { ver, name }

function ctxReady() {
  if (ac) return true;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    out = ac.createGain();
    out.gain.value = 0.55;
    out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  } catch { return false; }
}

function tone(dest, type, f, t, dur, vol) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.setValueAtTime(vol, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function drum(dest, kind, t) {
  if (kind === 'k') {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.1);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.14);
    return;
  }
  const s = ac.createBufferSource(), g = ac.createGain(), hp = ac.createBiquadFilter();
  s.buffer = noise;
  hp.type = 'highpass';
  hp.frequency.value = kind === 's' ? 1500 : 6000;
  const len = kind === 's' ? 0.1 : 0.03;
  g.gain.setValueAtTime(kind === 's' ? 0.05 : 0.02, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(hp).connect(g).connect(dest);
  s.start(t);
  s.stop(t + len + 0.02);
}

/** 備用：即時合成的曲子 */
function startSynth(ver, name) {
  const song = TRUCK[name] ?? SONGS[name], size = song.bar ?? 16;
  const chords = song.chords.split(' ').map(chord);
  const lead = parseNotes(song.lead);
  const step = 60 / song.bpm / 4;
  const total = chords.length * size;
  const gain = ac.createGain();
  gain.connect(out);
  let pos = 0, when = ac.currentTime + 0.08;
  const schedule = () => {
    // 分頁在背景時 setInterval 會變慢：落後太多就從現在接著排，不要一次補一大串
    if (when < ac.currentTime) when = ac.currentTime + 0.05;
    while (when < ac.currentTime + 0.4) {
      const bar = Math.floor(pos / size), i = pos % size, c = chords[bar];
      const note = (k) => (k === 3 ? c[0] + 12 : c[k]);
      for (const n of lead) if (n.at === pos && n.f) tone(gain, 'square', n.f, when, n.len * step * 0.95, 0.045);
      for (const [at, len, k] of BASS[song.bass]) if (c && at === i) tone(gain, 'triangle', mf(note(k) - 12), when, len * step, 0.11);
      for (const [at, len, k] of ARP[song.arp] ?? []) if (c && at === i) tone(gain, 'square', mf(note(k) + 12), when, len * step, 0.014);
      const d = DRUMS[song.drum]?.[i];
      if (d && d !== '.') drum(gain, d, when);
      pos = (pos + 1) % total;
      when += step;
    }
  };
  schedule();
  const timer = setInterval(schedule, 100);
  return { name, ver, gain, level: 1, end: () => { clearInterval(timer); setTimeout(() => gain.disconnect(), 800); } };
}

// ───────── 配樂版本（音檔）─────────
const HEAD = 0.1;  // 從第 0.1 秒開始循環（檔案結尾多接了一小段開頭，接縫聽不出來）
const LEVEL = 0.5; // 音檔的音量，讓音效聽得清楚
const KEEP = 3;    // 最多留幾首解開的曲子（一首大約 30 MB，手機記憶體有限）
const SHORT = ['victory', 'capture', 'levelup', 'badge', 'rest'];
export const VERSIONS = Object.entries(TRACKS).map(([id, t]) => ({ id, name: t.name, credits: t.credits }));
let version = TRACKS.jrpg ? 'jrpg' : VERSIONS[0].id;
try { if (TRACKS[localStorage.getItem('cth-tracks')]) version = localStorage.getItem('cth-tracks'); } catch {}

const files = new Map(); // '版本/名字' → { buf, failed, ready }，越後面越近用過
/** 下載，網路斷一下的話再試一次 */
const download = (url, again = 1) => fetch(url)
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
  .catch((e) => { if (!again) throw e; return new Promise((ok) => { setTimeout(ok, 900); }).then(() => download(url, again - 1)); });
/** 讀一個音檔（讀過的直接拿）；失敗的 20 秒後才再試 */
function file(ver, name) {
  const key = `${ver}/${name}`;
  let f = files.get(key);
  if (!f || (f.failed && Date.now() > f.failed + 20000)) {
    const mine = (f = { buf: null, failed: 0 });
    f.ready = download(`audio/${key}.mp3`)
      .then((data) => new Promise((ok, no) => { ac.decodeAudioData(data, ok, no)?.catch?.(() => {}); }))
      .then((buf) => { mine.buf = buf; }, () => { mine.failed = Date.now(); });
  }
  files.delete(key);
  files.set(key, f);
  const songs = [...files.keys()].filter((k) => !SHORT.includes(k.split('/')[1]));
  for (const k of songs.slice(0, -KEEP)) files.delete(k);
  return f;
}

function startFile(ver, name, buf) {
  const src = ac.createBufferSource(), gain = ac.createGain(), t = ac.currentTime;
  src.buffer = buf;
  src.loop = true;
  src.loopStart = HEAD;
  src.loopEnd = HEAD + TRACKS[ver].loops[name];
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(LEVEL, t + 0.12);
  src.connect(gain).connect(ac.destination);
  src.start();
  // 先把戰鬥音樂和短曲讀好，遇到人類時才不會愣一下
  if (!trial) setTimeout(() => { if (version === ver && !trial) for (const n of ['battle', ...SHORT]) file(ver, n); }, 1500);
  return { name, ver, gain, level: LEVEL, end: () => src.stop(ac.currentTime + 0.6) };
}

/** 慢慢變小聲再停 */
function fade(p, slow = 0.07) {
  const g = p.gain.gain, t = ac.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.setTargetAtTime(0, t, slow);
  p.end();
}

function stop() {
  if (playing) fade(playing);
  playing = null;
}
function cutTune() {
  if (tune) fade(tune, 0.04);
  tune = null;
}

function sync() {
  const want = muted ? null : trial ?? (enabled && now ? { ver: version, name: now } : null);
  if (playing && (playing.name !== want?.name || playing.ver !== want?.ver)) stop();
  if (playing || !want || !ctxReady() || ac.state !== 'running') return;
  if (TRUCK[want.name]) { playing = startSynth(want.ver, want.name); return; }
  const f = file(want.ver, want.name);
  if (f.buf) playing = startFile(want.ver, want.name, f.buf);
  else if (f.failed) playing = startSynth(want.ver, want.name);
  else f.ready.then(sync);
}

/** 換背景音樂（同一首就繼續放）。name = null 停止。換新曲子時，還沒放完的短曲會收掉 */
export function music(name) {
  if (name && name !== now) cutTune();
  now = name;
  sync();
}

/** 短曲（勝利、收服、升級…）。背景音樂先變小聲，放完再回來 */
export function jingle(name) {
  if (!enabled || muted || !ctxReady()) return;
  cutTune();
  const f = file(version, name), t = ac.currentTime + 0.02, gain = ac.createGain();
  let sec;
  if (f.buf) {
    const src = ac.createBufferSource();
    src.buffer = f.buf;
    gain.gain.value = LEVEL * 1.1;
    src.connect(gain).connect(ac.destination);
    src.start(t);
    sec = TRACKS[version].jingles[name];
    tune = { gain, end: () => src.stop(ac.currentTime + 0.4) };
  } else {
    const j = JINGLES[name], step = 60 / j.bpm / 4, notes = parseNotes(j.notes);
    gain.connect(out);
    for (const n of notes) {
      if (!n.f) continue;
      tone(gain, 'square', n.f, t + n.at * step, n.len * step, 0.05);
      tone(gain, 'triangle', n.f / 2, t + n.at * step, n.len * step, 0.07);
    }
    sec = notes.reduce((a, n) => a + n.len, 0) * step;
    tune = { gain, end: () => setTimeout(() => gain.disconnect(), 500) };
  }
  if (playing) {
    const g = playing.gain.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(playing.level * 0.15, t, 0.03);
    g.setTargetAtTime(playing.level, t + sec, 0.2);
  }
}

/** 目前選的版本；換版本（馬上換成新版的同一首） */
export const currentVersion = () => version;
export function setVersion(id) {
  version = id;
  try { localStorage.setItem('cth-tracks', id); } catch {}
  for (const k of [...files.keys()]) if (!k.startsWith(`${id}/`)) files.delete(k);
  trial = null;
  sync();
}
/** 試聽某個版本的某首；不給參數就回到原本的音樂 */
export function tryTrack(ver, name) {
  trial = ver ? { ver, name } : null;
  sync();
}
/** 試聽的狀態：'playing' 播放中、'loading' 讀取中、'muted' 聲音關著 */
export const trialState = () => (muted ? 'muted' : playing && trial && playing.name === trial.name && playing.ver === trial.ver ? 'playing' : 'loading');

export const setMuted = (m) => { muted = m; if (m) cutTune(); sync(); };
export const musicOn = () => enabled;
export function toggleMusic() {
  enabled = !enabled;
  try { localStorage.setItem('cth-music', enabled ? 'on' : 'off'); } catch {}
  if (!enabled) cutTune();
  sync();
  return enabled;
}
export const SONG_NAMES = Object.keys(SONGS);
export const JINGLE_NAMES = Object.keys(JINGLES);
export const songData = (name) => SONGS[name] ?? TRUCK[name];

// 瀏覽器規定：要使用者按過一次才能出聲
if (typeof window !== 'undefined') {
  const wake = () => {
    if (!ctxReady()) return;
    if (ac.state !== 'running') ac.resume().then(sync); // 講完電話回來會是 interrupted，也要叫醒
    else sync();
  };
  // iPhone 要等手指放開才算「按過」，所以按下和放開都要掛
  for (const n of ['pointerdown', 'pointerup', 'touchend']) window.addEventListener(n, wake);
  window.addEventListener('keydown', wake);
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend();
    else ac.resume().then(sync);
  });
}
