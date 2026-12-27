// 人類養殖場的規則：合成、出貨價格（純邏輯，方便測試）。
//
// 合成：主體 1 隻＋材料 1～2 隻。結果完全看得到、沒有運氣成分：
//   - 主體的種類不變；湊到配方（data/recipes.js）就進化成配方指定的人類
//   - 強化值：同種材料 +2、同屬性材料 +1（配方至少 +1），最多 10，每點能力 +3%
//   - 肉質：取最好的；兩隻材料的肉質都不比主體差時，再升一級
//   - 經驗值：每隻材料給「等級 × 4」
//   - 招式：進化會多學到新種類的招，自己的舊招都留著；另外可以從材料會的招裡挑一招傳承給主體
import { GRADES, HUMANS } from './data/index.js';
import { RECIPES } from './data/recipes.js';
import { learnedMoves, knownMoves, refillPp } from './individual.js';
import { gainExp } from './battle.js';
import { G } from './save.js';
import { isGod } from './stars.js';
import { upgraded, WIFI_PRICE } from './upgrades.js';

export const MAX_MATERIALS = 2;
export const MAX_BOOST = 10;
export const BOOST_STAT = 0.03;

/** 強化帶來的能力倍率 */
export const boostMult = (boost = 0) => 1 + BOOST_STAT * Math.min(MAX_BOOST, boost);

/** 能不能拿 materials 合成 main；回傳 null 代表可以，否則回傳原因 */
export function synthBlock(main, materials) {
  if (main.kind !== 'human') return '只有人類可以合成。';
  if (materials.length < 1 || materials.length > MAX_MATERIALS) return `需要 1～${MAX_MATERIALS} 隻材料。`;
  if (materials.some((m) => m.uid === main.uid)) return '主體不能當材料。';
  if (materials.some((m) => m.kind !== 'human')) return '只有人類可以當材料。';
  if (materials.some((m) => isGod(m.species))) return '神不能當材料，機器會故障。';
  if ((main.boost ?? 0) >= MAX_BOOST && !recipeFor(main, materials)) return '已經強化到最高了，只能用在配方進化。';
  return null;
}

export function recipeFor(main, materials) {
  return RECIPES.find((r) => materials.some((m) =>
    (main.species === r.a && m.species === r.b) || (main.species === r.b && m.species === r.a))) ?? null;
}

/** 養殖場裡有幾隻這種人類（隊伍裡的也算） */
export const owned = (species) => G.humans.filter((h) => h.species === species).length;
/** 配方湊得怎樣了：missing 還缺哪幾種、ready 材料齊了、found 已經合成過 */
export function recipeState(recipe) {
  const missing = [recipe.a, recipe.b].filter((id) => !owned(id));
  return { recipe, missing, ready: !missing.length, found: G.recipes.includes(recipe.id) };
}
/** 這種人類用得到的配方：[{ recipe, partner 另一半是誰 }] */
export const recipesOf = (species) => RECIPES.filter((r) => r.a === species || r.b === species)
  .map((recipe) => ({ recipe, partner: recipe.a === species ? recipe.b : recipe.a }));
/** 還沒合成過、現在只差這種人類的配方：抓到牠就能合成 */
export const completedBy = (species) => recipesOf(species).map((x) => x.recipe)
  .filter((r) => { const s = recipeState(r); return !s.found && s.missing.join() === species; });

const gradeIndex = (id) => Math.max(0, GRADES.findIndex((g) => g.id === id));

/** 合成之前先算出結果（給玩家確認用） */
export function synthPlan(main, materials) {
  const recipe = recipeFor(main, materials);
  const species = recipe ? recipe.to : main.species;
  let boost = 0;
  for (const m of materials) {
    if (m.species === main.species) boost += 2;
    else if (HUMANS[m.species].element === HUMANS[main.species].element) boost += 1;
  }
  if (recipe) boost = Math.max(1, boost);
  if (boost && upgraded('CHAIR')) boost++;
  boost = Math.min(MAX_BOOST, (main.boost ?? 0) + boost);
  let grade = Math.max(...[main, ...materials].map((h) => gradeIndex(h.gradeId)));
  if (materials.length === 2 && materials.every((m) => gradeIndex(m.gradeId) >= gradeIndex(main.gradeId))) grade = Math.min(GRADES.length - 1, grade + 1);
  const exp = materials.reduce((sum, m) => sum + m.level * 4, 0);
  const fee = 50 * materials.length + (recipe ? 200 : 0);
  const known = knownMoves(main);
  const learn = recipe ? learnedMoves('human', species, main.level).filter((id) => !known.includes(id)) : [];
  const inherit = [...new Set(materials.flatMap(knownMoves))].filter((id) => !known.includes(id) && !learn.includes(id));
  return { recipe, species, boost, gradeId: GRADES[grade].id, exp, fee, learn, inherit };
}

/** 選材料時的說明：這隻跟主體是什麼關係（recipe 會進化、same 同一種、element 同屬性、other 不同屬性），多餵牠強化多幾點、經驗多少 */
export function feedEffect(main, mats, m) {
  const before = mats.length ? synthPlan(main, mats).boost : main.boost ?? 0;
  const kind = recipeFor(main, [m]) ? 'recipe' : m.species === main.species ? 'same'
    : HUMANS[m.species].element === HUMANS[main.species].element ? 'element' : 'other';
  return { kind, boost: synthPlan(main, [...mats, m]).boost - before, exp: m.level * 4, block: synthBlock(main, [...mats, m]) };
}

/** 真的合成：直接改 main。進化學到的招（plan.learn）和招式傳承由呼叫的人處理，滿 4 招時才問得到玩家。回傳 plan 加上升到的等級 */
export function synthesize(main, materials) {
  const why = synthBlock(main, materials);
  if (why) throw new Error(why);
  const plan = synthPlan(main, materials);
  if (plan.species !== main.species) {
    main.species = plan.species;
    refillPp(main);
  }
  main.boost = plan.boost;
  main.gradeId = plan.gradeId;
  const levels = gainExp(main, plan.exp);
  return { ...plan, levels };
}

const GRADE_PRICE = { CHOICE: 1, PRIME: 2, A5: 5 };

/** 出貨價格：等級 × 10 × 肉質倍數 × 強化加價 */
export function shipPrice(ind) {
  if (!HUMANS[ind.species]) return 0;
  return Math.round(ind.level * 10 * (GRADE_PRICE[ind.gradeId] ?? 1) * (1 + 0.2 * (ind.boost ?? 0)) * (upgraded('WIFI') ? WIFI_PRICE : 1));
}

/** 顯示用名字：強化過的加上 +N */
export const boostedName = (name, boost) => (boost ? `${name}+${boost}` : name);
