// 配樂檢查：每首曲子的旋律長度要剛好等於 和弦數 × 16，音名都讀得懂
import assert from 'node:assert/strict';
import { SONG_NAMES, songData, parseNotes } from './music.js';
for (const name of SONG_NAMES) {
  const s = songData(name);
  const notes = parseNotes(s.lead);
  assert.ok(notes.every((n) => n.len > 0 && (n.f === null || n.f > 0)), `${name} 有讀不懂的音`);
  assert.equal(notes.reduce((a, n) => a + n.len, 0), s.chords.split(' ').length * 16, `${name} 的旋律長度不對`);
}
console.log(`配樂檢查通過（${SONG_NAMES.length} 首）✔`);
