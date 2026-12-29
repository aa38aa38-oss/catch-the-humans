#!/usr/bin/env node
// 把選好的台詞放進遊戲：看 voices/picks.md 每一頁選了哪個版本，換掉 src/data 裡的那一句。
//   node scripts/storybook/voices-apply.mjs           只看：有哪幾句跟選的不一樣
//   node scripts/storybook/voices-apply.mjs --write   真的換掉（之後要跑 scripts/test.sh）
// 6-rest.txt 是簡報沒有放、後來補寫的句子，只有一個版本，直接用那一個。
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fileOf, now, readVoices } from './voices.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), data = path.resolve(here, '../../src/data');
const { items } = readVoices(), byKey = new Map(items.map((i) => [i.key, i])), want = new Map(), bad = [];
for (const line of readFileSync(path.join(here, 'voices/picks.md'), 'utf8').split(/\r?\n/)) {
  const m = /^\d+\*? ([原ABC]) (.+)/.exec(line);
  if (m) for (const key of m[2].split(' ')) want.set(key, m[1]);
}
for (const i of items) if (i.only) want.set(i.key, i.only);

const quote = (s) => "'" + s.replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('\n', '\\n') + "'";
const source = new Map(), write = process.argv.includes('--write');
let same = 0, changed = 0;
for (const [key, pick] of want) {
  const text = byKey.get(key)?.[pick], old = now(key);
  if (!text || typeof old !== 'string') { bad.push(`${key}：找不到${text ? '遊戲裡的這一句' : ` ${pick} 版本`}`); continue; }
  if (text === old) { same++; continue; }
  const f = fileOf(key), t = source.get(f) ?? readFileSync(path.join(data, f + '.js'), 'utf8'), n = t.split(quote(old)).length - 1;
  if (n !== 1) { bad.push(`${key}：在 ${f}.js 裡找到 ${n} 個「${old}」`); continue; }
  source.set(f, t.replace(quote(old), () => quote(text)));
  changed++;
}
if (write && !bad.length) for (const [f, t] of source) writeFileSync(path.join(data, f + '.js'), t);
console.log(bad.length ? `✘ ${bad.length} 個問題\n${bad.join('\n')}` : `${write ? '換掉' : '要換'} ${changed} 句（${[...source.keys()].join('、')}），${same} 句本來就對`);
process.exit(bad.length ? 1 : 0);
