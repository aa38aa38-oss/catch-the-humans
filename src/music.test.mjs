// 配樂檢查：每首曲子的旋律長度要剛好等於 和弦數 × 16，音名都讀得懂
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { SONG_NAMES, JINGLE_NAMES, songData, parseNotes, VERSIONS } from './music.js';
import { TRACKS } from './data/tracks.js';
for (const name of SONG_NAMES) {
  const s = songData(name);
  const notes = parseNotes(s.lead);
  assert.ok(notes.every((n) => n.len > 0 && (n.f === null || n.f > 0)), `${name} 有讀不懂的音`);
  assert.equal(notes.reduce((a, n) => a + n.len, 0), s.chords.split(' ').length * 16, `${name} 的旋律長度不對`);
}
{ // 垃圾車的歌只有合成版：三拍，一小節 12 格
  const s = songData('garbage'), notes = parseNotes(s.lead);
  assert.ok(notes.every((n) => n.len > 0 && (n.f === null || n.f > 0)), '垃圾車的歌有讀不懂的音');
  assert.equal(notes.reduce((a, n) => a + n.len, 0), s.chords.split(' ').length * s.bar, '垃圾車的歌長度不對');
}
// 每個版本的每一首、每一段短曲都要有音檔，而且有寫作者和出處
for (const { id, name, credits } of VERSIONS) {
  for (const s of [...SONG_NAMES, ...JINGLE_NAMES]) {
    const len = TRACKS[id].loops[s] ?? TRACKS[id].jingles[s];
    assert.ok(len > (SONG_NAMES.includes(s) ? 20 : 0.3), `「${name}」缺少 ${s}`);
    assert.ok(statSync(new URL(`../audio/${id}/${s}.mp3`, import.meta.url)).size > 5000, `audio/${id}/${s}.mp3 有問題`);
  }
  assert.ok(credits.length && credits.every(([a, url]) => a && /^https:/.test(url)), `「${name}」的來源沒寫好`);
}
console.log(`配樂檢查通過（${VERSIONS.length} 個版本，各 ${SONG_NAMES.length} 首）✔`);
