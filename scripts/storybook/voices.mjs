#!/usr/bin/env node
// 台詞三版本提案（voices/*.txt）的整理和檢查：現在的台詞在哪裡、新台詞放不放得進文字框。
//   node scripts/storybook/voices.mjs            只檢查
//   node scripts/storybook/voices.mjs <輸出.json> 檢查完，把整理好的資料寫出來（voices-draw.mjs 和 voices_deck.py 會用）
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), data = path.resolve(here, '../../src/data');
const load = (f) => import(pathToFileURL(path.join(data, f + '.js')).href);
const NAMES = ['story', 'stages', 'rescues', 'gods', 'sides', 'rematch', 'tower', 'auction', 'maps/train', 'maps/taipei', 'maps/regions', 'maps/trips', 'maps/ranch', 'skills'];
const MODS = await Promise.all(NAMES.map(load));
const { HUMANS } = await load('humans'), { poster } = MODS[0];

/** 遊戲裡現在的那一句（key 是它在資料裡的位置） */
export function now(key) {
  const [a, b, ...rest] = key.split('.');
  if (a === 'LIFE') return poster(b)[1][1];
  if (a === 'OPENING') return (b < 4 ? MODS[0].OPENING[b] : poster('DOG')[b - 4])[1];
  if (a === 'HUMANS') return HUMANS[b]?.lines.appear[0];
  let v = MODS.find((m) => a in m)?.[a];
  for (const k of [b, ...rest]) if (k !== undefined) v = v?.[k];
  return Array.isArray(v) && v.length === 1 ? v[0] : v;
}
/** 那一句寫在哪一個資料檔 */
export function fileOf(key) {
  const a = key.split('.')[0];
  return a === 'HUMANS' ? 'humans' : a === 'LIFE' ? 'story' : NAMES[MODS.findIndex((m) => a in m)];
}

const width = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 0x7f ? 0.5 : 1), 0);

/** 讀 voices/*.txt，順便檢查。只有一個版本的頁（種類寫「補」）是簡報沒有放的句子 */
export function readVoices() {
  const sections = [], bad = [];
  for (const f of readdirSync(path.join(here, 'voices')).filter((x) => x.endsWith('.txt')).sort()) {
    let page = null, item = null;
    for (const [n, raw] of readFileSync(path.join(here, 'voices', f), 'utf8').split(/\r?\n/).entries()) {
      const line = raw.trimEnd(), at = `${f}:${n + 1}`;
      if (!line || line[0] === '#') continue;
      let m;
      if ((m = /^=== (.+)/.exec(line))) { sections.push({ name: m[1], pages: [] }); continue; }
      if ((m = /^== (.+)/.exec(line))) {
        const [title, tag, kind = '畫面'] = m[1].split(' | ');
        page = { title, tag, kind, items: [] }; sections.at(-1).pages.push(page); continue;
      }
      if ((m = /^[@*] (.+)/.exec(line))) {
        const [p, q, r] = m[1].split(' | ');
        item = page.kind === '表' ? { sprite: p === '-' ? null : p, name: q, key: r } : page.kind === '人類' ? { sprite: p, name: HUMANS[p]?.name, key: `HUMANS.${p}` } : { key: p };
        item.now = now(item.key);
        if (typeof item.now !== 'string') bad.push(`${at} 找不到現在的台詞：${item.key}`);
        page.items.push(item); continue;
      }
      if ((m = /^([原ABC]) (.+)/.exec(line))) {
        const text = m[2].replaceAll('/', '\n'), lines = text.replaceAll('{animal}', '奇異果').replaceAll('{rival}', '羊').split('\n');
        item[m[1]] = text;
        if (m[1] === '原') { item.now = text; continue; } // 簡報的「現在」那一欄：改之前的句子
        if (page.kind === '補') item.only = m[1];
        const wide = page.kind === '補' && item.key.includes('.taunt') ? 24 : 21.75;
        if (lines.length > 2) bad.push(`${at} ${m[1]} 超過兩行`);
        for (const l of lines) if (width(l) > wide) bad.push(`${at} ${m[1]} 太長 ${width(l)}：${l}`);
        if (lines.some((l) => /^[，。、！？：；」』）]/.test(l))) bad.push(`${at} ${m[1]} 行首是標點`);
        const open = [...text].filter((c) => c === '「').length - [...text].filter((c) => c === '」').length;
        if (open) bad.push(`${at} ${m[1]} 引號沒有成對：${text}`);
        continue;
      }
      bad.push(`${at} 看不懂：${line}`);
    }
  }
  return { sections, bad, items: sections.flatMap((s) => s.pages.flatMap((p) => p.items)) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { sections, bad, items: all } = readVoices(), items = all.filter((i) => !i.only);
  for (const i of items) for (const v of 'ABC') if (!i[v]) bad.push(`${i.key} 沒有 ${v}`);
  const seen = new Map();
  for (const i of items) for (const v of 'ABC') { if (seen.has(i[v])) bad.push(`重複：${i[v]}（${seen.get(i[v])}、${i.key}）`); seen.set(i[v], i.key + v); }
  const lost = Object.keys(HUMANS).filter((id) => !items.some((i) => i.key === `HUMANS.${id}`));
  if (lost.length) bad.push('漏掉的人類：' + lost.join(' '));
  const deck = sections.map((s) => ({ ...s, pages: s.pages.filter((p) => p.kind !== '補') })).filter((s) => s.pages.length); // 補寫的句子不進簡報
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(deck, null, 1));
  console.log(bad.length ? `✘ ${bad.length} 個問題\n${bad.join('\n')}` : '✔ 每一句都放得進文字框，也都對得到遊戲裡的位置');
  console.log(`${deck.length} 段、${deck.reduce((n, s) => n + s.pages.length, 0)} 頁、${items.length} 個地方 × 3 個版本 = ${items.length * 3} 句；另外補寫 ${all.length - items.length} 句`);
  process.exit(bad.length ? 1 : 0);
}
