// 遊戲流程：標題、選家畜、養殖場、隊伍、野生戰鬥、連線 PK。
// 規則在 battle.js / capture.js / pvp.js，資料在 data/，畫面工具在 ui.js。
import {
  createBattle, runTurn, replace, chooseAiAction, active, aliveSlots, gainExp, expReward, expToNext, calcStats, LEVEL_CAP,
  fill, pick, tag, rollWild, RADAR_LUCK, hasPp, STRUGGLE, makeFighter,
} from './battle.js';
import { createCapture, press, update, ring, quickChance, chaosOf, RHYTHM, QUICK_AFTER } from './capture.js';
import { starsOf, isGod } from './stars.js';
import { GODS, GOD_TIPS } from './data/gods.js';
import { godOpen, ownsGod, newClues, godGifts, godIn } from './gods.js';
import { rematchOf, rematchTrainer, MEDAL } from './rematch.js';
import { UPGRADES } from './data/upgrades.js';
import { upgraded, wildGrades, FEED_SHARE } from './upgrades.js';
import { CAREERS, NEWBIE, GROWN, HOLD } from './data/careers.js';
import { careerAfterBattle, careerAfterRide, holdBack, turnInto, isCareer, NEED } from './careers.js';
import { stageEvolve, playEvolve, closeEvolve, drawEvolveScene } from './evolve-scene.js';
import { PETS, RIVAL_JOIN, CLAW, INSIDE } from './data/sides.js';
import { claw, clawLeft } from './sides.js';
import { joinPet, swapHero } from './pets.js';
import { AUCTION_INTRO, PITCH, BIDDERS, BOLD, SOLD, LOST } from './data/auction.js';
import { currentLot, lotWait, closeLot, step, bold, answer } from './auction.js';
import { ANIMALS, HUMANS, GRADES, MOVES, AREAS, gradeOf, DATA_VERSION } from './data/index.js';
import { ANIMAL_ORDER } from './data/animals.js';
import { GENERIC_CAUGHT } from './data/humans.js';
import { TEXT, QUIT } from './data/text.js';
import { CARDS, FINALE, TEA, TANG_TALK, TANG_ASK } from './data/story.js';
import { opening, catchUp, cardOf, storyVars, rivalId, rivalOf, rivalTrainer, finalOpen } from './story.js';
import { TRICKS } from './tricks.js';
import { RESCUES, TABLE } from './data/rescues.js';
import { rescueTrainer, saved, allSaved, tableReady, layBalls, soup, CALM } from './rescue.js';
import { TOP_STORY, LOCKED, RULES } from './data/tower.js';
import { TOP, starts, liftOpen, guardOf, guardTeam, mirrorTeam, nextFloor, recordWin, isBoss, zoneIndex, zoneOf } from './tower.js';
import { drawLift, enterLift, backToLift, refreshLift, rideTo, openLift, walkOut, liftMenu, floorBg } from './tower-screen.js';
import { ELEMENT_NAMES, beats, fears, getMultiplier } from './elements.js';
import { drawMoveInfo, drawMark, elementHelp, drawHelp } from './help.js';
import { createIndividual, nameOf, movesLearnedAt, knownMoves, refillPp, swapMoves } from './individual.js';
import { movesScreen, drawMoves, learnMove as learnFlow } from './moves-screen.js';
import { canConnect, openRoom } from './net.js';
import { myPresence, checkOpponent, setupBattle, encodeAct, mustChoose, stepActions } from './pvp.js';
import { randomId } from './rng.js';
import { exportCode, importCode, SAVE_LOCK } from './save.js';
import { setTeamOrder, benchHumans, GRADE_ORDER } from './save.js';
import { slotScreen, drawSlots } from './slots-screen.js';
import { badgeScreen, drawBadges, loadBadges, showBadge, drawWonBadge } from './badge-screen.js';
import { BADGES, badgeOf } from './data/badges.js';
import { G, save, load, newGame, currentSlot, freeSlot, lastSlot, saveCopy, teamInds, findHuman, findInd, healAll, TEAM_HUMANS, ALWAYS_LAST } from './save.js';
import { explore, drawWorld, drawProp, placeAt, appear, zoneArea, currentMap, camera, cutTree, fly, visit, showTitle, OW, TILE } from './overworld.js';
import { mapScreen, ride, drawWorldMap } from './worldmap.js';
import { teamPower, trainerPower, trainerLevels } from './levels.js';
import { hasSkill, isSeen, learnSkills, markVisited, metWall, storyWall, removeObject, resetRocks } from './field.js';
import { SKILLS, LANTERN_WISH } from './data/skills.js';
import { STAGES, LANDING, nodeOf } from './data/stages.js';
import { currentQuest, claimQuest, questPoint, questLabel } from './quests.js';
import { MISSIONS } from './data/missions.js';
import { missionOf, missionDone, freshSeals, sealKey, faceOf } from './missions.js';
import { drawMission, SEAL_AT } from './mission-card.js';
import { bossCard, endBossCard, drawBossCard, needFace } from './boss-card.js';
import { TRIP_IDS, stampCount, firstTrip } from './trip.js';
import { ALBUM, ALBUM_FULL, NEARBY } from './data/maps/trips.js';
import { locate, radarNow } from './radar.js';
import { radarScreen, drawRadar, recipeScreen, drawRecipes, drawEvolve, resetEvolve, callName } from './radar-screen.js';
import { recipeTo } from './data/recipes.js';
import { boostedName, synthesize, synthPlan, synthBlock, recipeFor, recipesOf, completedBy, owned, feedEffect, shipPrice, MAX_MATERIALS, MAX_BOOST } from './ranch.js';
import { ITEMS } from './data/items.js';
import { openShop, drawShop } from './shop.js';
import { pickBag, closeBag, hopBag, drawBag } from './bag-screen.js';
import { loadItems } from './item-art.js';
import { MAPS } from './data/maps/index.js';
import { music, jingle, musicOn, toggleMusic } from './music.js';
import { jukebox, drawJukebox } from './jukebox.js';
import { itemCount, addItem } from './save.js';
import { SIZE, loadArt, ART, hasArt } from './sprites.js';
import { loadScenes, battleBg, roomArt, needRoom, needArt, drawObject } from './scenes.js';
import { loadFx, cast, impact, endCast, drawFx, fxShake } from './battle-fx.js';
import { loadWear, hatOver } from './wear-art.js';
import { freshWear, reaction, putSet } from './wear.js';
import { wearScreen, giftScreen, drawWear } from './wear-screen.js';
import { drawFloor } from './habitat.js';
import { playSynth, drawSynth } from './synth-scene.js';
import { habitatsOf, isLocal } from './data/areas.js';
import { drawBackdrop, drawWings, keepWorld } from './backdrop.js';
import { ARENA, POS, layArena, drawTallBg, needTall } from './arena.js';
import { KEY_MODES, keyMode, setKeyMode } from './stick.js';
import {
  W, H, VIEW, CLEAR, TALK, SCENE, inScene, talkBox, ctx, C, ELEMENT_COL, GRADE_COL, BIG, FONT, baseOf, UI, TEXT_X, sleep, ease, tween, loadFont, sfx, waiters, waitKey,
  waitUntil, aDown, say, show, clearText, menu, box, text, chip, button, hot, cursor, sprite, hpBar, drawText, drawMenu, ball, TEXT_SPEEDS, getTextSpeed, setTextSpeed,
  panel, copyText, wrap, textWidth, chain, shadow, aura, arrow, starTag,
} from './ui.js';

const pad3 = (n) => String(n).padStart(3, '0');
/** 「剋土 怕水」 */
const matchup = (el) => `剋${ELEMENT_NAMES[beats(el)]} 怕${ELEMENT_NAMES[fears(el)]}`;

// ───────── 場景狀態 ─────────
let scene = 'boot';
let B = null; // 戰鬥畫面狀態
let SEL = 0; // 選家畜的游標
let CARD = null; // 圖鑑卡
let LOBBY = null; // 連線大廳
let STORY = null; // 劇情的畫面 { img, prev, t0, title, cast }：cast 是站出來的角色
let NOTICE = null; // 學到新能力時，地圖上方的標題
const TOASTS = []; // 地圖上面跳出來的提示，一個接一個 { title, lines, col, until, map 只在這張地圖才有用 }，不用按鍵
let QUEST = null; // 已經提示過的任務（任務卡的下一格也算新的）
let SEAL = null; // 正在蓋章的任務卡 { map, i 第幾格, t0 }
const fx = { flash: 0, stripes: 0, stars: [] };

const posOf = (s) => (s === B.me ? 'bottom' : 'top');
const STILL = { x: 0, y: 0, sx: 1, sy: 1, a: 1, w: 0 };
/** 招式動畫要知道的：雙方身體中心、往哪邊打、兩邊的顯示狀態 */
const mid = (s) => ({ x: POS[posOf(s)].x + 56, y: POS[posOf(s)].y + 56 });
const standOf = (s) => ({ A: mid(s), D: mid(1 - s), dir: posOf(s) === 'bottom' ? 1 : -1, user: B.view[s], foe: B.view[1 - s] });
/** 畫面上站著的那一隻。規則會先算完整個回合，所以換人的事件播到之前，要先畫原本那隻 */
const shown = (s) => B.view[s].f ?? active(B.st, s);

/** 把 ⟦方⟧名字 換成觀看者看到的稱呼 */
function L(str) {
  return str.replace(/⟦(\d)⟧/g, (m, s) => (Number(s) === B.me ? '' : B.st.mode === 'wild' ? '野生的' : '對手的'));
}

function drawFighter(s, now) {
  const v = B.view[s];
  const f = shown(s);
  if (!v.vis) return;
  const p = POS[posOf(s)];
  const m = v.fx ?? STILL; // 招式動畫讓身體跳起來、壓扁、隱身
  const wobble = s !== B.me && B.cap && !B.cap.result ? Math.sin(now / 35) * 3 * B.cap.wave * (0.4 + B.cap.struggle) : 0;
  ctx.save();
  if (v.drop) { // 倒下時身體沉到地面底下
    ctx.beginPath();
    ctx.rect(0, -80, ARENA.w, p.clip + 80);
    ctx.clip();
  }
  ctx.globalAlpha = m.a * (B.ghost && s !== B.me ? 0.74 : 1); // 玻璃裡的倒影有點透明
  ctx.translate(p.x + 56 + m.x, p.y + 106 + m.y); // 以腳底為準變形
  ctx.scale(m.sx, m.sy);
  ctx.translate(-(p.x + 56), -(p.y + 106));
  // scale：以身體中心縮小（被寶貝球裹住）；grow：從腳底長出來（剛從寶貝球出來）；white：還是一團白影
  const grow = v.grow ?? 1, sc = (v.scale ?? 1) * grow;
  const sz = SIZE * 4 * sc;
  const cx = p.x + 56 + v.x + wobble, y = grow < 1 ? p.y + 112 - sz : p.y + 56 - sz / 2;
  const flip = posOf(s) === 'top' && f.kind === 'animal';
  const T = s === 1 && !v.drop ? B.trick : null;
  if (T) { // 天王的本領：鐵板的火光、冰殼、飛在空中、蓄力時發抖
    if (T.heat) glow(cx, p.y + 92, 44 + T.heat * 7, `rgba(255,${130 - T.heat * 12},30,${0.38 + T.heat * 0.1 + Math.sin(now / 90) * 0.06})`);
    if (v.air) { ctx.fillStyle = 'rgba(24,20,32,0.3)'; ctx.beginPath(); ctx.ellipse(cx, p.y + 108, 34 - 8 * v.air, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.translate(0, -v.air * (13 + Math.sin(now / 260) * 3)); }
    if (T.ready) ctx.translate(Math.sin(now / 28) * 2.4, 0);
  }
  if (f.awake && !v.drop) aura(cx, y + sz * 0.5, sz * 0.72, now);
  if (!v.blink || Math.floor(now / 70) % 2) {
    const [k, down] = hatRoom(fighterArt(s, f), f.wear);
    sprite(fighterArt(s, f), cx - (sz * k) / 2, y + v.drop * 112 + sz * (1 - k) + down, 4 * sc * k, { flip, white: Math.max(v.white ?? 0, m.w), wear: f.wear, smooth: k < 1 || ARENA.k % 1 > 0 });
  }
  if (T?.shell && grow === 1) iceShell(cx, p.y + 56, T.shell / TRICKS.SHELL.hits[T.rank], now);
  ctx.restore();
}

/** 一團往外變淡的光 */
function glow(x, y, r, col) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
/** 企鵝的冰殼：包著人的一塊六角冰，越少層裂縫越多 */
function iceShell(x, y, k, now) {
  const pts = [[-34, -46], [4, -58], [40, -40], [46, 22], [22, 52], [-26, 52], [-46, 14]].map(([a, b]) => [x + a, y + b]);
  ctx.save();
  ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath();
  ctx.fillStyle = `rgba(150,215,255,${0.2 + 0.16 * k + Math.sin(now / 420) * 0.02})`; ctx.fill();
  ctx.strokeStyle = 'rgba(235,250,255,0.9)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.moveTo(x - 30, y - 34); ctx.lineTo(x - 14, y - 6); ctx.moveTo(x - 24, y - 40); ctx.lineTo(x - 18, y - 30); ctx.stroke();
  const cracks = [[[8, -56], [2, -30], [14, -14], [4, 6]], [[44, 4], [22, 10], [16, 30], [2, 36]]].slice(0, Math.round((1 - k) * 3));
  ctx.strokeStyle = 'rgba(40,90,140,0.75)';
  for (const c of cracks) { ctx.beginPath(); c.forEach(([a, b], i) => (i ? ctx.lineTo(x + a, y + b) : ctx.moveTo(x + a, y + b))); ctx.stroke(); }
  ctx.restore();
}

/** 戴很高的帽子（廚師帽、王冠）時縮小一點、往下站一點，帽子才不會被資訊框擋住或跑出畫面（腳藏在下面的框後面）。[縮放, 往下幾點] */
const hatRoom = (id, look) => {
  const over = ARENA.tall ? 0 : hatOver(id, look); // 直著拿的時候頭上很空，不用縮
  return [Math.min(1, 118 / (110 + over)), over && Math.min(10, over + 2)];
};

/** 家畜在我方時用背面圖 */
const fighterArt = (s, f) => (posOf(s) === 'bottom' && f.kind === 'animal' && hasArt(`${f.species}_BACK`) ? `${f.species}_BACK` : f.species);

/** 丟寶貝球的那一位：我方是家畜，對方是訓練家（連線時是對手的家畜） */
function drawThrower(s) {
  const t = B.thrower[s];
  if (!t) return;
  const p = POS[posOf(s)];
  ctx.save();
  ctx.beginPath(); ctx.rect(0, -80, ARENA.w, p.clip + 80); ctx.clip();
  ctx.translate(p.x + 56 + t.x, p.y + 112);
  ctx.rotate(t.lean);
  const [k, down] = hatRoom(t.id, t.wear);
  sprite(t.id, -56 * k, -112 * k + down, 4 * k, { flip: t.flip, wear: t.wear, smooth: k < 1 || ARENA.k % 1 > 0 });
  ctx.restore();
}

/** 我方資訊框的字從哪裡開始：名字太長（強化過的）就往左加寬，等級才排得進第一行，血條下面才有空位寫肉質 */
const myLeft = (f, status) => Math.min(224, 356 - textWidth(`${f.name}Lv.${f.level}`) - (f.element ? 26 : 0),
  status && f.kind === 'human' ? 324 - textWidth(`${gradeOf(f.gradeId).name}${f.stats.hp}/${f.stats.hp}`) : 224); // 睡、燒的標籤夾在肉質和體力中間
/** 畫面上的「睡」「燒」跟規則對齊（規則會先算完整個回合，播放時由事件一個一個改） */
const syncStatus = () => [0, 1].forEach((s) => { B.view[s].status = active(B.st, s).status; });

function drawInfo(s, now) {
  const f = shown(s);
  const v = B.view[s];
  if (!v.info) return;
  const grade = (x, y, starX) => { // 肉質；A5 旁邊有一顆星星在閃（沒給 starX 就不畫）
    const g = gradeOf(f.gradeId);
    text(g.name, x, y, GRADE_COL[g.id]);
    if (starX && g.id === 'A5' && Math.floor(now / 300) % 2) {
      ctx.fillStyle = '#f8d040';
      ctx.fillRect(starX + 3, y - 2, 3, 9); ctx.fillRect(starX, y + 1, 9, 3);
    }
  };
  const statusChip = (x, y) => v.status && chip(v.status === 'sleep' ? '睡' : '燒', x, y, v.status === 'sleep' ? '#7a70b0' : '#d05030');
  if (posOf(s) === 'top') {
    box(6, 8, 178, 76);
    text(f.name, 20, 20);
    ctx.font = FONT;
    if (f.awake) chip('覺醒', 22 + textWidth(f.name), 19, AWAKE_COL);
    else if (f.element) chip(ELEMENT_NAMES[f.element], 22 + ctx.measureText(f.name).width, 19, ELEMENT_COL[f.element]);
    text(`Lv.${f.level}`, 20, 42);
    if (f.awake) text('不怕屬性', 76, 42, AWAKE_COL);
    else if (f.kind === 'human') grade(76, 42, 161);
    statusChip(150, 42);
    hpBar(22, 66, 148, v.hp, f.stats.hp);
    // 星等、弱點、天王的本領：掛在資訊框右邊；直著拿的時候右邊是人物，改掛在下面
    const [sx, sy, wx, wy, tx, ty] = ARENA.tall ? [8, 131, 8, 102, 8, 131] : [188, 32, 188, 56, 188, 9];
    if (f.kind === 'human' && !f.awake) starTag(starsOf(f.species), sx, sy);
    if (B.trick) { const [label, col] = trickLabel(B.trick); chip(label, tx, ty, col); } // 天王的本領現在怎麼樣了
    if (f.element || f.awake) {
      const weak = f.awake ? ['家畜', C.hpG] : [ELEMENT_NAMES[fears(f.element)], ELEMENT_COL[fears(f.element)]];
      ctx.fillStyle = 'rgba(32,32,40,0.85)';
      ctx.beginPath(); ctx.roundRect(wx, wy, 48 + textWidth(weak[0]), 25, 5); ctx.fill();
      text('弱點', wx + 6, wy + 5, '#f6f4ea');
      chip(weak[0], wx + 42, wy + 4, weak[1]);
    }
  } else {
    const L = myLeft(f, v.status), w = 362 - L, human = f.kind === 'human';
    box(L - 14, 108, w + 30, 82);
    text(f.name, L, 120);
    text(`Lv.${f.level}`, 362, 120, C.ink, FONT, 'right');
    if (f.element) chip(ELEMENT_NAMES[f.element], L + 2 + textWidth(f.name), 119, ELEMENT_COL[f.element]);
    hpBar(L, 144, w, v.hp, f.stats.hp);
    if (human) grade(L, 155, v.status ? 0 : L + 67); // 有標籤的時候，星星讓位
    statusChip(L + (human ? textWidth(gradeOf(f.gradeId).name) + 5 : 0), 153);
    text(`${Math.ceil(v.hp)}/${f.stats.hp}`, 362, 155, C.ink, FONT, 'right');
    const ind = B.st.mode === 'wild' && (f.uid === G.animal.uid ? G.animal : findHuman(f.uid));
    if (ind) {
      ctx.fillStyle = C.line;
      ctx.fillRect(L, 174, w, 3);
      ctx.fillStyle = C.exp;
      ctx.fillRect(L, 174, Math.round((w * ind.exp) / expToNext(ind.level)), 3);
    }
  }
}

const AWAKE_COL = '#c02828'; // 覺醒的人類

const JUDGE = { perfect: ['完美！', '#ffe14a'], good: ['不錯！', '#b8f08a'], early: ['太早了', '#ffffff'], late: ['太晚了', '#ffffff'] };

/** 收服的節奏圈：從外面縮到球上，碰到球的時候按 A */
function drawRing(cap, k) {
  const { gap, near, used } = ring(cap);
  if (!used && gap > -0.32) {
    ctx.beginPath(); ctx.arc(k.x, k.y, Math.max(4, k.r + 2 + gap * 52), 0, Math.PI * 2);
    ctx.globalAlpha = Math.min(1, (1 - gap) * 4, (gap + 0.32) * 5);
    ctx.strokeStyle = C.ink; ctx.lineWidth = near ? 11 : 8; ctx.stroke();
    ctx.strokeStyle = near ? '#ffe14a' : '#ffffff'; ctx.lineWidth = near ? 7 : 4; ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const age = cap.judge ? cap.t - cap.judge.t : 9;
  if (age < 0.6) {
    const [label, col] = JUDGE[cap.judge.kind];
    const y = 20 - Math.min(1, age * 8) * 8;
    ctx.font = FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = C.ink; ctx.strokeText(label, k.x - 78, y + 26 + baseOf(FONT));
    ctx.textAlign = 'left';
    text(label, k.x - 78, y + 26, col, FONT, 'center');
  }
}

function drawBattle(now) {
  layArena();
  // 背景：依目前所在的地圖換場景
  const bgId = B.bg ?? G.pos.map, bg = battleBg(bgId), high = ARENA.tall;
  if (high) drawTallBg(bgId, bg);
  else if (bg) drawWings(bg);
  else {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.save();
  ctx.translate(ARENA.x, ARENA.y);
  ctx.scale(ARENA.k, ARENA.k);
  if (bg || high) {
    // 兩邊腳下的站台：野外是剛剛踩的那種地面；其他時候是陰影加亮邊，讓角色站得住
    for (const [x, y, rx] of [[POS.top.x + 56, POS.top.y + 108, 62], [POS.bottom.x + 56, POS.bottom.y + 106, 70]]) {
      if (B.ground) { drawFloor(ctx, B.ground, x, y, rx, 14); continue; }
      ctx.fillStyle = 'rgba(24,20,32,0.28)';
      ctx.beginPath(); ctx.ellipse(x, y, rx, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    }
  } else {
    ctx.fillStyle = C.grass;
    ctx.beginPath(); ctx.ellipse(316, 110, 62, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(72, 186, 70, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.grassDk;
    for (const [x, y] of [[278, 106], [340, 112], [304, 116], [40, 182], [96, 190], [70, 180]]) ctx.fillRect(x, y, 6, 2);
  }

  ctx.save();
  const quake = Math.max(B.shake, fxShake());
  ctx.translate(quake ? Math.round(Math.sin(now / 20) * quake) : 0, 0);
  const foe = 1 - B.me;
  drawFx('back');
  drawFighter(foe, now);
  drawThrower(foe);
  if (B.pet) drawProp(B.pet.prop ?? 'pot', B.pet.pet, POS.top.x + (high ? -4 : 90), POS.top.y + 106, now, 1.25, B.pet.over);
  drawThrower(B.me);
  if (B.ball) {
    const k = B.ball;
    if (k.mode === 'burst') {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const d = k.r + k.t * 50;
        ctx.globalAlpha = 1 - k.t;
        ctx.fillStyle = i % 2 ? C.ball : C.ballHi;
        ctx.fillRect(k.x + Math.cos(a) * d - 4, k.y + Math.sin(a) * d - 4, 8, 8);
        ctx.globalAlpha = 1;
      }
    } else {
      const capping = B.cap && !B.cap.result;
      const wobble = capping ? Math.sin(now / 35) * 3 * B.cap.wave * (0.4 + B.cap.struggle) : 0;
      const squash = capping ? 0.07 * Math.sin(now / 45) * B.cap.wave + 0.06 * (B.squeeze ?? 0) : k.squash ?? 0;
      ball(k.x + (k.mode === 'wrap' ? wobble : 0), k.y, k.r, { alpha: k.mode === 'wrap' ? 0.42 : 1, squash });
      if (capping) drawRing(B.cap, k);
    }
  }
  for (const s of fx.stars) {
    ctx.fillStyle = '#f8c838';
    ctx.fillRect(s.x - 2, s.y - 6, 4, 12);
    ctx.fillRect(s.x - 6, s.y - 2, 12, 4);
  }
  drawFighter(B.me, now);
  ctx.restore();
  ctx.restore();
  const sky = high ? ARENA.y : 0, low = TALK.y - 192; // 對手的資訊掛在場地最上面，我方的貼著文字框
  const seen = UI.menu?.tip ? [foe] : [foe, B.me]; // 看招式說明的時候，我方的資訊框會被蓋掉一半，先收起來
  for (const s of seen) { ctx.save(); ctx.translate(0, s === foe ? sky : low); drawInfo(s, now); ctx.restore(); }
  // 隊伍剩幾隻（小圓點）
  for (const s of seen) {
    const team = B.st.sides[s].team;
    const top = posOf(s) === 'top', left = top ? 20 : myLeft(shown(s), B.view[s].status);
    team.forEach((f, i) => {
      ctx.fillStyle = f.hp > 0 ? C.ball : C.line;
      const x = left + i * 12;
      const y = top ? sky + 88 : low + 98;
      if (B.view[s].info) ctx.fillRect(x, y, 8, 8);
    });
  }

  ctx.save(); // 蓋過血條，道具飛過去才不會被擋住
  ctx.beginPath(); ctx.rect(VIEW.l, VIEW.t, VIEW.r - VIEW.l, TALK.y - VIEW.t); ctx.clip();
  ctx.translate(ARENA.x, ARENA.y);
  ctx.scale(ARENA.k, ARENA.k);
  drawFx('front');
  ctx.restore();

  if (B.news) drawNews(B.news);
  if (B.cap) {
    box(0, TALK.y, W, TALK.h);
    text(['圈圈縮到球上的時候，按一下 A！', '節奏有點亂，看準圈圈再按 A！', '節奏很亂，小心假動作！'][B.cap.chaos], TEXT_X, TALK.y + 12, B.cap.chaos ? C.struggle : C.ink);
    const bar = (label, x, v, col) => { // 兩條並排：左邊收緊、右邊掙扎
      const y = TALK.y + 36, w = 124;
      text(label, x, y);
      ctx.fillStyle = C.ink;
      ctx.fillRect(x + 37, y + 1, w + 4, 15);
      ctx.fillStyle = C.line;
      ctx.fillRect(x + 39, y + 3, w, 11);
      ctx.fillStyle = col;
      ctx.fillRect(x + 39, y + 3, Math.round(w * v), 11);
    };
    bar('收緊', TEXT_X, B.cap.tight, C.tight);
    bar('掙扎', TEXT_X + 183, B.cap.struggle, C.struggle);
  } else talkBox();
  drawMenu();

  if (fx.stripes > 0) {
    ctx.fillStyle = C.night;
    const w = (VIEW.r - VIEW.l) * fx.stripes;
    for (let y = VIEW.t, i = 0; y < VIEW.b; y += 12, i++) ctx.fillRect(i % 4 === 1 || i % 4 === 2 ? VIEW.r - w : VIEW.l, y, w, 12);
  }
}

/** 新聞字幕條（真人迷因角色出場時，蓋在對手下面） */
function drawNews(lines) {
  const x = 150, y = TALK.y - 74, w = W - x - 4, h = 22 + lines.length * 20;
  ctx.fillStyle = '#2a2e3c';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a96aa'; ctx.lineWidth = 2;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  lines.forEach((s, i) => text(s, x + w / 2, y + 9 + i * 20, '#f6f4ea', FONT, 'center'));
}

function drawTitle(now) {
  const wide = VIEW.r - VIEW.l, up = VIEW.tall ? Math.round(-CLEAR.t * 0.6) : 0, big = up ? 1 + Math.min(0.6, up / 200) : 0.9; // 直著拿：標題往上移、人類放大
  ctx.fillStyle = C.bg;
  ctx.fillRect(VIEW.l, VIEW.t, wide, VIEW.b - VIEW.t);
  ctx.fillStyle = C.grass;
  ctx.fillRect(VIEW.l, 200, wide, VIEW.b - 200);
  ctx.fillStyle = C.grassDk;
  for (let y = 206; y < VIEW.b; y += 26) for (let x = VIEW.l + 6 + (y % 4) * 5; x < VIEW.r; x += 22) ctx.fillRect(x, y + (((x - VIEW.l) * 7) % 11), 6, 2);
  const ids = Object.keys(HUMANS);
  const id = ids[Math.floor(now / 700) % ids.length];
  const bob = Math.sin(now / 300) * 3;
  const cy = (up ? 114 : 119) - up * 0.42 + bob;
  sprite(id, W / 2 - 42 * big, cy - 42 * big, 3 * big, { smooth: big !== 1 });
  ball(W / 2, cy, 50 * big, { alpha: 0.4, squash: Math.sin(now / 160) * 0.04 });
  text('人類捕捉計畫', W / 2, 14 - up, C.ink, BIG, 'center');
  text('CATCH  THE  HUMANS', W / 2, 50 - up, C.ball, FONT, 'center');
  ANIMAL_ORDER.forEach((a, i) => sprite(a, 12 + i * 76, 196 + (i % 2) * 6, 2, { wear: null }));
  if (!UI.menu && Math.floor(now / 500) % 2) text('按 A 開始', W / 2, 172, C.ink, FONT, 'center');
  drawMenu();
}

function drawSelect(now) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  text('選擇遊戲主角', W / 2, 10, C.ink, FONT, 'center');
  ANIMAL_ORDER.forEach((id, i) => {
    const x = 3 + i * 76, y = 34;
    if (i === SEL) {
      ctx.fillStyle = C.grass;
      ctx.beginPath(); ctx.roundRect(x, y, 74, 74, 6); ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke();
    }
    const hop = i === SEL ? Math.abs(Math.sin(now / 180)) * -4 : 0;
    sprite(id, x + 9, y + 9 + hop, 2, { wear: null });
  });
  const a = ANIMALS[ANIMAL_ORDER[SEL]];
  box(0, 114, W, 174);
  text(`${a.name}　${a.desc}`, 18, 128);
  [['體力', a.base.hp], ['攻擊', a.base.atk], ['防禦', a.base.def], ['速度', a.base.spd]].forEach(([n, base], i) => {
    const y = 154 + i * 22;
    text(n, 18, y);
    ctx.fillStyle = C.line;
    ctx.fillRect(66, y + 5, 120, 8);
    ctx.fillStyle = C.ink;
    ctx.fillRect(66, y + 5, Math.round((120 * base) / 120), 8);
  });
  text('技能', 232, 154, C.soft);
  a.moves.forEach((m, i) => text(MOVES[m].name, 232, 176 + i * 22));
  text('◀ ▶ 選擇　A 決定', W / 2, 250, C.soft, FONT, 'center');
  drawMenu();
}

function drawStory(now) {
  if (STORY) {
   const cards = []; // 任務卡上有字，不跟著場景放大，最後再畫
   inScene(() => {
    // 換頁時從上一張慢慢淡入
    if (STORY.prev) ctx.drawImage(STORY.prev, 0, 0, W, 192);
    ctx.globalAlpha = Math.min(1, (now - STORY.t0) / 450);
    if (STORY.img) ctx.drawImage(STORY.img, 0, 0, W, 192);
    for (const [id, x, k, sit] of STORY.cast ?? []) { // 腳底對齊畫面下緣，慢慢滑進來
      if (sit?.ghost) { // 玻璃裡的倒影：不會動，半透明
        ctx.save();
        ctx.globalAlpha *= sit.ghost;
        sprite(id, x - 14 * k, sit.feet - 28 * k, k, { smooth: true });
        ctx.restore();
        continue;
      }
      if (sit) { // 坐在椅子上：椅背（sit.back）以下的身體看不到
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, W, sit.back); ctx.clip();
        sprite(id, x - 14 * k, sit.feet - 28 * k, k, { smooth: true });
        ctx.restore();
        continue;
      }
      if (id[0] === '@') { cards.push([id.slice(1), x]); continue; } // 這一關的任務卡
      const feet = 187, sx = x + (1 - ease(Math.min(1, (now - STORY.t0) / 380))) * 90;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(sx, feet - 2, 11 * k, 2.6 * k, 0, 0, Math.PI * 2); ctx.fill();
      if (id[0] === '#') drawObject(ctx, id.slice(1), sx, feet, k);
      else sprite(id, sx - 14 * k, feet - 28 * k, k, { smooth: true });
    }
    ctx.globalAlpha = 1;
   });
    for (const [map, x] of cards) drawMission(map, Math.round(SCENE.x + x * SCENE.k), Math.round(SCENE.y + 110 * SCENE.k), { t: now - STORY.t0 });
    const top = SCENE.y;
    const sign = (s, x, col, w = textWidth(s) + 18) => { // 圖上的小牌子：左邊是標題，右邊是「B 跳過」
      ctx.fillStyle = 'rgba(32,32,40,0.85)';
      ctx.beginPath(); ctx.roundRect(x < 0 ? W + x - w : x, top + 8, w, 24, 5); ctx.fill();
      text(s, (x < 0 ? W + x - w : x) + 9, top + 11, col);
      return w;
    };
    if (STORY.title) sign(STORY.title, 8, '#ffe07a');
    if (STORY.tag) { // 拍賣場的價錢牌
      const [big, small] = STORY.tag(), w = Math.max(textWidth(big), textWidth(small)) + 26;
      box(W - w - 6, top + 6, w, 52);
      text(small, W - 19, top + 14, C.soft, FONT, 'right');
      text(big, W - 19, top + 34, C.win, FONT, 'right');
    } else if (!UI.menu && UI.text) hot(W - 22 - sign('B 跳過', -8, '#c8cad4'), top, 90, 44, 'B');
  } else {
    ctx.fillStyle = C.night;
    ctx.fillRect(0, 0, W, H);
    if (G.animal) sprite(G.animal.species, W / 2 - 56, 70, 4);
  }
  talkBox();
  drawMenu();
}

/** 養殖場選單的背景：隊伍裡的人類拴在柵欄後面，主角站在冷藏庫門口 */
function drawRanch(now) {
  const art = roomArt('RANCH_PEN'), a = G.animal;
  if (UI.menu?.panel) { talkBox(); return drawMenu(); } // 整面都是清單，後面就不用畫了
 inScene(() => {
  if (art) ctx.drawImage(art.back, 0, 0);
  const humans = teamInds().filter((x) => x.kind === 'human');
  // [圖上鐵環的位置, 站的位置, 往後站多少]。5 隻時左邊那間關 3 隻，第 5 隻站後面中間（先畫，才會被前面的擋住）
  const spot = humans.length > 4 ? [[48, 36, 0], [99, 112, 0], [182, 182, 0], [232, 232, 0], [99, 74, 7]] : [48, 99, 182, 232].map((x) => [x, x, 0]);
  for (const i of [4, 0, 1, 2, 3]) {
    if (!humans[i]) continue;
    const [ring, at, back] = spot[i], x = at + Math.sin(now / 240 + i * 1.7) * 2;
    chain(ring, 80, x, 132 - back, 2);
    sprite(humans[i].species, x - 28, 110 - back, 2, { smooth: true });
  }
  if (art?.front) ctx.drawImage(art.front, 0, 0);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(334, 187, 30, 5, 0, 0, Math.PI * 2); ctx.fill();
  sprite(a.species, 334 - 36, 117, 2.6, { smooth: true });
 });
  // 上方資訊列
  const top = SCENE.y, bar = W * SCENE.k;
  ctx.fillStyle = 'rgba(30,22,18,0.82)';
  ctx.fillRect(SCENE.x, top, bar, 27);
  text(`人類養殖場　${G.humans.length} 隻`, 12, top + 5, '#f6f4ea');
  const { w, l } = G.pvp;
  text(`${w + l ? `PK ${w}勝${l}敗　` : ''}${nameOf(a)} Lv.${a.level}`, W - 12, top + 5, '#f6f4ea', FONT, 'right');
  ctx.fillStyle = C.exp;
  ctx.fillRect(SCENE.x, top + 27, Math.round((bar * a.exp) / expToNext(a.level)), 2);
  talkBox();
  drawMenu();
}

function drawCard() {
  const c = CARD;
  const h = HUMANS[c.species];
  const grade = gradeOf(c.gradeId);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  box(0, 0, W, TALK.y);
  text(`人類圖鑑　No.${pad3(h.no)}`, 18, 16, C.soft);
  if (c.no) text(`耳標 ${pad3(c.no)}`, W - 18, 16, C.ink, FONT, 'right');
  ctx.save();
  ctx.translate(0, 12);
  ctx.fillStyle = C.grass;
  ctx.beginPath(); ctx.roundRect(14, 40, 120, 120, 6); ctx.fill();
  sprite(c.species, 18, 44, 4);
  text(h.name, 148, 44);
  chip(`${ELEMENT_NAMES[h.element]}屬性`, 148, 70, ELEMENT_COL[h.element]);
  if (c.dex) {
    // 圖鑑模式：顯示抓過的最高肉質、目前養了幾隻
    text('最高肉質', 148, 98, C.soft);
    if (c.gradeId) text(grade.name, 228, 98, GRADE_COL[grade.id]);
    else text('還沒抓到', 228, 98, C.soft);
    text(`養殖場裡有 ${c.owned} 隻`, 148, 122);
  } else {
    text('肉質', 148, 98, C.soft);
    text(grade.name, 196, 98, GRADE_COL[grade.id]);
    text(`Lv.${c.level}`, 148, 122);
  }
  text(`出處：${h.origin}`, 148, 146, C.soft);
  ctx.restore();
  talkBox();
  drawMenu();
}

function drawLobby(now) {
  ctx.fillStyle = C.night;
  ctx.fillRect(0, 0, W, H);
  text('連線對戰', 18, 12, '#f6f4ea');
  const L0 = LOBBY;
  if (L0) text(L0.mode === 'fair' ? 'Lv.50 公平賽' : 'Lv.50 無差別賽', W - 18, 12, C.soft, FONT, 'right');
  if (L0) {
    text('房號', W / 2, 40, C.soft, FONT, 'center');
    L0.digits.forEach((d, i) => {
      const x = W / 2 - 64 + i * 34;
      ctx.fillStyle = '#f6f4ea';
      ctx.beginPath(); ctx.roundRect(x, 62, 28, 40, 4); ctx.fill();
      text(String(d), x + 14, 66, C.ink, BIG, 'center');
      if (L0.editing && i === L0.pos) {
        ctx.fillStyle = C.ball;
        ctx.fillRect(x, 106, 28, 4);
        if (Math.floor(now / 400) % 2) {
          text('▲', x + 14, 44, C.ball, FONT, 'center');
          text('▼', x + 14, 112, C.ball, FONT, 'center');
        }
      }
    });
    const team = teamInds(), gap = Math.min(70, (W - 88) / (team.length - 1 || 1));
    team.forEach((ind, i) => sprite(ind.species, 12 + i * gap, 154, 2));
  }
  talkBox();
  drawMenu();
}

/** 地圖上面跳出一個提示，幾秒後自己消失 */
function toast(title, line, col = C.radar, map = null) {
  TOASTS.push({ title, lines: wrap(line, W - 44).slice(0, 2), col, map });
}

/** 任務或雷達：上面一行字，加上指路的箭頭。雷達開著的時候先讓給雷達，畫面上才不會有兩個箭頭 */
function drawGuide(now) {
  const q = currentQuest(), r = radarNow();
  const up = (x) => x && now < x.until;
  const covered = [OW.banner, OW.title, OW.bubble].some(up); // 上面有別的東西時先讓開
  if (TOASTS[0]?.until < now || (TOASTS[0]?.map ?? G.pos.map) !== G.pos.map) TOASTS.shift();
  const tip = TOASTS[0];
  if (tip && !covered) tip.until ??= now + 6000; // 真的看得到才開始算時間
  // 上面那排東西的底邊，箭頭要讓到它下面才不會疊在一起
  const top = CLEAR.t, lid = top + (up(OW.banner) ? 58 : up(OW.title) ? 46 : tip && !up(OW.bubble) ? 80 : 26);
  // 站在遇敵區裡就不用再指路去遇敵區
  const arrived = r ? r.here : (q?.id === 'CATCH' || q?.id === 'CREW') && zoneArea(currentMap(), G.pos.x, G.pos.y);
  const [gx, gy] = r?.path.at(-1) ?? [], at = r ? { x: gx, y: gy } : questPoint(q);
  if (at && !arrived) {
    const cam = camera();
    const sx = at.x * TILE - cam.x + TILE / 2;
    const sy = at.y * TILE - cam.y - 4;
    const x = Math.min(CLEAR.r - 16, Math.max(CLEAR.l + 16, sx)), y = Math.min(CLEAR.b - 16, Math.max(lid + 20, sy));
    const off = Math.abs(x - sx) > 1 || Math.abs(y - sy) > 1; // 在畫面外：貼在邊邊，指向那個方向
    arrow(x, y, off ? Math.atan2(sy - y, sx - x) - Math.PI / 2 : 0, r ? C.radar : C.ball, now);
  }
  if (covered) return;
  if (tip) {
    box(8, top + 6, W - 16, 74);
    text(tip.title, 22, top + 15, tip.col);
    tip.lines.forEach((l, i) => text(l, 22, top + 34 + i * 19, C.ink));
    return;
  }
  const label = r ? `雷達 ${callName(G.radar)}・${!r.here ? (r.hops ? r.place : r.spot) : G.repel ? '噴霧還在，他不敢出來' : '就在這附近！'}` : q && `任務 ${questLabel(q)}`;
  if (!label) return;
  ctx.fillStyle = r ? 'rgba(20,62,120,0.9)' : 'rgba(32,32,40,0.8)';
  ctx.beginPath(); ctx.roundRect(6, top + 6, textWidth(label) + 16, 24, 5); ctx.fill();
  text(label, 14, top + 9, '#f6f4ea');
}

/** 接到新任務：上面跳出提示幾秒，不會擋住操作 */
function newQuestToast() {
  const quest = currentQuest();
  const now = quest && `${quest.id}|${quest.title}`;
  if (!quest || QUEST === now) return;
  QUEST = now;
  const old = TOASTS.findIndex((t) => t.title.startsWith('新任務')); // 換地方就換任務了，還沒秀完的舊任務不用再秀
  if (old >= 0) TOASTS.splice(old, 1);
  toast(`新任務：${questLabel(quest)}`, quest.tip, C.hpR);
  sfx('ping');
}

/** 每次回到地圖都檢查一下任務有沒有完成 */
async function checkQuest() {
  for (let r = claimQuest(); r; r = claimQuest()) {
    save();
    if (r.quest.quiet) continue;
    jingle('levelup');
    await say(`★ 任務完成：${r.quest.title}\n得到了${r.got}！`);
  }
  clearText();
  newQuestToast();
}

function drawWorldScene(now) {
  drawWorld(now);
  if (!UI.text && !UI.menu && !SEAL && OW.fade === 0 && !OW.lift && !OW.helper) drawGuide(now);
  if (SEAL) {
    ctx.fillStyle = `rgba(12,10,18,${0.5 * Math.min(1, (now - SEAL.t0) / 200)})`;
    ctx.fillRect(VIEW.l, VIEW.t, VIEW.r - VIEW.l, VIEW.b - VIEW.t);
    drawMission(SEAL.map, W / 2, Math.round((CLEAR.t + TALK.y) / 2), { big: true, fresh: SEAL.i, t: now - SEAL.t0 });
  }
  if (NOTICE) {
    box(8, CLEAR.t + 6, W - 16, 42);
    text(NOTICE, W / 2, CLEAR.t + 18, C.win, FONT, 'center');
  }
  if (UI.text) talkBox();
  drawMenu();
}

let before = null; // 上一格畫的是哪個畫面
let field = 'world'; // 選單是從哪裡打開的：地圖或戰鬥，背景要用哪一種
/** 舞台外面的背景用哪張圖；null 是剛剛的地圖 */
function backdropOf() {
  if (scene === 'title' || scene === 'select') return null;
  if (scene === 'story') return STORY?.img ?? null;
  if (scene === 'map') return battleBg('TAIWAN');
  if (scene === 'ranch' || scene === 'synth') return battleBg('RANCH');
  if (scene === 'lift') return battleBg('FLOOR_LIFT');
  return field === 'battle' && B ? battleBg(B.bg ?? G.pos.map) : null;
}

function render(now) {
  requestAnimationFrame(render); // 先排好下一格：萬一這一格畫壞了，遊戲也不會停住
  if (before === 'world' && scene !== 'world') keepWorld();
  if (scene === 'world' || scene === 'battle') field = scene;
  before = scene;
  ctx.setTransform(1, 0, 0, 1, -VIEW.l, -VIEW.t);
  ctx.imageSmoothingEnabled = false;
  UI.hot.length = 0;
  if (!['world', 'boss', 'battle'].includes(scene)) drawBackdrop(backdropOf(), scene === 'title' || scene === 'select' ? C.bg : null);
  const draw = { bag: drawBag, wear: drawWear, evolve: drawEvolveScene, slots: drawSlots, badges: drawBadges, lift: drawLift, radar: drawRadar, recipes: drawRecipes, moves: drawMoves, jukebox: drawJukebox, help: drawHelp, synth: drawSynth, stats: drawStats, team: drawTeam, secret: drawSecret, title: drawTitle, select: drawSelect, story: drawStory, battle: drawBattle, ranch: drawRanch, card: drawCard, lobby: drawLobby, world: drawWorldScene, boss: drawBossCard, map: drawWorldMap, shop: drawShop }[scene];
  draw?.(now);
  drawWonBadge(now);
  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${fx.flash})`;
    ctx.fillRect(VIEW.l, VIEW.t, VIEW.r - VIEW.l, VIEW.b - VIEW.t);
  }
}

// ───────── 標題與開場 ─────────
async function titleScreen() {
  scene = 'title';
  music('title');
  clearText();
  await waitKey(['A']);
  sfx('blip');
  for (;;) {
    const last = lastSlot();
    const items = [...(last ? ['繼續', '選存檔', '重新開始'] : ['新遊戲']), '匯入存檔', '配樂版本'];
    const i = await menu(items, { x: 128, y: 128, w: 128, h: items.length * 26 + 20, rowH: 26 }, { cancel: false });
    if (items[i] === '配樂版本') {
      scene = 'jukebox';
      await jukebox('title');
      scene = 'title';
      continue;
    }
    if (items[i] === '繼續' && load(last)) return world();
    if (items[i] === '選存檔') {
      const n = await pickSlot('load');
      if (n && load(n)) return world();
      continue;
    }
    if (items[i] === '匯入存檔') {
      if (await importSave()) return world();
      continue;
    }
    // 新遊戲放進空的存檔格，原本的進度都還在；全滿了才問要蓋掉哪一格
    const n = freeSlot() || (await pickSlot('new'));
    if (!n) continue;
    if (last) await say(`新的遊戲會存在第 ${n} 格。`);
    return selectAnimal(n);
  }
}

/** 選存檔格（畫面在 slots-screen.js），選完回到原本的畫面。沒選回傳 0 */
async function pickSlot(mode) {
  const back = scene;
  scene = 'slots';
  const n = await slotScreen(mode);
  scene = back;
  return n;
}

async function selectAnimal(slot) {
  scene = 'select';
  SEL = 0;
  for (;;) {
    const k = await waitKey(['LEFT', 'RIGHT', 'UP', 'DOWN', 'A']);
    if (k === 'A') {
      sfx('blip');
      const i = await menu(['就是牠', '再想想'], { x: 184, y: 186, w: 132, h: 72, rowH: 26 });
      if (i === 0) break;
      continue;
    }
    SEL = (SEL + (k === 'LEFT' || k === 'UP' ? -1 : 1) + ANIMAL_ORDER.length) % ANIMAL_ORDER.length;
    sfx('move');
  }
  newGame(ANIMAL_ORDER[SEL], slot);
  QUEST = null;
  TOASTS.length = 0;
  await intro();
  return world();
}

const intro = () => { G.flags.POSTER = true; save(); return playStory(opening()); };

/** 播劇情：pages 是 [圖, 文字, 站出來的角色, { song 換音樂 }]。A 下一頁、B 全部跳過 */
async function playStory(pages, title = null) {
  scene = 'story';
  const v = { ...storyVars(), animal: nameOf(G.animal) };
  let key = null;
  const f = (k) => { if (k === 'A' || k === 'B') key = k; };
  waiters.add(f);
  try {
    for (const [art, line, cast, opt] of pages) {
      await Promise.race([needArt(art), sleep(2500)]);
      if (opt?.song) music(opt.song);
      STORY = { img: battleBg(art), prev: STORY?.img ?? null, t0: performance.now(), title, cast };
      if (art === 'INTRO4') { sfx('ping'); tween(380, (t) => (fx.flash = 0.8 * (1 - t))); } // 打雷
      show(fill(line, v));
      const T = UI.text;
      T.n = 0;
      key = null;
      while (T.n < T.total && !key) { await sleep(TEXT_SPEEDS[getTextSpeed()]); T.n++; }
      T.n = T.total;
      if (key === 'B') break;
      key = null;
      T.arrow = true;
      while (!key) await sleep(30);
      sfx('blip');
      if (key === 'B') break;
    }
  } finally {
    waiters.delete(f);
    clearText();
    STORY = null;
  }
}

// ───────── 地圖（台北車站）與選單 ─────────
const MAP_SONG = {
  RANCH: 'ranch', TRAIN_GYM: 'train', NIGHT_MARKET: 'night', HARBOR: 'harbor', GORGE: 'gorge', TOWER101: 'tower',
  YANGMING: 'gorge', PALACE: 'tower', LOTUS: 'harbor', KENTING: 'harbor', QIXING: 'gorge', ALISHAN: 'gorge', JIUFEN: 'night', PINGXI: 'night',
};
const mapSong = (id = G.pos.map) => MAP_SONG[id] ?? 'town';

async function world() {
  scene = 'world';
  await appear(G.pos);
  for (;;) {
    scene = 'world';
    clearText();
    music(mapSong());
    await arrive();
    await seals();
    await checkQuest();
    tripTip();
    if (G.humans.length) keyNews();
    const ev = await explore();
    if (ev.type === 'encounter') {
      await wildBattle(ev.area);
    } else if (ev.type === 'notice') {
      await say(ev.text);
    } else if (ev.type === 'side') {
      await sideStory(ev.side);
    } else if (ev.type === 'talk') {
      await talk(ev.thing);
    } else if (ev.type === 'jump') {
      await ev.run();
      scene = 'world';
    } else if (ev.type === 'menu') {
      if ((await worldMenu()) === 'title') return titleScreen();
    }
  }
}

const withAnimal = (str) => fill(str, { ...storyVars(), animal: nameOf(G.animal) });

// ───────── 關卡劇情、新能力、飛天 ─────────
/** 回到地圖時檢查：第一次來這一關或這個景點就播劇情；有新能力就說明一下 */
async function arrive() {
  markVisited();
  const id = G.pos.map, stage = STAGES[id], trip = MAPS[id].trip;
  const missed = catchUp();
  if (missed) { // 這些故事是後來才加的：舊存檔打贏過的關卡，一次補看完（B 全部跳過）
    save();
    await playStory(missed, '前情提要');
    music(mapSong(id));
    scene = 'world';
  }
  for (const g of newClues()) { // 打贏天王之後，唐先生留下來的東西：神級人類的線索
    save();
    jingle('levelup');
    await say(`★ 得到線索「${g.clue}」！\n這是唐先生留下來的東西。`);
    await say(g.tip);
  }
  for (const line of godGifts()) {
    save();
    await say(line);
    jingle('badge');
    await say('★ 得到了「神級寶貝球」！\n全世界沒有幾顆，丟之前先想清楚。');
  }
  if (G.flags.FINAL && joinPet(rivalId())) { // 最後一晚走完，勁敵也搬進來了
    save();
    await say(withAnimal(RIVAL_JOIN));
  }
  await wearGifts();
  for (const w of MAPS[id].warps ?? []) needRoom(w.to); // 旁邊的景點先開始載圖，走過去才不用等
  for (const { trainer } of MAPS[id].npcs ?? []) if (trainer && faceOf(trainer)) needFace(trainer.sprite ?? trainer.id); // 這一關魔王的大圖也先載
  if ((stage || trip) && !G.flags[`STORY:${id}`]) {
    const more = trip && firstTrip(id) ? ALBUM : [];
    G.flags[`STORY:${id}`] = true;
    save();
    if (trip || !G.flags[stage.boss]) await playStage(id, more); // 舊存檔已經打贏的關卡不用補看，想看可以從「地圖」看
  }
  const got = learnSkills();
  if (!got.length) return;
  save();
  for (const s of got) {
    NOTICE = `★ 新能力：${SKILLS[s].short}「${SKILLS[s].name}」`;
    jingle('levelup');
    if (got.length === 1) await say(withAnimal(SKILLS[s].story)); // 一次學會好幾種時只講用法
    await say(withAnimal(SKILLS[s].how));
  }
  NOTICE = null;
  clearText();
}

/** 新衣服：打贏天王當場拿；走完結局、蓋滿章、打完 101 層的，回到地圖時拿。舊存檔沒拿過的一次補齊 */
async function wearGifts() {
  const got = freshWear();
  if (!got.length) return;
  const back = scene, first = !G.flags['TIP:WEAR'];
  for (const w of got) G.flags[`WEAR:${w.id}`] = true;
  G.flags['TIP:WEAR'] = true;
  scene = 'wear';
  if (await giftScreen(G.animal, got, G.pos.map)) await wearScreen(G.animal);
  scene = back;
  save();
  if (first) await say('以後想換衣服：\n打開「背包」→「衣服」那一頁。');
}

/** 旁邊有景點可以逛：第一次來到這張主線地圖時提一次，不用按鍵。剛開始玩的時候先不要分心 */
function tripTip() {
  const id = G.pos.map;
  if (MAPS[id].encounters && !G.flags['TIP:LANE'] && Object.keys(G.best).length) {
    G.flags['TIP:LANE'] = true;
    toast('牲畜專用道', '人類很守法，不敢踏上綠色的路。離開那條路，走到哪都會遇到人類。', C.win, id);
  }
  if (!NEARBY[id] || G.flags[`NEAR:${id}`] || Object.keys(G.best).length < 3) return;
  G.flags[`NEAR:${id}`] = true;
  toast('附近的景點', NEARBY[id], C.win, id);
}

/** 播一關或一個景點的開頭劇情：搭車過來，再看幾頁故事。more 是接在後面的 */
async function playStage(id, more = []) {
  const s = STAGES[id] ?? MAPS[id].trip;
  music(mapSong(id));
  clearText();
  await Promise.race([needRoom(id), sleep(4000)]); // 景點的背景圖
  if (s.ride) {
    scene = 'map';
    await ride({ ...s.ride, line: withAnimal(s.ride.line) });
  }
  await playStory([...s.pages, ...more, ...(cardOf(id)?.pages ?? [])], STAGES[id] ? `第 ${Object.keys(STAGES).indexOf(id) + 1} 站　${MAPS[id].name}` : `景點　${MAPS[id].name}`);
  scene = 'world';
  showTitle();
}

/** 選單的「地圖」。有離開地圖畫面去做別的事就回傳 true */
async function openMap() {
  scene = 'map';
  const r = await mapScreen();
  scene = 'world';
  if (r?.story === 'TPE_PLAZA') { await playStory(opening(), '開場'); scene = 'world'; } else if (r?.story) await playStage(r.story);
  if (r?.fly) await flyTo(r.fly);
  return !!r;
}

async function flyTo(id) {
  clearText();
  needRoom(id); // 飛的時候順便載圖
  await fly(true);
  const from = nodeOf(G.pos.map), to = nodeOf(id);
  if (from !== to) {
    scene = 'map';
    const mid = [(from.x + to.x) / 2, Math.max(56, Math.min(from.y, to.y) - 26)]; // 再高天燈就飛出畫面了
    await ride({ by: 'lantern', path: [[from.x, from.y], mid, [to.x, to.y]], line: withAnimal(`{animal}飛往${MAPS[id].name}。\n天燈上寫著「${LANTERN_WISH}」。`) });
  }
  const [x, y, dir] = LANDING[id];
  OW.fade = 1;
  scene = 'world';
  await appear({ map: id, x, y, dir });
  save();
  music(mapSong());
  showTitle();
  await fly(false);
  for (const ind of teamInds()) {
    const to = careerAfterRide(ind);
    if (to) await careerTalk(ind, to);
  }
}

/** 小樹、石頭、寶箱、深水 */
async function useObject({ kind, object: o }) {
  if (kind === 'loot') {
    removeObject(o);
    addItem(o.item, o.n);
    save();
    jingle('levelup');
    return say(`打開寶箱，得到了${ITEMS[o.item].name} ×${o.n}！`);
  }
  if (kind === 'tree') return cutTree(o);
  if (kind === 'rock') return say('一顆大石頭。直接朝它走過去，人類就會推。');
}

// ───────── 特殊能力：遇到障礙 → 找師傅學 → 回來通過（文字在 data/skills.js，規則在 missions.js、field.js）─────────
/** 過不去的地方。劇情裡的那個障礙，第一次遇到會有人告訴你去找誰學 */
async function wallTalk(id) {
  const w = SKILLS[id].wall;
  if (!storyWall(id) || metWall(id)) return say(withAnimal(metWall(id) ? w.again : w.idle));
  sfx('thud');
  for (const line of w.lines) await say(withAnimal(line));
  G.flags[`WALL:${id}`] = true;
  save();
}

/** 師傅：還沒遇到障礙只會閒聊；遇到了才肯教，教完有的還會載你一程 */
async function teacherTalk(id) {
  const s = SKILLS[id], t = s.teacher, map = t.at[0];
  if (hasSkill(id)) for (const line of t.after) await say(withAnimal(line));
  else if (!metWall(id)) return say(withAnimal(t.early));
  else {
    const stand = [[t.who, 306, 3.6]];
    await playStory([[map, t.lesson, stand], [map, s.story, stand]], `${t.name}的課`);
    scene = 'world';
    G.flags[`SKILL:${id}`] = true;
    save();
    NOTICE = `★ 新能力：${s.short}「${s.name}」`;
    jingle('levelup');
    await say(withAnimal(s.how));
    NOTICE = null;
  }
  if (!t.to || isSeen(t.to)) return;
  show(t.ask);
  if ((await menu([t.yes, t.no], { x: 200, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) !== 0) return clearText();
  // 第一次飛：升空之後，直接接到那一站的開場
  clearText();
  await fly(true);
  const [x, y, dir] = LANDING[t.to];
  OW.fade = 1;
  await appear({ map: t.to, x, y, dir });
  save();
  await arrive();
  scene = 'world';
  await fly(false);
}

/** 任務卡：剛做完的格子蓋一個章，證人說一句唐先生的事；最後一格蓋完，天王就肯見你了 */
async function seals() {
  for (const [map, i] of freshSeals()) {
    clearText();
    G.flags[sealKey(map, i)] = true;
    SEAL = { map, i, t0: performance.now() };
    sfx('swish');
    await sleep(SEAL_AT);
    sfx('drop'); sfx('clank');
    await sleep(260);
    await say(withAnimal(MISSIONS[map].steps[i].line));
    if (missionDone(map) && !freshSeals().some(([m]) => m === map)) { jingle('badge'); await say(withAnimal(MISSIONS[map].full)); }
    save();
  }
  SEAL = null;
  clearText();
}

const BENTO = { ask: '要吃便當休息嗎？', yes: '吃便當', bye: '豬店員：「下次再來喔！」', done: '大家點了素食便當。排骨的部分，誰都沒有碰。' };

async function talk(thing) {
  if (thing.kind === 'wall') return wallTalk(thing.skill);
  if (thing.trainer) return trainerTalk(thing.trainer);
  if (thing.teach) return teacherTalk(thing.teach);
  if (thing.object) return useObject(thing);
  if (thing.rescue) return rescueTalk(thing.rescue);
  if (thing.rival) return rivalTalk(thing.rival);
  if (thing.god) return godTalk(thing.god);
  if (thing.pet) return petTalk(thing.pet);
  if (thing.action === 'claw') return clawTalk();
  if (thing.action === 'tang') return tangTalk();
  if (thing.action === 'table') return tableTalk();
  if (thing.action === 'tower') return towerTalk();
  if (thing.action === 'stamp') return stampTalk();
  for (const line of thing.lines ?? []) await say(withAnimal(line));
  if (thing.sign) { G.flags[thing.sign] = true; return save(); } // 聊過就算簽名了（data/missions.js）
  if (thing.shop) return shopMenu();
  if (thing.action === 'reset') { resetRocks(); sfx('drop'); return say('轟隆轟隆……石頭都滾回原位了。'); }
  if (thing.action === 'ranch') return ranchMenu();
  if (thing.action === 'auction') return auctionTalk();
  if (thing.action === 'secret') return SAVE_LOCK.on ? say('你已經在暗門裡面了。') : secretDoor();
  if (!thing.heal) return;
  const rest = thing.heal === true ? BENTO : thing.heal; // 景點的休息處有自己的說法
  show(rest.ask);
  if ((await menu([rest.yes, '不用了'], { x: 180, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) !== 0) return say(rest.bye);
  healAll();
  const laid = layBalls();
  G.respawn = { ...G.pos };
  if (!SAVE_LOCK.on) G.flags.RESTED = true;
  save();
  jingle('rest');
  await say(rest.done);
  await say('隊伍的體力和招式次數全部回滿了！');
  if (laid) await say(`九層塔咯咯叫了兩聲，下了 ${laid} 顆寶貝球。`);
}

/** 景點的紀念章：蓋下去就記著。小獎勵和集滿的大獎由任務發（quests.js） */
async function stampTalk() {
  const { name, line } = MAPS[G.pos.map].trip.stamp, flag = `STAMP:${G.pos.map}`, book = () => `紀念章冊：${stampCount()}/${TRIP_IDS.length}`;
  if (G.flags[flag]) return say(`「${name}」的紀念章，已經蓋過了。\n${book()}`);
  G.flags[flag] = true;
  save();
  sfx('clank');
  await say(`★ 蓋下了「${name}」的紀念章！\n${book()}`);
  await say(withAnimal(line));
  if (stampCount() < TRIP_IDS.length) return;
  jingle('badge');
  await playStory(ALBUM_FULL, '紀念章冊');
  scene = 'world';
}

// ───────── 救援劇情（文字在 data/rescues.js，規則在 rescue.js）─────────
/** 覺醒的人類正在煮牲畜：看劇情 → 打一場 → 他說出真相 → 牲畜住進養殖場 */
async function rescueTalk(r) {
  const title = `救援　${r.kind}「${r.name}」`;
  if (!G.flags[`MET:${r.id}`]) {
    music('boss');
    await playStory(r.before.map((t) => [`COOK_${r.id}`, t]), title);
    G.flags[`MET:${r.id}`] = true;
    save();
    scene = 'world';
  }
  if (!teamInds().some((ind) => hpOf(ind)[0] > 0)) return say('你的隊伍都倒下了，先去便當店休息吧。');
  show(`要把${r.name}救出來嗎？`);
  if ((await menu(['救牠', '等一下'], { x: 180, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) !== 0) return say('湯還沒滾。準備好再來吧。');
  if ((await trainerBattle(rescueTrainer(r, HUMANS[r.who].name))) !== true) return; // 打輸了：回到休息的地方，下次再來
  music('ranch');
  await playStory(r.truth.map((t) => [`TRUTH_${r.id}`, t]), title);
  jingle('capture');
  await playStory([r.join, r.perk].map((t) => ['RANCH', t, [[r.pet, W / 2, 4.4]]]), title);
  scene = 'world';
}

/** 打到一半的劇情：他的體力掉到某個程度時各發生一次 */
async function rescueScene(r, played) {
  const e = active(B.st, 1);
  for (const m of r.mid) {
    if (played.has(m) || e.hp / e.stats.hp > m.hp) continue;
    played.add(m);
    for (const [i, line] of m.lines.entries()) {
      if (m.drop && i === m.lines.length - 1) {
        e.stages[m.drop] = Math.max(-2, e.stages[m.drop] - 1);
        sfx('clank');
        tween(420, (k) => { B.shake = 7 * (1 - k); if (m.kick) B.pet.over = ease(k); });
      }
      await say(withAnimal(line));
    }
  }
}

/** 養殖場的圓桌：五隻到齊、打完四大天王之後開飯，最後選一個結局。看過了還可以再坐一次 */
async function tableTalk() {
  if (!tableReady()) {
    const n = RESCUES.filter((r) => saved(r.id)).length;
    await say('一張鋪著紅布的大圓桌。\n主位，空著……誰也不敢坐下去。');
    return say(allSaved() ? '大家都到齊了，紅著眼眶看著你：\n「打完最後一場……要回來吃飯！」' : `桌邊坐了 ${n} 隻，還空著 ${RESCUES.length - n} 個位子。\n外面，還有牲畜哭著等你去救！`);
  }
  const title = '晚餐';
  music('ranch');
  await playStory(TABLE.before, title);
  STORY = { img: battleBg('END_TABLE'), prev: null, t0: performance.now(), title };
  show('主位空著。要怎麼做？');
  const i = await menu(TABLE.choices.map((c) => c.pick), { x: 196, y: TALK.y - 94, w: 180, h: 88, rowH: 32 }, { cancel: false });
  const end = TABLE.choices[i], hero = i === 0 ? [[`${G.animal.species}_UP`, W / 2, 3.5, { feet: 160, back: 135 }]] : [];
  await playStory([...end.pages, [end.pages[0][0], TABLE.last]].map(([art, t]) => [art, t, hero]), title);
  G.flags.TABLE = G.flags[`END:${i}`] = true;
  save();
  jingle('badge');
  inStory(end.pages[0][0], title); // 畫面留在結局那張圖
  await say(`★ 結局 ${i + 1}／${TABLE.choices.length}「${end.name}」 ★`);
  if (!TABLE.choices.every((_, k) => G.flags[`END:${k}`])) await say('（再到圓桌坐一次，可以看另一個結局。）');
  STORY = null;
  scene = 'world';
}

// ───────── 101 層挑戰（規則在 tower.js，畫面在 tower-screen.js，文字在 data/tower.js）─────────
/** 台北101 的電梯：選從哪一層出發 */
async function towerTalk() {
  if (!liftOpen()) { for (const line of LOCKED) await say(line); return; }
  const rules = async () => { for (const line of RULES) await say(line); };
  if (!G.flags.TOWER_RULES) {
    await say('★ 101 層挑戰 ★\n電梯的燈亮了，可以一路坐到最上面。');
    await rules();
    G.flags.TOWER_RULES = true;
    save();
  }
  const from = starts(), items = [...from.map((f) => `從第 ${f} 層出發`), '看規則', '不搭了'], rows = Math.min(5, items.length);
  for (;;) {
    show(`要搭電梯嗎？\n最高紀錄：第 ${G.tower} 層`);
    const i = await menu(items, { x: 176, y: TALK.y - 28 - rows * 30, w: 208, h: 28 + rows * 30, rowH: 30, rows });
    if (from[i]) return climb(from[i]);
    if (items[i] !== '看規則') return;
    await rules();
  }
}

const prizeText = (p) => [...p.items.map(([id, n]) => `${ITEMS[id].name} ×${n}`), `${p.money} 元`].join('、');

/** 一層打一場。體力和招式次數一路帶著走，打贏天王才補滿；打輸或離開就回到一樓 */
async function climb(floor) {
  healAll();
  save();
  clearText();
  scene = 'lift';
  music('tower');
  enterLift(1);
  show('大家的體力都補滿了。\n電梯開始往上……');
  await rideTo(floor);
  for (;;) {
    const top = floor >= TOP, guard = top ? null : guardOf(floor);
    const msg = `第 ${floor} 層到了。\n${top ? '這是最上面。' : guard.boss ? '天王在門外！' : '準備好了嗎？'}`;
    for (;;) { // 電梯裡：整理好了再開門
      scene = 'lift';
      refreshLift();
      const act = await liftMenu(msg, ['開門', '隊伍', '背包', '離開']);
      if (act === 0) break;
      if (act === 1) await teamScreen({ lock: true });
      if (act === 2) await fieldBag('lift');
      if (act !== 3) continue;
      show(`要離開嗎？\n下次可以從第 ${starts()[0]} 層出發。`);
      if ((await menu(['繼續挑戰', '離開'], { x: 212, y: TALK.y - 88, w: 172, h: 88, rowH: 30 })) !== 1) continue;
      healAll();
      save();
      scene = 'world';
      return;
    }

    await openLift(guard?.sprite);
    if (top) await playStory(topPages(TOP_STORY.before), TOP_STORY.name);
    else {
      const seen = `FLOOR:${zoneIndex(floor)}`;
      if (!G.flags[seen]) await say(zoneOf(floor).hello);
      G.flags[seen] = true;
      await say(`${guard.name}：「${guard.line}」`);
      clearText();
      await walkOut();
    }
    const down = new Set(teamInds().filter((x) => x.hp === 0).map((x) => x.uid)); // 上來之前就倒下的不算
    const won = await trainerBattle({
      lift: { bg: floorBg(floor), ghost: top }, boss: top || guard.boss, name: top ? `玻璃裡的${nameOf(G.animal)}` : guard.name, sprite: guard?.sprite,
      foes: top ? mirrorTeam(teamInds()) : guardTeam(guard, power()), win: top ? TOP_STORY.win : null,
    });
    if (won !== true) return;
    const clean = B.st.sides[0].team.every((f) => f.hp > 0 || down.has(f.uid)), next = nextFloor(floor, clean);
    const prize = recordWin(floor);
    if (prize) healAll();
    save();
    if (top) return topOfTower(prize);

    clearText();
    scene = 'lift';
    music('tower');
    await backToLift(floor);
    if (prize) {
      jingle('badge');
      await say(`★ 打贏第 ${floor} 層的天王！\n得到${prizeText(prize)}`);
      if (!G.flags.PREMIUM_TIP) await say('特級飼料：打開背包拿給人類吃，\n強化 +1，能力全部變強。');
      G.flags.PREMIUM_TIP = true;
      await say(`大家的體力補滿了。\n下次可以從第 ${next} 層出發！`);
    }
    show(next > floor + 1 ? `沒有人倒下！\n電梯直接到第 ${next} 層。` : `電梯往上到第 ${next} 層。`);
    await rideTo(next);
    floor = next;
  }
}

/** 頂樓的劇情，加上自己的背影和玻璃裡的倒影；換到樓頂的畫面時只有背影 */
const topPages = (pages) => pages.map(([art, t], i) => [art, t, art !== 'FLOOR_TOP' ? [[`${G.animal.species}_UP`, W / 2, 4]]
  : i ? [[G.animal.species, 226, 3, { ghost: 0.5, feet: 150 }], [`${G.animal.species}_UP`, 140, 4.2]] : [[`${G.animal.species}_UP`, 140, 4.2]]]);

/** 打贏玻璃裡的自己 */
async function topOfTower(prize) {
  if (prize.first) {
    music('champion');
    await playStory(topPages(TOP_STORY.after), TOP_STORY.name);
    G.flags[`BADGE:${TOP_STORY.badge}`] = true;
    save();
  }
  scene = 'world';
  jingle('badge');
  await say(`★ 登上第 ${TOP} 層！ ★\n得到${prizeText(prize)}`);
  if (prize.first) await showBadge(badgeOf(TOP_STORY.badge), () => say(`★ 得到了「${TOP_STORY.badge}」！ ★`));
}

/** 用方向鍵輸入數字（不用叫出手機鍵盤）：◀▶ 換位數、▲▼ 改數字、A 確定、B 取消 */
async function pickNumber(label, len) {
  const d = Array(len).fill(0);
  let pos = 0;
  for (;;) {
    show(`${label}：${d.map((x, i) => (i === pos ? `【${x}】` : ` ${x} `)).join('')} 元\n◀▶ 換位數　▲▼ 改數字　A 確定`);
    const k = await waitKey(['LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'B']);
    if (k === 'B') { clearText(); return null; }
    if (k === 'A') { clearText(); sfx('blip'); return Number(d.join('')); }
    if (k === 'LEFT' || k === 'RIGHT') pos = (pos + (k === 'LEFT' ? len - 1 : 1)) % len;
    else d[pos] = (d[pos] + (k === 'UP' ? 1 : 9)) % 10;
    sfx('move');
  }
}

// ───────── 能力畫面：身體素質、經驗值、招式 ─────────
let STATS = null; // { ind, page, next, many, main }

/** 有哪幾頁：能力 → 招式說明 → 另外存著的招（4 招一頁）→ 進化（家畜沒有這一頁） */
function statsPages(ind) {
  const stock = ind.stock ?? [], more = [];
  for (let i = 0; i < stock.length; i += 4) more.push({ kind: 'stock', label: `另外存的 ${stock.length} 招`, moves: stock.slice(i, i + 4) });
  return [{ kind: 'stats', label: '看能力' }, { kind: 'moves', label: '招式說明', moves: ind.moves }, ...more, ...(ind.kind === 'human' ? [{ kind: 'evolve', label: '能不能進化' }] : [])];
}

/**
 * A 換頁，B 返回；回傳最後看的是 list 的第幾隻。
 * list：從清單打開的，▲▼ 直接看上一隻、下一隻；main：正在選要餵什麼給牠，牠還不會的招標成綠色（可以傳承）
 */
async function statsScreen(ind, { start = 'stats', list = [ind], main } = {}) {
  let at = list.indexOf(ind), pages = statsPages(ind), page = pages.findIndex((p) => p.kind === start);
  const many = list.length > 1;
  scene = 'stats';
  clearText();
  resetEvolve();
  for (;;) {
    STATS = { ind: list[at], page: pages[page], next: pages[(page + 1) % pages.length].label, many, main };
    const k = await waitKey(many ? ['A', 'B', 'UP', 'DOWN'] : ['A', 'B']);
    if (k === 'B') break;
    sfx(k === 'A' ? 'blip' : 'move');
    if (k === 'A') { page = (page + 1) % pages.length; continue; }
    const { kind } = pages[page];
    at = (at + (k === 'UP' ? list.length - 1 : 1)) % list.length;
    pages = statsPages(list[at]);
    page = pages.findIndex((p) => p.kind === kind); // 換人時停在同一頁
    if (page < 0) page = 1;
  }
  STATS = null;
  return at;
}

/** 招式說明：上面寫是誰的招，下面一招兩行（名稱、屬性、威力、命中、PP，再一行白話） */
function drawMovePage(ind, f, { kind, moves }, main) {
  ctx.fillStyle = C.grass;
  ctx.beginPath(); ctx.roundRect(14, 12, 60, 60, 6); ctx.fill();
  sprite(ind.species, 16, 14, 2);
  text(f.name, 84, 14);
  text(`Lv.${ind.level}`, W - 18, 14, C.ink, FONT, 'right');
  if (f.element) {
    chip(ELEMENT_NAMES[f.element], 88 + textWidth(f.name), 13, ELEMENT_COL[f.element]);
    const g = gradeOf(ind.gradeId);
    text(g.name, 84, 34, GRADE_COL[g.id]);
    text(matchup(f.element), 160, 34, C.soft);
  }
  const known = main && knownMoves(main), fresh = (m) => main && !known.includes(m);
  const [line, col] = !main ? [kind === 'stock' ? '另外存著的招式' : '帶上場的招式', C.soft]
    : moves.some(fresh) ? ['綠色的招，可以傳 1 招給主體', C.good] : ['這些招，主體都會了', C.soft];
  text(line, 84, 54, col);
  moves.forEach((m, i) => {
    const y = 80 + i * 46;
    ctx.fillStyle = C.line; ctx.fillRect(14, y - 4, W - 28, 1);
    text(MOVES[m].name, 18, y + 1, fresh(m) ? C.good : C.ink);
    drawMoveInfo(m, 136, y, W - 154, { pp: kind === 'moves' ? f.pp[i] : undefined, left: 18 });
  });
}

function drawStats() {
  const { ind, page, next, many, main } = STATS;
  const f = makeFighter(ind, 0, 0);
  const [hp, max] = hpOf(ind);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  box(0, 0, W, H);
  text(`${many ? '▲▼ 換人　' : ''}A ${next}　B 返回`, W - 18, 262, C.soft, FONT, 'right');
  const w = textWidth(`A ${next}`);
  hot(W - 74, 250, 74, 38, 'B'); // 下面這行字也可以直接點
  hot(W - 82 - w, 250, w + 8, 38, 'A');
  if (page.kind === 'evolve') return drawEvolve(ind);
  if (page.moves) return drawMovePage(ind, f, page, main);
  ctx.fillStyle = C.grass;
  ctx.beginPath(); ctx.roundRect(14, 14, 120, 120, 6); ctx.fill();
  sprite(ind.species, 18, 18 + Math.min(6, hatOver(ind.species, ind.wear) / 3), 4); // 高帽子才不會頂到畫面外
  if (ind.kind === 'human') starTag(starsOf(ind.species), 18, 111);
  text(f.name, 14, 142);
  text(`Lv.${ind.level}`, 14, 166);
  if (f.element) {
    chip(ELEMENT_NAMES[f.element], 76, 167, ELEMENT_COL[f.element]);
    text(matchup(f.element), 70, 190, C.soft);
  }
  if (ind.kind === 'human') { const g = gradeOf(ind.gradeId); text(g.name, 14, 190, GRADE_COL[g.id]); }
  // 經驗值
  const need = expToNext(ind.level);
  text('經驗值', 14, 216, C.soft);
  ctx.fillStyle = C.line; ctx.fillRect(14, 240, 120, 6);
  ctx.fillStyle = C.exp; ctx.fillRect(14, 240, Math.round((120 * Math.min(ind.exp, need)) / need), 6);
  text(`${ind.exp}/${need}`, 14, 252, C.ink);
  // 身體素質：條的長度跟「同等級的頂尖數值」比
  const top = calcStats({ hp: 150, atk: 150, def: 150, spd: 150 }, ind.level);
  [['體力', 'hp', `${hp}/${max}`], ['攻擊', 'atk'], ['防禦', 'def'], ['速度', 'spd']].forEach(([label, k, shown], i) => {
    const y = 16 + i * 30;
    text(label, 150, y, C.soft);
    text(shown ?? String(f.stats[k]), W - 18, y, C.ink, FONT, 'right');
    ctx.fillStyle = C.line; ctx.fillRect(196, y + 22, W - 214, 4);
    ctx.fillStyle = k === 'hp' ? C.exp : C.ink;
    ctx.fillRect(196, y + 22, Math.round((W - 214) * Math.min(1, f.stats[k] / top[k])), 4);
  });
  text('招式', 150, 140, C.soft);
  f.moves.forEach((m, i) => {
    const mv = MOVES[m];
    text(mv.name, 150, 162 + i * 24);
    text(`PP ${f.pp[i]}/${mv.pp}`, W - 18, 162 + i * 24, C.soft, FONT, 'right');
  });
}

// ───────── 暗門・測試室（看美術、隨意組隊伍、跟任何人類對戰）─────────
// 入口在廣場左下角。裡面做的事都不會存檔，出來就恢復原本進度。
const SECRET_ANSWER = 81000; // 公道價八萬一
let SECRET = null; // { ids }：瀏覽人類清單時，右邊顯示目前選到的那隻

async function secretDoor() {
  await say('門上刻著一行字：「我跟你講，公道價是多少？」');
  const n = await pickNumber('公道價', 5);
  if (n === null) return;
  if (n !== SECRET_ANSWER) return say('門動也不動。暗號好像不對。');
  sfx('caught');
  await say('喀啦——暗門打開了！裡面是一間測試室。');
  save();
  const backup = JSON.stringify(G);
  SAVE_LOCK.on = true;
  try {
    await secretRoom();
  } finally {
    SAVE_LOCK.on = false;
    Object.assign(G, JSON.parse(backup));
    placeAt(G.pos);
    SECRET = null;
  }
  scene = 'world';
  await say('你走出暗門。剛才在裡面發生的事，就像一場夢。');
}

async function secretRoom() {
  for (;;) {
    scene = 'secret';
    SECRET = null;
    show('測試室：在這裡做的事都不會存檔。', 220);
    const items = ['地圖參觀', '人類一覽', '招式特效', '隊伍', '換家畜', '全員回滿', '離開'];
    const i = await menu(items, { x: 224, y: 0, w: 160, h: 192, rowH: 25 });
    clearText();
    if (i < 0 || items[i] === '離開') return;
    if (items[i] === '地圖參觀') await secretTour();
    if (items[i] === '人類一覽') await secretHumans();
    if (items[i] === '招式特效') await secretFx();
    if (items[i] === '換家畜') await secretAnimal();
    if (items[i] === '隊伍') await teamScreen();
    if (items[i] === '全員回滿') { healAll(); await say('隊伍的體力和招式次數全部回滿了！'); }
  }
}

let lastLevel = 5;
/** 自由選等級 1～100：◀▶ 加減 1、▲▼ 加減 10 */
const pickLevel = async () => {
  for (;;) {
    show(`等級：Lv.${lastLevel}\n◀▶ 加減 1　▲▼ 加減 10　A 決定`);
    const k = await waitKey(['LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'B']);
    if (k === 'B') { clearText(); return null; }
    if (k === 'A') { clearText(); sfx('blip'); return lastLevel; }
    lastLevel = Math.min(100, Math.max(1, lastLevel + { LEFT: -1, RIGHT: 1, UP: 10, DOWN: -10 }[k]));
    sfx('move');
  }
};
const pickGrade = async () => {
  const i = await menu(GRADES.map((g) => g.name), { x: 224, y: 40, w: 160, h: 130, rowH: 34 });
  return i < 0 ? null : GRADES[i].id;
};

// 地圖參觀：[地圖代號, 建議等級, 到這張圖時應該有的徽章數]
const TOUR = [
  ['TPE_PLAZA', 5, 0], ['TPE_HALL', 8, 0], ['TPE_PLATFORM', 12, 0], ['RANCH', 12, 0], ['TRAIN_GYM', 14, 0],
  ['NIGHT_MARKET', 18, 1], ['HARBOR', 24, 2], ['GORGE', 30, 3], ['TOWER101', 35, 4],
  ...TRIP_IDS.map((id, i) => [id, [12, 18, 24, 30, 35][i >> 1], i >> 1]), // 景點大地圖，一關兩個
];
const TOUR_BADGES = BADGES.slice(0, 4).map((b) => b.name);

/** 挑主角、等級、夥伴和地圖，直接走進去看。一樣不會存檔 */
async function secretTour() {
  scene = 'secret';
  show('要到哪一張地圖？');
  const m = await menu(TOUR.map(([id, lv]) => `${MAPS[id].name}　Lv.${lv}`), LIST_BOX);
  if (m < 0) return;
  const [id, lv, badges] = TOUR[m];

  show('用哪一隻主角？');
  const a = await menu(ANIMAL_ORDER.map((k) => ANIMALS[k].name), LIST_BOX, { start: Math.max(0, ANIMAL_ORDER.indexOf(G.animal.species)) });
  if (a < 0) return;
  lastLevel = lv;
  const level = await pickLevel(); // 預設是這張圖的建議等級
  if (!level) return;
  G.animal = createIndividual('animal', ANIMAL_ORDER[a], level);

  show('帶哪些人類夥伴？');
  const p = await menu([`自己挑（最多 ${TEAM_HUMANS} 隻）`, '用目前的隊伍', '只帶主角'], { x: 0, y: 0, w: W, h: 192, rowH: 34, panel: 96 });
  if (p < 0) return;
  if (p === 2) G.team = [];
  if (p === 1) for (const h of teamInds()) if (h.kind === 'human') h.level = level;
  if (p === 0) {
    const ids = Object.keys(HUMANS).sort((q, r) => HUMANS[q].no - HUMANS[r].no);
    const picked = [];
    let start = 0;
    while (picked.length < TEAM_HUMANS) {
      show(`選第 ${picked.length + 1} 隻夥伴（B：選好了）`);
      const i = await menu(ids.map((k) => `${picked.includes(k) ? '✔ ' : ''}${HUMANS[k].name}`), LIST_BOX, { start });
      if (i < 0) break;
      start = i;
      if (!picked.includes(ids[i])) picked.push(ids[i]);
    }
    const team = picked.map((k) => createIndividual('human', k, level, 'CHOICE', { no: G.nextNo++ }));
    G.humans.push(...team);
    G.team = team.map((h) => h.uid);
  }

  show('路上的訓練家和天王要怎麼辦？');
  const t = await menu(['全部讓路（自由逛）', '照常擋路（可以打打看）'], { x: 0, y: 0, w: W, h: 192, rowH: 34, panel: 96 });
  if (t < 0) return;
  G.flags = {};
  TOUR_BADGES.slice(0, t === 0 ? TOUR_BADGES.length : badges).forEach((b) => (G.flags[`BADGE:${b}`] = true));
  if (t === 0) for (const map of Object.values(MAPS)) for (const n of map.npcs ?? []) if (n.trainer) G.flags[n.trainer.id] = true;
  for (const k of [...Object.keys(SKILLS).map((s) => `SKILL:${s}`), ...Object.keys(MAPS).map((s) => `SEEN:${s}`)]) G.flags[k] = true; // 能力全會、哪裡都能飛
  G.animalSlot = ALWAYS_LAST;
  G.money = 99999;
  G.bag = Object.fromEntries(Object.keys(ITEMS).map((k) => [k, 20]));
  G.repel = 0;
  healAll();
  const [x, y, dir] = LANDING[id], pos = { map: id, x, y, dir };
  G.respawn = { ...pos };
  scene = 'world';
  await appear(pos);
  await say('出發！路上按 B 可以回測試室。這裡做的事都不會存檔。');

  for (;;) {
    scene = 'world';
    clearText();
    music(mapSong());
    await arrive();
    const ev = await explore();
    if (ev.type === 'encounter') await wildBattle(ev.area);
    else if (ev.type === 'notice') await say(ev.text);
    else if (ev.type === 'talk') await talk(ev.thing);
    else if (ev.type === 'menu') {
      const items = ['繼續逛', '地圖', '隊伍', '背包', '回測試室'];
      const i = await menu(items, { x: 176, y: 0, w: 144, h: 170, rowH: 30 });
      if (items[i] === '地圖') await openMap();
      if (items[i] === '隊伍') await teamScreen();
      if (items[i] === '背包') await fieldBag();
      if (items[i] === '回測試室') break;
    }
  }
  healAll();
  music('town');
}

async function secretHumans() {
  const ids = Object.keys(HUMANS).sort((a, b) => HUMANS[a].no - HUMANS[b].no);
  let start = 0;
  for (;;) {
    scene = 'secret';
    SECRET = { ids };
    const i = await menu(ids.map((id) => `${pad3(HUMANS[id].no)} ${HUMANS[id].name}`), { x: 0, y: 0, w: 200, h: H, rowH: 32, rows: 8 }, { start });
    if (i < 0) return;
    start = i;
    const id = ids[i];
    const act = await menu(['跟他對戰', '加入隊伍', '返回'], { x: 224, y: 120, w: 160, h: 130, rowH: 34 });
    if (act < 0 || act === 2) continue;
    const gradeId = await pickGrade();
    if (!gradeId) continue;
    const level = await pickLevel();
    if (!level) continue;
    if (act === 0) {
      SECRET = null;
      await wildBattle(null, { species: id, level, gradeId });
    } else {
      const h = createIndividual('human', id, level, gradeId, { no: G.nextNo++ });
      G.humans.push(h);
      G.team = [h.uid, ...G.team].slice(0, TEAM_HUMANS);
      await say(`${HUMANS[id].name}（${gradeOf(gradeId).name} Lv.${level}）加入隊伍了！`);
    }
  }
}

/** 招式特效一覽：挑一招，由會這招的人先對敵人放一次，再換對方放一次 */
async function secretFx() {
  const ids = Object.keys(MOVES), all = [...Object.entries(HUMANS).map((e) => ['human', ...e]), ...Object.entries(ANIMALS).map((e) => ['animal', ...e])];
  const knows = (sp, id) => [...sp.moves, ...(sp.learnset ?? []).map((e) => e.move), ...(sp.evolveMoves ?? []), ...(sp.tms ?? [])].includes(id);
  const owner = (id) => {
    const [kind, species] = all.find(([, , sp]) => knows(sp, id)) ?? all[0]; // 找一個本來就會這招的來示範
    return createIndividual(kind, species, 30);
  };
  let start = 0;
  for (;;) {
    scene = 'secret';
    SECRET = null;
    const i = await menu(ids.map((id) => MOVES[id].name), { x: 0, y: 0, w: 200, h: H, rowH: 32, rows: 8 }, { start });
    if (i < 0) return;
    start = i;
    const id = ids[i], m = MOVES[id], user = owner(id), foe = createIndividual('human', user.species === 'THING' ? 'ACE' : 'THING', 30);
    for (const s of [0, 1]) {
      const st = createBattle({ mode: 'wild', seed: 1, teams: s ? [[foe], [user]] : [[user], [foe]] });
      startBattleView(st, 0);
      for (const v of B.view) Object.assign(v, { x: 0, info: true });
      const max = active(st, 1 - s).stats.hp, hits = m.kind === 'status' ? 0 : m.hits ? 3 : 1;
      await play([
        { t: 'text', text: `${user.species === foe.species ? '' : nameOf(user)}使出了${m.name}！` }, { t: 'lunge', side: s, move: id, miss: false },
        ...Array.from({ length: hits }, (_, n) => ({ t: 'hit', side: 1 - s, hp: Math.round(max * (1 - 0.2 * (n + 1))), mult: 1, n })),
      ]);
      await sleep(350);
    }
    endCast();
    clearText();
  }
}

async function secretAnimal() {
  const i = await menu(ANIMAL_ORDER.map((a) => ANIMALS[a].name), { x: 224, y: 40, w: 160, h: 198, rowH: 34 });
  if (i < 0) return;
  const level = await pickLevel();
  if (!level) return;
  G.animal = createIndividual('animal', ANIMAL_ORDER[i], level);
  await say(`換成 ${ANIMALS[ANIMAL_ORDER[i]].name} Lv.${level} 了。`);
}

function drawSecret(now) {
  ctx.fillStyle = '#2a2040';
  ctx.fillRect(0, 0, W, H);
  if (SECRET?.ids && UI.menu) {
    // 人類一覽：右邊放大顯示目前選到的那隻
    const id = SECRET.ids[UI.menu.index];
    const h = id && HUMANS[id];
    if (h) {
      ctx.fillStyle = '#4a3c6a';
      ctx.beginPath(); ctx.ellipse(292, 150, 70, 12, 0, 0, Math.PI * 2); ctx.fill();
      sprite(id, 236, 38, 4);
      text(h.name, 292, 166, '#f6f4ea', FONT, 'center');
      chip(`${ELEMENT_NAMES[h.element]}屬性`, 262, 190, ELEMENT_COL[h.element]);
      text(ART.includes(id) ? '正式美術' : '暫時版', 292, 220, ART.includes(id) ? '#f8d040' : C.soft, FONT, 'center');
    }
  } else {
    text('暗門・測試室', 18, 14, '#f6f4ea');
    const team = teamInds();
    team.forEach((ind, i) => sprite(ind.species, 8 + i * 35, 120, i ? 1.5 : 2));
    team.forEach((ind, i) => text(`Lv${ind.level}`, 8 + i * 35, 168, C.soft));
  }
  if (UI.text) talkBox();
  drawMenu();
}

// ───────── 人類養殖場：合成強化、出貨 ─────────
const LIST_BOX = { x: 0, y: 0, w: W, h: 192, rowH: 32, rows: 5, panel: 96 };
const shortLabel = (h) => `${nameOf(h)} ${gradeOf(h.gradeId).name} Lv${h.level}`;

const elementOf = (h) => HUMANS[h.species].element;

/** 手機直著拿時，清單上面空著一大塊：把這幾隻放大站成一排，最後一隻是游標指到的 */
function drawAbove(row) {
  const room = -CLEAR.t - 34, n = row.length, k = Math.min(2, room / 112, (W - 24 * (n - 1)) / (112 * n));
  if (k < 0.8) return;
  const w = 112 * k, step = w + 24, now = performance.now();
  row.forEach((ind, i) => {
    const x = W / 2 + (i - (n - 1) / 2) * step, last = i === n - 1;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(x, -13, w * 0.36, 6 * k, 0, 0, Math.PI * 2); ctx.fill();
    sprite(ind.species, x - w / 2, -12 - w - (last ? Math.abs(Math.sin(now / 420)) * 4 : 0), 4 * k, { smooth: true });
    if (!last) text('＋', x + step / 2, -20 - w / 2, '#f8d040', FONT, 'center');
  });
}

/**
 * 從養殖場的人類裡選一隻；沒有符合的就回傳 null。
 * 每一列右邊標屬性，下面的文字框說明游標指到的那隻：屬性、剋誰、怕誰。按 ▶（或點右下角的按鈕）看牠的招式。
 * main：正在合成的主體，右邊會標出牠的屬性；note(h)：再多一行說明 [文字, 顏色]
 * mats：已經選好的材料，直著拿手機時跟主體一起站在上面
 * back：按 B 會怎樣，寫成按鈕放在左下角（點它就等於按 B）；[文字, true] 是「選好了」這種要往下走的，畫成醒目的顏色
 */
async function pickHuman(prompt, list, { label = shortLabel, main, mats = [], note, back = 'B 返回' } = {}) {
  if (!list.length) return null;
  show(prompt);
  const i = await menu(list.map(label), {
    ...LIST_BOX, rowH: 30, // 排密一點，下面才放得下按鈕
    side: async (M) => {
      const back = scene, said = UI.text;
      M.index = await statsScreen(list[M.index], { start: 'moves', list, main });
      M.top = Math.max(M.index - M.rows + 1, Math.min(M.top, M.index));
      scene = back;
      UI.text = said;
    },
    extra: (idx) => {
      drawAbove([main, ...mats, list[idx]].filter(Boolean));
      button('▶ 看招式', 356, 160, 'RIGHT');
      const [word, go] = [back].flat();
      button(word, 0, 160, 'B', { left: 18, col: go ? GO : C.soft });
      const { top, rows, rowH } = UI.menu, el = elementOf(list[idx]), y = 233;
      list.slice(top, top + rows).forEach((h, k) => chip(ELEMENT_NAMES[elementOf(h)], 332, 14 + k * rowH, ELEMENT_COL[elementOf(h)]));
      let x = TEXT_X + chip(`${ELEMENT_NAMES[el]}屬性`, TEXT_X, y, ELEMENT_COL[el]) + 10;
      for (const [word, e] of [['剋', beats(el)], ['怕', fears(el)]]) {
        text(word, x, y + 1);
        x += 20 + chip(ELEMENT_NAMES[e], x + 20, y, ELEMENT_COL[e]) + 10;
      }
      if (main) {
        text('主體', 296, y + 1, C.soft);
        chip(ELEMENT_NAMES[elementOf(main)], 332, y, ELEMENT_COL[elementOf(main)]);
      }
      if (note) { const [s, col] = note(list[idx]); text(s, TEXT_X, 257, col); }
    },
  });
  return i < 0 ? null : list[i];
}

/** 「就這樣決定」的按鈕顏色，跟下面的 B 鍵同色 */
const GO = '#c23a62';

/** 材料的說明：餵牠會怎樣 */
function feedNote(main, mats, h) {
  const { kind, boost, exp, block } = feedEffect(main, mats, h);
  if (block) return [block, C.hpR];
  const who = { recipe: '★ 餵他會進化', same: '跟主體同一種', element: '跟主體同屬性', other: '跟主體不同屬性' }[kind];
  return [`${who}：${boost ? `強化 +${boost}　` : '只加'}經驗 +${exp}`, kind === 'recipe' ? C.win : boost ? '#3c7a3c' : C.soft];
}

function removeHumans(uids) {
  G.humans = G.humans.filter((h) => !uids.includes(h.uid));
  G.team = G.team.filter((u) => !uids.includes(u));
}

async function ranchMenu() {
  if (!SAVE_LOCK.on) G.flags.RANCHED = true;
  for (;;) {
    music('ranch');
    scene = 'world';
    show(`錢包：${G.money} 元`, 140);
    const opts = ['合成', '出貨', '查看人類', '隊伍', '升級', '離開'], pick1 = opts[await menu(opts, { x: 160, y: TALK.y - 194, w: 160, h: 194, rowH: 28 })];
    clearText();
    if (!pick1 || pick1 === '離開') return;
    if (!G.humans.length && !['隊伍', '升級'].includes(pick1)) {
      await say('養殖場裡還沒有人類。先去抓一些回來吧。');
      continue;
    }
    if (pick1 === '合成' && (await synthMenu())) return; // 用雷達去找材料：直接回到地圖
    if (pick1 === '出貨') await shipMenu();
    if (pick1 === '查看人類') await herdScreen();
    if (pick1 === '隊伍') await teamScreen();
    if (pick1 === '升級') await upgradeMenu();
  }
}

/** 養殖場升級：買了就永遠有效 */
async function upgradeMenu() {
  for (let at = 0; ;) {
    scene = 'ranch';
    show(`要幫養殖場添購什麼？\n錢包：${G.money} 元`);
    at = await menu(UPGRADES.map((u) => u.name), { ...LIST_BOX, extra: (i) => {
      const u = UPGRADES[i], has = upgraded(u.id), X = 190, w = W - X - 20;
      text(u.name, X, 20, '#3c7a3c');
      text(has ? '✔ 裝好了' : `${u.price} 元`, X, 44, has ? C.good : G.money < u.price ? C.hpR : C.ink);
      wrap(u.effect, w).forEach((l, k) => text(l, X, 74 + k * 21, C.soft));
    } }, { start: at });
    if (at < 0) return clearText();
    const u = UPGRADES[at];
    if (upgraded(u.id)) { await say(u.story); continue; }
    if (G.money < u.price) { await say('錢不夠。去打天王，或者多出貨幾隻吧。'); continue; }
    show(`${u.name}要 ${u.price} 元。\n要裝嗎？`);
    if ((await menu(['裝', '再想想'], { x: 180, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) !== 0) continue;
    G.money -= u.price;
    G.flags[`UP:${u.id}`] = true;
    save();
    jingle('levelup');
    await say(`養殖場裝好了「${u.name}」！\n${u.effect.length <= 21 ? u.effect : '從今天起，永遠有效。'}`);
    await say(u.story);
  }
}

/** 人類拍賣場：一次拍一隻，喊價喊到沒有人跟就是你的 */
async function auctionTalk() {
  if (!G.flags['MET:AUCTION']) for (const line of AUCTION_INTRO) await say(line);
  G.flags['MET:AUCTION'] = true;
  const lot = currentLot();
  save();
  if (!lot) return say(`狐狸拍賣官：「下一批還在卸貨。\n再打個 ${lotWait()} 場，就差不多了。」`);
  show('狐狸拍賣官：「剛好有一隻要上台。\n要進來看看嗎？」');
  if ((await menu(['進場', '不用了'], { x: 200, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) !== 0) return clearText();
  const { name } = HUMANS[lot.species], of = (list) => pick(list);
  await Promise.race([needArt('AUCTION'), sleep(2500)]);
  inStory('AUCTION', '人類拍賣場');
  STORY.cast = [[lot.species, 252, 3.6]];
  let price = lot.price, by = null; // by：現在最高價是誰喊的（null 還沒有人喊）
  STORY.tag = () => [`${price} 元`, by === null ? '起標價' : BIDDERS[by].name];
  try {
    markSeen(lot.species);
    await say(PITCH[lot.pitch]);
    await say(`${boostedName(name, lot.boost)}　${gradeOf(lot.gradeId).name}\n${ELEMENT_NAMES[HUMANS[lot.species].element]}屬性。起標價 ${price} 元！`);
    for (;;) {
      const low = by === null ? price : price + step(price), high = bold(low);
      show(`錢包 ${G.money} 元。\n${by === null ? '要喊價嗎？' : `${BIDDERS[by].name}喊到 ${price} 元了。`}`);
      const i = await menu([`喊 ${low} 元`, `喊 ${high} 元`, by === null ? '先不要' : '放棄'], { x: 8, y: TALK.y - 126, w: 156, h: 118, rowH: 32 });
      if (i < 0 || i === 2) {
        if (by === null) return; // 還沒喊過：下次來還是同一隻
        closeLot();
        save();
        await say(BIDDERS[1 - by].quit);
        return await say(fill(LOST, { who: BIDDERS[by].name }));
      }
      const bid = i ? high : low;
      if (bid > G.money) { await say('狐狸拍賣官看了看你的錢包，\n幫你把牌子輕輕放了下來。'); continue; }
      sfx('clank');
      if (i) await say(BOLD);
      const was = by, r = answer(lot, bid, !!i);
      price = r.price;
      by = r.by;
      if (by >= 0) { await say(`${BIDDERS[by].name}舉牌：${price} 元！\n${of(BIDDERS[by].lines)}`); continue; }
      by = was ?? 0;
      STORY.tag = () => [`${price} 元`, '你'];
      await say(BIDDERS[was ?? (Math.random() < 0.5 ? 0 : 1)].quit);
      jingle('badge');
      G.money -= price;
      const ind = createIndividual('human', lot.species, power(), lot.gradeId, { no: G.nextNo++, boost: lot.boost });
      G.humans.push(ind);
      markCaughtSpecies(ind);
      closeLot();
      save();
      await say(SOLD);
      await showCard(ind, `${nameOf(ind)}送到養殖場了。\n耳標編號 ${pad3(ind.no)}。`);
      return;
    }
  } finally {
    clearText();
    STORY = null;
    scene = 'world';
  }
}

/** 回傳 true 表示要去找材料了，關掉選單 */
async function synthMenu() {
  for (;;) {
    scene = 'ranch';
    show('合成：讓主體吃掉材料，變得更強。');
    const i = await menu(['開始合成', '配方筆記', '怎麼合成？', '返回'], { x: 160, y: TALK.y - 136, w: 160, h: 130, rowH: 26 });
    clearText();
    if (i < 0 || i === 3) return false;
    if (i === 0) await doSynth();
    if (i === 1 && (await recipeBook({ factory: true }))) return true;
    if (i === 2) {
      await say('選 1 隻主體，再選 1～2 隻材料。材料會消失。');
      await say('同一種的材料強化 +2，同屬性 +1。兩隻材料肉質都不輸主體，肉質再升一級。');
      await say('材料的等級會變成主體的經驗值，還可以傳承一招給主體。');
      await say('湊到配方就會進化。進化後的人類很強，野外幾乎遇不到。');
      await say('誰跟誰能合成、缺的去哪裡抓，「配方筆記」都寫好了。');
    }
  }
}

/** 配方筆記。選了缺的人類就打開雷達去找（回傳 true，要回到地圖）；在工廠裡材料齊了，直接開始合成 */
async function recipeBook(opt) {
  scene = 'recipes';
  const r = await recipeScreen(opt);
  if (r?.synth) await doSynth(r.synth);
  return !!r?.find && hunt(r.find);
}

/** 選主體時的說明：這隻能不能進化、還缺誰 */
function evolveNote(h) {
  const list = recipesOf(h.species), ready = list.find((x) => owned(x.partner));
  if (ready) return [`★ 餵他${HUMANS[ready.partner].name}就會進化！`, C.win];
  if (!list.length) return ['餵同屬性的材料強化 +1，同一種 +2', C.soft];
  const id = list[0].partner;
  return [`還缺${callName(id)}，就能進化`, C.radar];
}

/** recipe：從配方筆記直接過來合成，主體和材料只列出這個配方用得到的 */
async function doSynth(recipe = null) {
  scene = 'ranch';
  if (G.humans.length < 2) return say('養殖場裡至少要有 2 隻人類才能合成。');
  const star = (on, h) => `${on ? '★ ' : ''}${shortLabel(h)}`;
  const main = await pickHuman(recipe ? '主體：哪一隻要進化？（耳標、等級留著）' : '主體：要強化哪一隻？（★ 可以進化）', recipe ? G.humans.filter((h) => recipesOf(h.species).some((x) => x.recipe === recipe)) : G.humans,
    { label: (h) => star(recipesOf(h.species).some((x) => owned(x.partner)), h), note: evolveNote });
  if (!main) return;
  const mats = [];
  while (mats.length < MAX_MATERIALS) {
    const pool = G.humans.filter((h) => h.uid !== main.uid && !mats.includes(h) && !isGod(h.species) && (!recipe || mats.length || recipeFor(main, [h]) === recipe));
    if (!pool.length) break;
    const label = (h) => star(recipeFor(main, [h]), h); // 能觸發配方的材料標星號
    const m = await pickHuman(mats.length ? '要再加第 2 隻材料嗎？不加就按 B' : '材料 1：要餵哪一隻給他？（★ 會進化）', pool,
      { label, main, mats, note: (h) => feedNote(main, mats, h), back: mats.length ? ['B 選好了，開始合成', true] : 'B 返回' });
    if (!m) break;
    mats.push(m);
  }
  if (!mats.length) return;
  const why = synthBlock(main, mats);
  if (why) return say(why);
  const plan = synthPlan(main, mats);
  const found = plan.recipe && G.recipes.includes(plan.recipe.id);
  const result = plan.recipe && !found ? '？？？' : HUMANS[plan.species].name;
  await say(`結果：${result}　肉質 ${gradeOf(plan.gradeId).name}　強化 +${plan.boost}　經驗 ${plan.exp}`);
  if (plan.recipe) await say('進化後會多學到新的招式，舊的招式也會留著。');
  if (G.money < plan.fee) return say(`加工費要 ${plan.fee} 元，錢不夠。`);
  show(`加工費 ${plan.fee} 元。材料${mats.map(nameOf).join('、')}會消失。`);
  if ((await menu(['合成', '取消'], { x: 180, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) !== 0) return clearText();

  const from = main.species, eaten = mats.map((m) => m.species);
  G.money -= plan.fee;
  const res = synthesize(main, mats);
  removeHumans(mats.map((m) => m.uid));
  markCaughtSpecies(main);
  const fresh = !!res.recipe && !G.recipes.includes(res.recipe.id);
  if (fresh) G.recipes.push(res.recipe.id);
  save();
  music(null);
  scene = 'synth';
  await playSynth({
    from, to: main.species, mats: eaten, name: HUMANS[main.species].name, gradeId: main.gradeId, boost: plan.boost,
    evolved: !!res.recipe, fresh, onReveal: () => jingle(res.recipe ? 'badge' : 'capture'),
  });
  scene = 'ranch';
  music('ranch');
  for (const mv of res.learn) await learnMove(main, mv); // 進化成新種類，學會牠的招
  if (res.levels.length) {
    jingle('levelup');
    await say(`${nameOf(main)}升到了 Lv.${main.level}！`);
    for (const lv of res.levels) for (const mv of movesLearnedAt('human', main.species, lv)) await learnMove(main, mv);
  }
  // 招式傳承
  const inherit = res.inherit.filter((id) => !knownMoves(main).includes(id));
  if (inherit.length) {
    show('要傳承材料的哪一招？（B：不用）');
    const i = await menu(inherit.map((id) => MOVES[id].name), {
      ...LIST_BOX,
      extra: (idx) => {
        const X = 160, w = W - X - 24;
        text(MOVES[inherit[idx]].name, X, 16, '#3c7a3c');
        drawMoveInfo(inherit[idx], X, 38, w);
        text(`${nameOf(main)}帶上場的招式：`, X, 112, C.soft);
        main.moves.forEach((m, k) => text(MOVES[m].name, X + (k % 2) * 102, 132 + Math.floor(k / 2) * 20, C.soft));
      },
    });
    clearText();
    if (i >= 0) await learnMove(main, inherit[i]);
  }
  save();
}

async function shipMenu() {
  const list = G.humans.filter((x) => !isGod(x.species)); // 神級人類不能出貨
  if (!list.length) return say('冷藏車司機看了一眼：\n「這位我載不起。」神級人類不能出貨。');
  const h = await pickHuman('要出貨哪一隻？', list, { label: (x) => `${shortLabel(x)} ${shipPrice(x)}元` });
  if (!h) return;
  const price = shipPrice(h);
  show(`${nameOf(h)}可以賣 ${price} 元。出貨之後就回不來了。`);
  if ((await menu(['出貨', '取消'], { x: 180, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) !== 0) return;
  removeHumans([h.uid]);
  G.money += price;
  save();
  sfx('ping');
  await say(`${nameOf(h)}被解開鐵鏈，拖進了後面的房間。`);
  await say('……一陣慘叫之後，冷藏車開走了。');
  await say(`得到了 ${price} 元！謝謝惠顧。`);
}

/**
 * 用雷達找一種人類。去得了就打開雷達（會飛天的話可以直接飛過去），回傳 true 表示關掉選單回到地圖；
 * 還去不了就說明原因，回傳 false。進化後的人類要用合成的：改成打開牠的配方
 */
async function hunt(id) {
  if (GODS[id]) { // 雷達收不到神，只能照線索去找
    const { boss, clue, at } = GODS[id];
    await say(ownsGod(id) ? '祂已經住在養殖場了。\n全世界只有這一位。' : godOpen(id) ? `雷達收不到神的訊號。\n帶著「${clue}」，去${MAPS[at[0]].name}看看。`
      : `雷達收不到神的訊號。\n先打贏${MAPS[CARDS[boss].map].name}的天王，才會有線索。`);
    return false;
  }
  if (isCareer(id)) { // 社會新鮮人的出路
    await say(`${HUMANS[NEWBIE].name}${CAREERS[id].where}，\n就會變成這樣。（帶著他${CAREERS[id].hint.replace(/^帶著他/, '').replace('{need}', NEED[id === 'WINDY' ? 'rides' : 'work'])}）`);
    return false;
  }
  if (recipeTo(id)) return recipeBook({ to: id });
  const spot = locate(id), name = callName(id);
  if (spot.locked) { await say(`${name}在${spot.name}。\n${spot.locked}`); return false; }
  let go = 1;
  if (spot.hops && hasSkill('FLY') && isSeen(spot.map)) {
    scene = 'world';
    show(`${name}在${spot.name}。\n要怎麼去？`);
    go = await menu(['飛過去', '走過去'], { x: 180, y: TALK.y - 96, w: 140, h: 96, rowH: 30 });
    clearText();
    if (go < 0) return false;
  }
  G.radar = id;
  save();
  sfx('ping');
  if (go === 0) await flyTo(spot.map);
  TOASTS.length = 0; // 前面的提示先收掉，馬上看到這一個
  toast(`雷達：${name}`, `在${spot.name}。跟著地上的腳印走。`);
  return true;
}

async function worldMenu() {
  for (;;) {
    scene = 'world';
    clearText();
    const badges = Object.keys(G.flags).filter((k) => k.startsWith('BADGE:')).length;
    show(`錢包：${G.money} 元\n徽章：${badges} 個`, 150);
    const items = ['任務', '地圖', '雷達', '隊伍', '背包', '徽章盒', '人類圖鑑', '配方筆記', '屬性相剋', '連線對戰', '設定', '存檔', '回標題'];
    const i = await menu(items, { x: 176, y: 0, w: 144, h: 288, rowH: 20 });
    clearText();
    if (i < 0) return null;
    const pickd = items[i];
    if (pickd === '任務') {
      const q = currentQuest();
      await say(q ? `【${questLabel(q)}】` : '沒有任務了。好好享受當王的日子吧。');
      if (q) await say(q.tip);
    }
    if (pickd === '地圖' && (await openMap())) return null;
    if (pickd === '隊伍') await teamScreen();
    if (pickd === '背包') {
      const r = await fieldBag();
      if (r?.area) { await wildBattle(r.area); return null; }
    }
    if (pickd === '徽章盒') { scene = 'badges'; await badgeScreen(); }
    if (pickd === '雷達') {
      scene = 'radar';
      const id = await radarScreen();
      if (id && (await hunt(id))) return null;
    }
    if (pickd === '配方筆記' && (await recipeBook())) return null;
    if (pickd === '人類圖鑑' && (await speciesDex())) return null;
    if (pickd === '屬性相剋') { scene = 'help'; await elementHelp(); }
    if (pickd === '連線對戰') await pvpLobby();
    if (pickd === '設定' && (await settings()) === 'imported') { placeAt(G.pos); return null; }
    if (pickd === '存檔') {
      const n = await pickSlot('save');
      if (n === currentSlot()) save();
      if (n) await say(n === currentSlot() ? '存檔完成。' : saveCopy(n) ? `另外存了一份在第 ${n} 格。\n現在玩的還是第 ${currentSlot()} 格。` : '手機的空間不夠，沒有存成功。');
    }
    if (pickd === '回標題') {
      save();
      return 'title';
    }
  }
}

/** 個體目前的體力：沒記錄就是全滿 */
function hpOf(ind) {
  const max = makeFighter(ind, 0, 0).stats.hp;
  return [ind.hp == null ? max : Math.min(ind.hp, max), max];
}

// ───────── 隊伍畫面：上半是上場隊伍，下半是還沒上場的人類 ─────────
const TEAM_SLOTS = TEAM_HUMANS + 1, BENCH_ROWS = 4, TEAM_ROW = 21;
const TEAM_Y = 36, BENCH_Y = TEAM_Y + TEAM_SLOTS * TEAM_ROW + 26; // 上半部、下半部第一列的位置
let TEAM = null; // { list, rows, bench, index, top, title, from, to }：list 是隊伍（空位是 null）接著場外的人類；from～to 是現在可以選的範圍

/** 一列要顯示的字：編號、名字、屬性、等級、體力、肉質 */
function teamRow(ind) {
  if (!ind) return null;
  const [hp, max] = hpOf(ind), grade = ind.kind === 'human' ? gradeOf(ind.gradeId) : null;
  return {
    no: grade ? pad3(ind.no) : '', name: nameOf(ind), lv: `Lv${ind.level}`,
    hp: hp > 0 ? `${hp}/${max}` : '倒下', down: hp <= 0, element: grade && HUMANS[ind.species].element,
    grade: grade?.name ?? '家畜', col: grade ? GRADE_COL[grade.id] : C.soft,
  };
}

function drawTeam() {
  const T = TEAM;
  box(0, 0, W, H);
  if (!T) return;
  if (UI.menu?.hidden) T.index = T.from + UI.menu.index;
  const picked = T.index - TEAM_SLOTS; // 游標在下半部的第幾隻（負的就是在上半部）
  if (picked >= 0) T.top = Math.max(Math.min(T.top, picked), picked - BENCH_ROWS + 1);
  T.top = Math.max(0, Math.min(T.top, T.bench.length - BENCH_ROWS));

  text(T.title ?? '上場隊伍', 18, 14);
  if (!T.title) text('第一個最先上場', 92, 14, C.soft);
  if (UI.menu?.side) button('▶ 說明', W - 14, 10, 'RIGHT'); // 游標那一隻的屬性、招式
  ctx.fillStyle = C.line;
  ctx.fillRect(16, BENCH_Y - 27, W - 32, 2);
  text(`還沒上場　${T.bench.length} 隻`, 18, BENCH_Y - 22);
  if (!T.title && T.bench.length) text('按 A 換上場', W - 18, BENCH_Y - 22, C.soft, FONT, 'right');
  if (!T.bench.length) text(G.humans.length ? '抓到的人類都在隊伍裡了。' : '還沒有抓到人類。', 28, BENCH_Y, C.soft);

  T.rows.forEach((r, i) => {
    const k = i - TEAM_SLOTS - T.top;
    if (i >= TEAM_SLOTS && (k < 0 || k >= BENCH_ROWS)) return;
    const y = i < TEAM_SLOTS ? TEAM_Y + i * TEAM_ROW : BENCH_Y + k * TEAM_ROW;
    if (i === T.index) cursor(16, y);
    const can = i >= T.from && i < T.to;
    if (can && UI.menu?.hidden) hot(12, y - 3, W - 24, TEAM_ROW, `PICK${i - T.from}`);
    ctx.globalAlpha = can ? 1 : 0.35; // 現在不能選的變淡
    if (!r) text('（空位）', 58, y, C.soft);
    else {
      text(r.no, 28, y, C.soft);
      text(r.name, 58, y);
      if (r.element) chip(ELEMENT_NAMES[r.element], 157, y - 1, ELEMENT_COL[r.element]);
      text(r.lv, 188, y);
      text(r.hp, 302, y, r.down ? C.hpR : C.ink, FONT, 'right');
      text(r.grade, W - 20, y, r.col, FONT, 'right');
    }
    ctx.globalAlpha = 1;
  });
  if (T.bench.length > BENCH_ROWS) {
    const h = BENCH_ROWS * TEAM_ROW - 4;
    ctx.fillStyle = C.line;
    ctx.fillRect(W - 15, BENCH_Y, 4, h);
    ctx.fillStyle = C.ink;
    ctx.fillRect(W - 15, BENCH_Y + (h * T.top) / T.bench.length, 4, (h * BENCH_ROWS) / T.bench.length);
  }
  if (UI.text) talkBox();
  drawMenu();
}

/** 在隊伍畫面上選一列：只能選 from 開始的 n 列。回傳是第幾列，按 B 回傳 -1 */
async function pickRow(from, n, { title = null, start = from } = {}) {
  Object.assign(TEAM, { title, from, to: from + n });
  const names = TEAM.rows.slice(from, from + n).map((r) => (r ? `${r.name} ${r.grade}` : '（空位）'));
  // ▶ 說明：看游標那一隻的屬性和招式，▲▼ 可以直接看下一隻；看完回到同一份清單
  const side = async (M) => {
    const all = TEAM.list.slice(from, from + n), list = all.filter(Boolean), ind = all[M.index];
    if (ind) M.index = all.indexOf(list[await statsScreen(ind, { start: 'moves', list })]);
    scene = 'team';
  };
  const i = await menu(names, { hidden: true, side }, { start: start - from });
  return i < 0 ? -1 : from + i;
}

/** 一隊只能有一位神。ind 加進 team（換掉 out）會撞到的話說一聲，回傳 true */
async function godsClash(team, ind, out = null) {
  const g = godIn(team.filter((x) => x !== out), ind);
  if (g) await say(`一隊只能有一位神。\n${nameOf(g)}和${nameOf(ind)}會搶著坐主位。`);
  return !!g;
}

/** lock：101 層挑戰的途中，成員固定，只能看能力、換招式、換順序 */
async function teamScreen({ lock = false } = {}) {
  let at = 0;
  for (;;) {
    const team = teamInds(), bench = benchHumans();
    const list = [...Array.from({ length: TEAM_SLOTS }, (_, i) => team[i] ?? null), ...bench];
    at = Math.min(at, list.length - 1);
    TEAM = { list, rows: list.map(teamRow), bench, index: at, top: TEAM?.top ?? 0 };
    scene = 'team';
    clearText();
    at = await pickRow(0, lock ? team.length : list.length, { start: at, title: lock ? '電梯裡只能調整順序' : null });
    if (at < 0) break;
    const ind = list[at], full = team.length >= TEAM_SLOTS;

    if (!ind) { // 空位：從下面挑一隻上來
      if (!bench.length) { await say('沒有其他人類可以上場。先去抓一些回來吧。'); continue; }
      const j = await pickRow(TEAM_SLOTS, bench.length, { title: '要讓誰上場？' });
      if (j < 0 || (await godsClash(team, list[j]))) continue;
      at = team.push(list[j]) - 1;
      setTeamOrder(team);
      save();
      continue;
    }

    const inTeam = at < TEAM_SLOTS, human = ind.kind === 'human';
    const opts = inTeam ? ['看說明', '招式・位置', '出場順序', ...(human ? [] : ['換衣服']), ...(human && bench.length && !lock ? ['換別隻'] : []), ...(human && !lock ? ['移出隊伍'] : [])] : ['看說明', '招式・位置', '換上場'];
    const c = opts[await menu(opts, { x: 224, y: 40, w: 160, h: 26 + opts.length * 34, rowH: 34 })];
    if (c === '看說明') await statsScreen(ind, { start: 'moves' });
    if (c === '招式・位置') { scene = 'moves'; await movesScreen(ind); }
    if (c === '換衣服') { scene = 'wear'; await wearScreen(ind); }
    if (c === '出場順序') {
      const j = await pickRow(0, team.length, { title: `${nameOf(ind)}要跟誰換順序？`, start: at });
      if (j >= 0) { [team[at], team[j]] = [team[j], team[at]]; at = j; setTeamOrder(team); }
    }
    if (c === '換別隻') {
      const j = await pickRow(TEAM_SLOTS, bench.length, { title: `${nameOf(ind)}要換成誰？` });
      if (j >= 0 && !(await godsClash(team, list[j], ind))) { team[at] = list[j]; setTeamOrder(team); }
    }
    if (c === '移出隊伍') setTeamOrder(team.filter((x) => x !== ind));
    if (c === '換上場' && !full && !(await godsClash(team, ind))) { at = team.push(ind) - 1; setTeamOrder(team); }
    if (c === '換上場' && full) {
      let j = 0;
      while ((j = await pickRow(0, TEAM_SLOTS, { title: `${nameOf(ind)}上場，換下誰？`, start: j })) >= 0 && team[j].kind === 'animal') {
        await say('家畜一定要在隊伍裡。換別隻吧。');
        clearText();
      }
      if (j >= 0 && !(await godsClash(team, ind, team[j]))) { team[j] = ind; at = j; setTeamOrder(team); }
    }
    save();
  }
  TEAM = null;
}

async function herdScreen() {
  if (!G.humans.length) {
    await say('養殖場裡還是空的。快去抓第一隻人類吧。');
    return;
  }
  for (;;) {
    scene = 'ranch';
    const h = await pickHuman('要看哪一隻？', G.humans, { label: (x) => `${pad3(x.no)} ${nameOf(x)}　${gradeOf(x.gradeId).name}` });
    if (!h) return;
    await showCard(h);
  }
}

async function showCard(ind, line) {
  CARD = ind;
  scene = 'card';
  if (line) await say(line);
  await say(HUMANS[ind.species].dex);
}

// ───────── 戰鬥共用 ─────────
/** foeId：對方丟球的人（訓練家的圖）。我方一定是家畜丟球；輪到家畜自己打的時候才不用丟 */
function startBattleView(st, me, foeId = null) {
  B = {
    st, me,
    view: [0, 1].map((s) => ({ hp: active(st, s).hp, x: (s === me ? 1 : -1) * 260, drop: 0, vis: true, info: false, blink: false })),
    thrower: [null, null], ball: null, cap: null, shake: 0,
    used: {}, // 我方每一隻上次用的招式：下一回合的游標停在那裡
  };
  for (const s of [0, 1]) {
    const animal = st.sides[s].team.find((f) => f.kind === 'animal');
    const id = s !== me && foeId ? foeId : animal && active(st, s) !== animal ? fighterArt(s, animal) : null;
    if (!id) continue;
    B.thrower[s] = { id, wear: id === foeId ? undefined : animal.wear, x: B.view[s].x, lean: 0, flip: s !== me && id !== foeId };
    Object.assign(B.view[s], { vis: false, x: 0 });
  }
  needTall(B.bg ?? G.pos.map);
  clearText();
  scene = 'battle';
}

/** quick：從電梯走出來的，背景已經在眼前了，直接亮相 */
async function battleIntro(quick = false) {
  if (!quick) {
    for (let i = 0; i < 3; i++) await tween(110, (k) => (fx.flash = 1 - k));
    await tween(500, (k) => (fx.stripes = k));
    await tween(400, (k) => (fx.stripes = 1 - k));
    fx.stripes = 0;
  }
  await tween(700, (k) => [0, 1].forEach((s) => ((B.thrower[s] ?? B.view[s]).x = (s === B.me ? 1 : -1) * 260 * (1 - ease(k)))));
}

/** 寶貝球落地打開，人類從裡面長出來：先是一團白影，再變成本人 */
async function popOut(s, speed = () => 1) {
  const v = B.view[s], p = POS[posOf(s)];
  sfx('pop');
  B.ball = { x: p.x + 56, y: p.y + 98, r: 9, mode: 'burst', t: 0 };
  Object.assign(v, { vis: true, x: 0, drop: 0, white: 1, grow: 0.1 });
  await tween(260 * speed(), (k) => { B.ball.t = k; v.grow = 0.1 + 0.9 * ease(k); fx.flash = 0.35 * (1 - k); });
  B.ball = null;
  v.grow = 1; fx.flash = 0;
  await tween(240 * speed(), (k) => (v.white = 1 - k));
}

/** 寶貝球沿拋物線飛到腳邊。from 是出手的位置，each(k) 讓丟球的人一起動 */
function flyBall(s, from, ms, each = () => {}) {
  const p = POS[posOf(s)], to = [p.x + 56, p.y + 100], top = Math.min(from[1], to[1]) - 26;
  B.ball = { x: from[0], y: from[1], r: 9, mode: 'fly' };
  return tween(ms, (k) => {
    B.ball.x = from[0] + (to[0] - from[0]) * k;
    // 通過起點、最高點、落點的弧線
    B.ball.y = (1 - k) * (1 - k) * from[1] + 2 * k * (1 - k) * (top * 2 - (from[1] + to[1]) / 2) + k * k * to[1];
    each(k);
  });
}

/** 出場儀式：丟球的人揮臂丟出寶貝球，自己退場，人類從球裡跳出來。按 A 可以快轉 */
async function summon(s, line) {
  const t = B.thrower[s];
  if (!t) return;
  const p = POS[posOf(s)], dir = posOf(s) === 'bottom' ? 1 : -1; // 往場中央的方向
  let fast = false;
  const f = (k) => { if (k === 'A' || k === 'B') fast = true; };
  waiters.add(f);
  const speed = () => (fast ? 0.3 : 1);
  const said = say(line, { wait: false });
  const hand = (k) => [p.x + 56 + dir * (40 - 62 * k), p.y + 58 - 50 * k]; // 從胸前往後舉到頭上
  B.ball = { x: hand(0)[0], y: hand(0)[1], r: 9, mode: 'fly' };
  await tween(260 * speed(), (k) => { t.lean = -0.17 * dir * ease(k); [B.ball.x, B.ball.y] = hand(ease(k)); });
  sfx('throw');
  await flyBall(s, hand(1), 480 * speed(), (k) => {
    t.lean = dir * (-0.17 + 0.4 * Math.min(1, k * 4));
    t.x = -dir * 260 * Math.max(0, (k - 0.25) / 0.75) ** 2;
  });
  B.thrower[s] = null;
  await popOut(s, speed);
  await said;
  await sleep(fast ? 60 : 260);
  waiters.delete(f);
}

async function slide(s, out) {
  const dir = posOf(s) === 'bottom' ? -1 : 1;
  await tween(350, (k) => (B.view[s].x = dir * 260 * (out ? ease(k) : 1 - ease(k))));
}

/** 天王的本領變化了：改標籤、播動作 */
async function trickShow(e) {
  const old = B.trick, v = B.view[1];
  B.trick = { ...old, ...e };
  if (e.air !== old.air) { sfx('throw'); await tween(380, (k) => (v.air = e.air ? ease(k) : 1 - ease(k))); v.air = e.air ? 1 : 0; }
  else if (e.shell < old.shell) { sfx(e.shell ? 'rock' : 'clank'); if (!e.shell) { B.shake = 3; await sleep(160); B.shake = 0; } }
  else if (e.ready && !old.ready) sfx('motor');
  else if (e.heat > old.heat) sfx('squeeze');
}
/** 標籤寫什麼：[字, 底色]。最多 4 個字，才不會壓到對方的人 */
function trickLabel(T) {
  const D = TRICKS[T.id];
  if (T.id === 'GRILL') return T.heat ? [`攻擊+${Math.round(T.heat * D.step[T.rank] * 100)}%`, '#c8401c'] : ['還沒熱', '#6a5a50'];
  if (T.id === 'SHELL') return T.shell ? [`冰殼×${T.shell}`, '#2f7fb8'] : ['冰殼碎', '#6a5a50'];
  if (T.id === 'CHARGE') return T.ready ? ['要撞了！', '#c02828'] : [`${D.every - 1 - T.count}回合後撞`, '#6a5a50'];
  if (T.id === 'TAKEOFF') return T.air ? ['在空中', '#2f7fb8'] : ['在地上', '#6a5a50'];
  return ['換人扣血', '#6a5a50'];
}

/** 播放戰鬥事件 */
async function play(events) {
  for (const e of events) if (e.t === 'switch') B.view[e.side].f ??= B.st.sides[e.side].team[e.from];
  for (const [i, e] of events.entries()) {
    const s = e.side;
    const v = B.view[s];
    if (e.t === 'text') {
      // 「使出了○○！」打完字就直接播動畫，不用再按一次 A
      const cue = events[i + 1]?.t === 'lunge';
      await say(L(e.text), { wait: !cue });
      if (cue) await sleep(aDown() ? 40 : 220);
    } else if (e.t === 'lunge') await cast(e, standOf(s));
    else if (e.t === 'hit' || e.t === 'hp') {
      const from = v.hp;
      const bar = () => tween(Math.min(700, 120 + Math.abs(from - e.hp) * 6), (k) => (v.hp = from + (e.hp - from) * k));
      if (e.t === 'hit') {
        // 招式打中（多段攻擊會再出一次手）；反作用力的傷害只有閃爍
        const boom = e.recoil ? (endCast(), sfx('hit')) : impact(e, () => { B.shake = e.mult > 1 ? 6 : 3; v.blink = true; });
        if (e.recoil) { B.shake = 2; v.blink = true; }
        await boom;
        if (e.recoil) await sleep(260);
        v.blink = false;
        B.shake = 0;
      } else sfx('heal');
      await bar();
    } else if (e.t === 'status') v.status = e.status;
    else if (e.t === 'faint') {
      sfx('faint');
      await tween(400, (k) => (v.drop = k));
      await say(L(`${tag(active(B.st, s))}倒下了！`));
    } else if (e.t === 'switch') {
      const mine = s === B.me;
      const out = B.st.sides[s].team[e.from];
      if (out.hp > 0) {
        await say(mine ? `回來吧，${out.name}！` : `對手收回了${out.name}。`);
        if (out.kind === 'animal') await slide(s, true);
        else {
          // 人類變回一團白光，縮進寶貝球
          sfx('squeeze');
          await tween(300, (k) => { v.white = Math.min(1, k * 3); v.grow = 1 - 0.92 * k * k; });
        }
      }
      const f = active(B.st, s);
      const side = posOf(s) === 'bottom' ? -1 : 1;
      Object.assign(v, { f: null, vis: false, info: false, status: e.status, hp: f.hp, drop: 0, grow: 1, white: 0, x: side * 260 });
      B.onSwitch?.(s, f);
      if (f.kind === 'animal') {
        v.vis = true;
        await say(mine ? `${f.name}親自上場！` : `對手的${f.name}親自上場！`, { wait: false });
        await slide(s, false);
      } else {
        const said = say(mine ? `去吧，${f.name}！` : `對手派出了${f.name}！`, { wait: false });
        await flyBall(s, [side < 0 ? -12 : ARENA.w + 12, POS[posOf(s)].y + 40], 320);
        await popOut(s);
        await said;
      }
      v.info = true;
      await sleep(250);
    } else if (e.t === 'forfeit') {
      await say(s === B.me ? '你投降了。' : '對手投降了。');
    } else if (e.t === 'trick') await trickShow(e);
  }
  syncStatus();
}

/** 選招式時的提醒：這一招對天王的本領特別有用，或是打不到 */
function trickNote(id) {
  const m = MOVES[id], T = B.trick;
  if (m.kind !== 'attack') return null;
  if (T.id === 'TAKEOFF' && T.air) return m.element === 'EARTH' ? ['✕ 他在天上，打不到！', C.hpR] : m.element === 'WIND' ? ['▲ 他在天上，風打他更痛！', C.hpG] : ['▼ 他在天上，很難打中', C.hpR];
  if (T.id === 'SHELL' && T.shell && m.element === 'FIRE') return ['▲ 一下就能融化冰殼！', C.hpG];
  if (T.id === 'GRILL' && T.heat && m.element === 'WATER') return ['▲ 打中就能澆熄鐵板！', C.hpG];
  return null;
}

// 招式 2×2 排在文字框裡，換位置的按鈕在最右邊
const MOVE_BOX = { x: 0, y: TALK.y, w: W, h: TALK.h, rowH: 24, cols: 2, colW: 140, padX: 28, padY: 12, tip: true };
/** 貼在文字框上面、讓開我方人物的小框。回傳它的上緣 */
const tipBox = (h) => { box(132, TALK.y - h, W - 132, h); return TALK.y - h; };

/** 戰鬥中把兩招的位置對調，不花回合。先選一招，再選要跟誰換；換好回傳那一招的新位置，沒換回傳 null */
async function moveSwap(f, start) {
  const names = f.moves.map((m) => MOVES[m].name);
  const ask = async (a, b, from) => {
    const i = await menu(names, { ...MOVE_BOX, col: (k) => (k === from ? GO : C.ink), extra: () => {
      const y = tipBox(66);
      text(a, 146, y + 12, from == null ? C.ink : GO);
      text(b, 146, y + 36, C.soft);
    } }, { start: from ?? start });
    return i < 0 ? null : i;
  };
  const a = await ask('要移動哪一招？', 'A 選擇　B 返回', null);
  if (a === null) return null;
  const b = await ask(`「${names[a]}」`, '要跟哪一招換位置？', a);
  if (b === null || a === b) return null;
  for (const list of [f.moves, f.pp]) [list[a], list[b]] = [list[b], list[a]];
  const ind = findInd(f.uid);
  if (ind) swapMoves(ind, a, b); // 記到牠身上，下一場也是這個順序
  sfx('ping');
  return b;
}

/** 選技能，回傳行動或 null（按 B 返回）。連線對戰兩邊要照同一個順序算，所以途中不能換位置 */
async function chooseMove() {
  const f = active(B.st, B.me);
  if (!hasPp(f)) {
    await say(`${f.name}的招式全部用完了！`);
    return { type: 'move', index: STRUGGLE };
  }
  // 游標停在這一隻上次用過的招式；次數用完了，就停在還能用的第一招
  const last = f.moves.indexOf(B.used[f.slot]);
  let start = f.pp[last] > 0 ? last : f.pp.findIndex((n) => n > 0);
  const foe = active(B.st, 1 - B.me);
  for (;;) {
    clearText();
    // 上方小框說明游標那一招有什麼用、打眼前的對手有沒有效
    const n = f.moves.length, swap = B.st.mode !== 'pvp' && n > 1;
    const i = await menu([...f.moves.map((m) => MOVES[m].name), ...(swap ? ['換招式位置'] : [])], {
      ...MOVE_BOX, ...(swap && { aside: n }),
      extra: (idx) => {
        if (idx === n) {
          const y = tipBox(66);
          text('把常用的招式排到順手的地方。', 146, y + 12);
          text('不會花掉一回合。', 146, y + 36, C.soft);
          return;
        }
        const y = tipBox(90); // 再高就會蓋到對手的腳
        const note = B.trick && trickNote(f.moves[idx]) ? trickNote(f.moves[idx]) : !foe.awake || MOVES[f.moves[idx]].kind !== 'attack' ? undefined : f.kind === 'animal' ? ['▲ 家畜打他最痛！傷害 ×2', C.hpG] : ['屬性對他沒有用，換家畜上！', AWAKE_COL];
        drawMoveInfo(f.moves[idx], 146, y + 9, W - 160, { pp: f.pp[idx], foe: foe.element, note, tight: true });
        if (!foe.awake) f.moves.forEach((m, k) => drawMark(m, foe.element, MOVE_BOX.padX + 2 + (k % 2) * MOVE_BOX.colW + textWidth(MOVES[m].name), TALK.y + MOVE_BOX.padY + Math.floor(k / 2) * MOVE_BOX.rowH));
      },
    }, { start });
    if (i < 0) return null;
    if (i === n) { start = (await moveSwap(f, 0)) ?? n; continue; }
    if (f.pp[i] > 0) {
      B.used[f.slot] = f.moves[i];
      return { type: 'move', index: i };
    }
    start = i;
    await say(TEXT.noPp);
  }
}

/** 列出整隊的選單框：6 隻時列距縮小，一次看得完 */
const teamBox = (n) => ({ x: 0, y: 0, w: W, h: TALK.y, rowH: n > 5 ? 34 : 40 });

/** 選隊伍裡的一隻。forced：一定要選（倒下補人） */
async function chooseMember({ forced = false } = {}) {
  const side = B.st.sides[B.me];
  for (;;) {
    const items = side.team.map((f, i) =>
      `${f.name} Lv${f.level} ${f.hp > 0 ? `${f.hp}/${f.stats.hp}` : '倒下'}${i === side.active ? ' 出場中' : ''}`);
    const foe = active(B.st, 1 - B.me);
    const tip = foe.awake ? '\n他不怕屬性，派家畜打他最痛。' : foe.element ? `\n對方是${ELEMENT_NAMES[foe.element]}屬性，派${ELEMENT_NAMES[fears(foe.element)]}屬性最有利。` : '';
    show(`要${forced ? '派' : '換'}誰上場？${tip}`);
    const start = Math.max(0, side.team.findIndex((f, j) => f.hp > 0 && j !== side.active));
    const area = teamBox(items.length);
    const i = await menu(items, {
      ...area,
      extra: () => side.team.forEach((f, k) => {
        const k2 = foe.awake ? (f.element ? 1 : 2) : f.element ? getMultiplier(f.element, foe.element) : 1, y = 14 + k * area.rowH;
        if (f.element) chip(ELEMENT_NAMES[f.element], 332, y, ELEMENT_COL[f.element]);
        if (k2 !== 1) text(k2 > 1 ? '▲' : '▼', 314, y, k2 > 1 ? C.hpG : C.hpR);
      }),
    }, { cancel: !forced, start });
    if (i < 0) return null;
    if (side.team[i].hp <= 0) await say(`${side.team[i].name}已經沒有力氣戰鬥了。`);
    else if (i === side.active) await say(`${side.team[i].name}已經在場上了。`);
    else return i;
  }
}

// ───────── 背包（畫面在 bag-screen.js）─────────
const FIELD_ONLY = ['repel', 'queue', 'lure', 'bogo']; // 電梯裡用不到的

/** 在地圖上打開背包；at：在哪個畫面打開的（電梯裡也可以用）。用掉排隊繩會回傳 { area }：馬上遇到那一區的人類 */
async function fieldBag(at = 'world') {
  try { return await openBag(at); } finally {
    closeBag();
    scene = at;
    if (at === 'lift') refreshLift();
  }
}
async function openBag(at) {
  for (;;) {
    scene = 'bag';
    const got = await pickBag({
      mode: 'field', tabs: ['FOOD', 'BALL', 'TOOL', 'WEAR', 'KEY'],
      off: (it) => (it.kind === 'ball' ? `${it.desc.split('。')[0]}。遇到人類的時候才能丟。` : it.use === 'battle' ? `${it.desc}（戰鬥中才能用）` : at === 'lift' && FIELD_ONLY.includes(it.kind) ? '電梯裡用不到。' : null),
    });
    if (!got) return null;
    const { id } = got;
    if (got.tab === 'WEAR') {
      if (id === 'CLOSET') { scene = 'wear'; await wearScreen(G.animal); save(); continue; }
      putSet(G.animal, id === 'NONE' ? null : id);
      save();
      hopBag();
      sfx(id === 'NONE' ? 'move' : 'swish');
      continue;
    }
    if (got.tab === 'KEY') {
      if (id === 'BADGES') { scene = 'badges'; await badgeScreen(); }
      continue;
    }
    const it = ITEMS[id];
    if (it.kind === 'repel') {
      if (G.repel > 0) { await say(`驅人噴霧的效果還有 ${G.repel} 步。`); continue; }
      G.repel = it.steps;
      addItem(id, -1);
      save();
      await say(`噴了驅人噴霧。接下來 ${it.steps} 步不會遇到野生人類。`);
      continue;
    }
    if (it.kind === 'queue') { // 排隊繩：馬上遇到這個地方的人類
      const { map, x, y } = G.pos, area = zoneArea(MAPS[map], x, y);
      if (!area) { await say('這裡不會有人來排。\n到會遇到人類的地方，再把繩子拉開。'); continue; }
      addItem(id, -1);
      save();
      scene = at;
      await say('你把繩子拉開，什麼都沒有賣。\n三秒之後，已經有一個人類站在後面了。');
      return { area };
    }
    if (it.kind === 'lure') {
      if (G.count.lure > 0) { await say(`免費 Wi-Fi 機還開著，還有 ${G.count.lure} 步。`); continue; }
      G.count.lure = it.steps;
      addItem(id, -1);
      save();
      await say(`免費 Wi-Fi 機打開了，不用密碼。\n接下來 ${it.steps} 步，難抓的人類也會靠過來。`);
      continue;
    }
    if (it.kind === 'bogo') {
      if (G.count.bogo) { await say('券已經貼好了。\n下一個抓到的人類，會自己多揪一個。'); continue; }
      G.count.bogo = 1;
      addItem(id, -1);
      save();
      await say('你把買一送一券貼在寶貝球上。\n下一個抓到的人類，會自己揪同事來。');
      continue;
    }
    // 回體力、回 PP：選一隻隊員
    const team = teamInds();
    show(`要給誰用${it.name}？`);
    const j = await menu(team.map((ind) => {
      const [hp, max] = hpOf(ind);
      return `${nameOf(ind)} Lv${ind.level} ${hp > 0 ? `${hp}/${max}` : '倒下'}`;
    }), teamBox(team.length));
    if (j < 0) continue;
    const ind = team[j];
    const [hp, max] = hpOf(ind);
    if (it.kind === 'level') {
      if (ind.level >= LEVEL_CAP) { await say(`${nameOf(ind)}已經是最高等級了。`); continue; }
      addItem(id, -1);
      const oldMax = max;
      ind.level++;
      ind.exp = 0;
      jingle('levelup');
      await say(`${nameOf(ind)}吃了${it.name}，升到 Lv.${ind.level}！`);
      for (const m of movesLearnedAt(ind.kind, ind.species, ind.level)) await learnMove(ind, m);
      if (ind.hp != null) ind.hp += makeFighter(ind, 0, 0).stats.hp - oldMax;
      save();
      continue;
    }
    if (it.kind === 'boost') {
      if (ind.kind !== 'human') { await say(`${nameOf(ind)}聞了聞，搖搖頭。\n這是給人類吃的。`); continue; }
      if ((ind.boost ?? 0) >= MAX_BOOST) { await say(`${nameOf(ind)}已經強化到最高了。`); continue; }
      const was = nameOf(ind);
      ind.boost = (ind.boost ?? 0) + 1;
      if (ind.hp != null) ind.hp += makeFighter({ ...ind, hp: null }, 0, 0).stats.hp - max;
      addItem(id, -1);
      save();
      if (at === 'lift') refreshLift();
      jingle('levelup');
      await say(`${was}吃得很香……\n變成${nameOf(ind)}，能力全部提升了！`);
      continue;
    }
    if (it.kind === 'revive') {
      if (hp > 0) { await say(`${nameOf(ind)}還站得好好的。`); continue; }
      ind.hp = Math.ceil(max * it.heal);
      await say(`${nameOf(ind)}吞下${it.name}，又站起來了！`);
    } else if (it.kind === 'heal') {
      if (hp <= 0) { await say(`${nameOf(ind)}已經倒下了。${it.name}救不回來，去便當店休息吧。`); continue; }
      if (hp >= max) { await say(`${nameOf(ind)}的體力已經是滿的。`); continue; }
      const nhp = Math.min(max, hp + Math.ceil(max * it.heal));
      ind.hp = nhp >= max ? null : nhp;
      await say(`${nameOf(ind)}喝了${it.name}，體力回復到 ${nhp}/${max}！`);
      if (ind.species === 'CHICKEN') await say('……雞決定不要去想它是用什麼做的。');
    } else if (it.kind === 'pp') {
      if (!ind.pp) { await say(`${nameOf(ind)}的招式次數已經是滿的。`); continue; }
      refillPp(ind);
      await say(`${nameOf(ind)}喝了${it.name}，招式次數全部回滿了！`);
    }
    addItem(id, -1);
    save();
  }
}

/**
 * 戰鬥中用道具。回傳：
 *   { ball: id }  丟寶貝球（交給呼叫的人處理收服）
 *   'used'        用了回復道具（這回合換對方出手）
 *   null          取消
 */
async function battleBag(canCatch, why = '不能收服別人養的人類！') {
  try { return await openBattleBag(canCatch, why); } finally { closeBag(); scene = 'battle'; }
}
async function openBattleBag(canCatch, why) {
  const foe = canCatch && active(B.st, 1).species;
  for (;;) {
    scene = 'bag';
    const got = await pickBag({
      mode: canCatch ? 'wild' : 'duel', tabs: ['BALL', 'FOOD', 'TOOL'], first: canCatch ? 'BALL' : 'FOOD', hide: true,
      off: (it) => (it.use === 'field' || it.use === 'none' ? '戰鬥中不能用。' : null),
      note: (it) => (!foe || it.kind !== 'ball' ? null : isGod(foe) !== (it.star === 4) ? ['抓不住他', C.hpR] : [RHYTHM[chaosOf(it.star, starsOf(foe))], [C.good, C.struggle, C.hpR][chaosOf(it.star, starsOf(foe))]]), // 選球的時候，寫這顆球的節奏會不會亂
    });
    if (!got) return null;
    const { id } = got, it = ITEMS[id];
    if (it.kind === 'ball') {
      if (!canCatch) { await say(why); continue; }
      if (isGod(foe) && it.star < 4) { await say(`${it.name}還沒碰到祂，自己就先打開了。\n抓神，要用「神級寶貝球」。`); continue; }
      if (!isGod(foe) && it.star === 4) { await say(`神級寶貝球看了${HUMANS[foe].name}一眼，不想打開。\n它只收神級人類。`); continue; }
      return { ball: id };
    }
    const side = B.st.sides[0];
    show(`要給誰用${it.name}？`);
    const j = await menu(side.team.map((f) => `${f.name} Lv${f.level} ${f.hp > 0 ? `${f.hp}/${f.stats.hp}` : '倒下'}`), teamBox(side.team.length));
    if (j < 0) continue;
    const f = side.team[j];
    if (it.kind === 'revive') {
      if (f.hp > 0) { await say(`${f.name}還站得好好的。`); continue; }
      scene = 'battle';
      addItem(id, -1);
      f.hp = Math.ceil(f.stats.hp * it.heal);
      f.status = null;
      await say(`${f.name}吞下${it.name}，又站起來了！`);
      return 'used';
    }
    if (f.hp <= 0) { await say(`${f.name}已經倒下了，${it.name}救不回來。`); continue; }
    if (it.kind === 'cure') {
      if (!f.status) { await say(`${f.name}沒有異常狀態。`); continue; }
      scene = 'battle';
      addItem(id, -1);
      f.status = null;
      f.sleepTurns = 0;
      syncStatus();
      await say(`${f.name}塗了${it.name}，整隻清醒了！`);
    } else if (it.kind === 'stage') {
      if (j !== side.active) { await say('只能給場上的隊員用。'); continue; }
      if (f.stages[it.stat] >= 2) { await say('再吃也沒有效果了。'); continue; }
      scene = 'battle';
      addItem(id, -1);
      f.stages[it.stat]++;
      sfx('heal');
      await say(`${f.name}用了${it.name}，${{ atk: '攻擊', def: '防禦', acc: '命中' }[it.stat]}提升了！`);
    } else if (it.kind === 'heal') {
      if (f.hp >= f.stats.hp) { await say(`${f.name}的體力已經是滿的。`); continue; }
      scene = 'battle';
      addItem(id, -1);
      const nhp = Math.min(f.stats.hp, f.hp + Math.ceil(f.stats.hp * it.heal));
      f.hp = nhp;
      clearText();
      if (j === side.active) await play([{ t: 'hp', side: 0, hp: nhp }]);
      await say(`${f.name}喝了${it.name}，體力回復了！`);
    } else {
      scene = 'battle';
      addItem(id, -1);
      f.pp = f.moves.map((m) => MOVES[m].pp);
      const own = findInd(f.uid);
      if (own) refillPp(own); // 存起來的招也一起回滿
      await say(`${f.name}喝了${it.name}，招式次數全部回滿了！`);
    }
    return 'used';
  }
}

// ───────── 商店（超商）─────────
const shopMenu = async () => {
  await openShop((s) => (scene = s));
  await say('浣熊店員：「謝謝光臨！」');
};

// ───────── 圖鑑、設定 ─────────
const markSeen = (species) => { if (!G.seen.includes(species)) G.seen.push(species); };
/** 圖鑑記錄（合成出來的也算看過、抓過最高肉質） */
function markCaughtSpecies(ind) {
  markSeen(ind.species);
  if (GRADE_ORDER.indexOf(ind.gradeId) > GRADE_ORDER.indexOf(G.best[ind.species] ?? '')) G.best[ind.species] = ind.gradeId;
}
function markCaught(ind) {
  markSeen(ind.species);
  G.caught[ind.species] = (G.caught[ind.species] ?? 0) + 1;
  if (GRADE_ORDER.indexOf(ind.gradeId) > GRADE_ORDER.indexOf(G.best[ind.species] ?? '')) G.best[ind.species] = ind.gradeId;
}



/** 圖鑑右半邊：人物大圖、屬性、最高肉質、哪裡抓得到 */
function drawDexSide(id) {
  const h = HUMANS[id], seen = G.seen.includes(id), X = 200;
  ctx.fillStyle = seen ? C.grass : C.line;
  ctx.beginPath(); ctx.roundRect(X, 14, 170, 122, 6); ctx.fill();
  if (seen) sprite(id, X + 29, 19, 4); else shadow(id, X + 29, 19, 112);
  starTag(starsOf(id), X + 6, 112);
  const w = chip(ELEMENT_NAMES[h.element], X, 142, ELEMENT_COL[h.element]) + 6;
  if (G.best[id]) {
    text(gradeOf(G.best[id]).name, X + w, 143, GRADE_COL[G.best[id]]);
    text(`×${G.humans.filter((k) => k.species === id).length}`, W - 16, 143, C.ink, FONT, 'right');
  } else text(seen ? '還沒抓到' : '還沒遇過', X + w, 143, C.soft);
  const where = habitatsOf(id), make = recipeTo(id), god = GODS[id], job = CAREERS[id];
  if (god) text(godOpen(id) || G.best[id] ? MAPS[god.at[0]].name : '還沒有線索', X, 164, C.win);
  else if (job) text(job.where, X, 164, C.radar);
  else if (make) text('要用合成的', X, 164, C.radar);
  else if (isLocal(id)) text(`★限定 ${where[0].spot}`, X, 164, C.win);
  else text(`${where[0].place}${where.length > 1 ? `等${where.length}處` : ''}`, X, 164, C.soft);
  text(`A ${seen ? '看介紹' : god ? '看線索' : job ? '怎麼來的' : make ? '看配方' : '用雷達找'}　B 返回`, TEXT_X, 242);
}

/** 回傳 true 表示打開了雷達，要回到地圖 */
async function speciesDex() {
  const list = Object.entries(HUMANS).sort((a, b) => a[1].no - b[1].no);
  const caught = Object.keys(G.best).length;
  let start = 0;
  for (;;) {
    scene = 'world';
    show(`遇過 ${G.seen.length} 種，抓過 ${caught} 種（共 ${list.length} 種）。`);
    const items = list.map(([id, h]) => `No.${pad3(h.no)} ${G.seen.includes(id) ? h.name : '？？？'}`);
    const i = await menu(items, { ...LIST_BOX, extra: (idx) => drawDexSide(list[idx][0]) }, { start });
    if (i < 0) return false;
    start = i;
    const [id] = list[i];
    if (!G.seen.includes(id)) {
      if (await hunt(id)) return true;
      continue;
    }
    CARD = { species: id, gradeId: G.best[id] ?? null, dex: true, owned: G.humans.filter((h) => h.species === id).length };
    scene = 'card';
    await say(G.best[id] ? HUMANS[id].dex : '只有遠遠看過。抓到之後才知道他的肉質。', { wait: false });
    if ((await menu(['返回', GODS[id] ? '看線索' : isCareer(id) ? '怎麼來的' : recipeTo(id) ? '看配方' : '用雷達找'], { x: 180, y: 0, w: 140, h: 86, rowH: 30 })) === 1 && (await hunt(id))) return true;
  }
}

async function settings() {
  for (;;) {
    show('換手機時：舊手機「匯出存檔」，新手機「匯入存檔」。');
    const i = (await menu(['按鍵模式', '文字速度', '匯出存檔', '匯入存檔', `音樂：${musicOn() ? '開' : '關'}`, '配樂版本'], { x: 150, y: TALK.y - 188, w: 170, h: 188, rowH: 28 })) - 1;
    if (i < -1) return clearText();
    if (i === -1) await keySetting();
    if (i === 3) { toggleMusic(); continue; }
    if (i === 4) {
      const back = scene;
      scene = 'jukebox';
      const name = await jukebox(mapSong());
      scene = back;
      if (name && !musicOn()) toggleMusic(); // 選了版本，就把音樂打開
      if (name) await say(`配樂換成「${name}」了。`);
    }
    if (i === 0) await textSpeedSetting();
    if (i === 1) await exportSave();
    if (i === 2 && (await importSave())) return 'imported';
  }
}

// ───────── 匯出／匯入存檔（換手機用）─────────
async function exportSave() {
  clearText();
  await panel({
    title: '匯出存檔',
    note: '把下面這一整串複製起來（可以先傳到 LINE 給自己），到新手機打開遊戲，在標題畫面選「匯入存檔」貼上。',
    value: exportCode(),
    readonly: true,
    buttons: [
      { label: '複製', onClick: async (ta, say) => { say((await copyText(ta)) ? '已複製！' : '自動複製失敗，請長按文字框，選「全選」再「複製」。'); return true; } },
      { label: '關閉', cancel: true },
    ],
  });
}

/** 成功匯入回傳 true（G 已經換成匯入的進度） */
async function importSave() {
  clearText();
  const slot = freeSlot() || (await pickSlot('import')); // 放進空的格子；全滿才問要蓋掉哪一格
  if (!slot) return false;
  const r = await panel({
    title: '匯入存檔',
    note: '長按下面的白色框框，選「貼上」，把舊手機匯出的整串文字貼進來。',
    noKeyboard: true,
    buttons: [
      { label: '匯入', onClick: async (ta, say) => {
        if (importCode(ta.value, slot)) return false;
        say('這串文字讀不出來。請確認有整串複製（開頭是 CTH1-），沒有少字。');
        return true;
      } },
      { label: '取消', cancel: true },
    ],
  });
  if (r.i < 0) return false;
  await say(`匯入成功！存在第 ${slot} 格。\n歡迎回來，${nameOf(G.animal)}。`);
  return true;
}

/** 按鍵模式：四種走路的方式（stick.js），游標移到哪個就說明哪個 */
async function keySetting() {
  const ids = Object.keys(KEY_MODES), names = ids.map((id) => KEY_MODES[id].name);
  const i = await menu(names.map((n, k) => (ids[k] === keyMode() ? `${n} ●` : n)), { x: W - 214, y: TALK.y - 140, w: 214, h: 140, rowH: 28 }, { start: ids.indexOf(keyMode()), onMove: (k) => show(KEY_MODES[ids[k]].tip) });
  if (i < 0) return;
  setKeyMode(ids[i]);
  await say(`按鍵換成「${names[i]}」了。\n用不習慣的話，按畫面上的「操作」馬上換回來。`);
}
/** 按了畫面上的「操作」：跳出這個模式怎麼用 */
addEventListener('cth-keys', () => {
  const { name, tip } = KEY_MODES[keyMode()], old = TOASTS.findIndex((t) => t.title.startsWith('按鍵：'));
  if (old >= 0) TOASTS.splice(old, 1);
  toast(`按鍵：${name}`, tip);
  TOASTS.unshift(TOASTS.pop()); // 剛剛才按的，先看這個
  sfx('blip');
});
/** 新的按鍵模式：只提醒一次 */
function keyNews() {
  try { if (localStorage.getItem('cth-keys-news')) return; localStorage.setItem('cth-keys-news', '1'); } catch { return; }
  toast('可以換按鍵模式了', '轉彎常常走過頭的話，按畫面上的「操作」，試試細步搖桿或點地圖。');
}

async function textSpeedSetting() {
  const speeds = Object.keys(TEXT_SPEEDS);
  show(`文字速度：目前是「${getTextSpeed()}」`);
  const i = await menu(speeds.map((s) => `文字速度：${s}`), { x: 150, y: TALK.y - 112, w: 170, h: 112, rowH: 28 }, { start: speeds.indexOf(getTextSpeed()) });
  if (i >= 0) {
    setTextSpeed(speeds[i]);
    await say(`文字速度改成「${speeds[i]}」了。按住 A 可以快轉。`);
  }
}

// ───────── 野生戰鬥 ─────────
const ACTIONS = ['技能', '換人', '背包', '逃跑'];
const ACTION_BOX = { x: 152, y: TALK.y, w: 168, h: TALK.h, rowH: 24, cols: 2, colW: 74, padY: 12 };
/** 真的要投降嗎？ */
async function giveUp() {
  show('真的要投降嗎？', 160);
  return (await menu(['投降', '繼續打'], { x: 180, y: TALK.y, w: 140, h: TALK.h, rowH: 24 })) === 0;
}

/** 目前的隊伍強度：野生人類和訓練家的等級都看它（規則在 levels.js） */
const power = () => teamPower(teamInds().map((x) => x.level));

async function wildBattle(areaId, force = null) {
  const w = force ?? rollWild(AREAS[areaId], Math.random, wildGrades(), power(), G.radar, RADAR_LUCK[saved('PIG') ? 'sharp' : 'normal'], G.count.lure > 0);
  const god = force?.god ? GODS[w.species] : null; // 神級人類：全世界只有一位（godTalk）
  const wild = createIndividual('human', w.species, w.level, w.gradeId, { boost: w.boost ?? 0 });
  const st = createBattle({ mode: 'wild', seed: (Math.random() * 2 ** 32) >>> 0, teams: [teamInds(), [wild]] });
  startBattleView(st, 0);
  B.ground = currentMap().look?.[AREAS[areaId]?.tile];
  B.water = ['W', '~'].includes(AREAS[areaId]?.tile);
  music(god ? 'boss' : 'battle');
  const joined = new Set([active(st, 0).uid]);
  B.onSwitch = (s, f) => s === 0 && joined.add(f.uid);
  await battleIntro();
  B.view[1].info = true;
  const e = active(st, 1);
  markSeen(e.species);
  const v = { animal: nameOf(G.animal), human: HUMANS[e.species].name };
  B.news = e.species === G.radar && !force ? ['★ 雷達要找的就是他！'] : HUMANS[e.species].news ?? null;
  const seen = !god && reaction(G.animal.wear); // 牲畜穿得太顯眼，人類會多說一句
  await say(fill(seen ? `野生的{human}出現了！\n${seen}` : pick(HUMANS[e.species].lines.appear), v));
  const rivalLine = HUMANS[e.species].rival?.[G.animal.species];
  if (rivalLine) await say(rivalLine);
  B.news = null;
  if (e.gradeId === 'A5' && !god) {
    // A5 和牛：稀有的「閃光」，要有儀式感
    sfx('caught');
    for (let k = 0; k < 3; k++) await tween(140, (t) => (fx.flash = 0.9 * (1 - t)));
    await say('★ 閃閃發亮！這是稀有的「A5和牛」！ ★');
  }
  if (recipeTo(e.species) && !force) {
    sfx('ping');
    await say(`★ 真稀有！\n${e.name}平常要用合成的，野外很難遇到。`);
  }
  if (isLocal(e.species) && !G.best[e.species]) {
    sfx('ping');
    await say(`★ 地區限定！\n${e.name}只有「${habitatsOf(e.species)[0].spot}」才抓得到。`);
  }
  if (starsOf(e.species) > 1 && !god && !G.flags['TIP:STAR']) {
    G.flags['TIP:STAR'] = true;
    await say('星星越多的人類，在球裡越會亂動。\n背包裡每一顆球旁邊，會寫節奏亂不亂。');
  }
  await summon(0, `就決定是你了，${active(st, 0).name}！`);
  B.view[0].info = true;

  for (;;) {
    const me = active(st, 0);
    show(`${me.name}\n要做什麼？`, 140);
    const act = await menu(ACTIONS, ACTION_BOX, { cancel: false });
    let action = null;
    if (act === 0) action = await chooseMove();
    else if (act === 1) {
      const slot = await chooseMember();
      if (slot !== null) action = { type: 'switch', slot };
    } else if (act === 2) {
      const r = await battleBag(true);
      if (r === 'used') action = { type: 'pass' };
      else if (r?.ball) {
        if (e.hp / e.stats.hp > 0.5) {
          await say('對方還很有活力，現在丟很可能抓不住……');
          show('還是要丟嗎？');
          if ((await menu(['還是要丟', '算了'], { x: 180, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) !== 0) continue;
        }
        let quick = false;
        if ((G.caught[e.species] ?? 0) >= QUICK_AFTER) {
          show(`${e.name}已經抓過 ${G.caught[e.species]} 隻了。`);
          quick = (await menu(['快速收服', '自己收緊'], { x: 180, y: TALK.y - 96, w: 140, h: 96, rowH: 30 }, { cancel: false })) === 0;
        }
        addItem(r.ball, -1);
        const res = await capture(e, ITEMS[r.ball], { quick });
        if (res === 'caught') {
          const ind = createIndividual('human', e.species, e.level, e.gradeId, { no: G.nextNo++ });
          const [ready] = completedBy(e.species); // 只差牠一個的配方
          G.humans.push(ind);
          markCaught(ind);
          music(null);
          jingle('capture');
          const lines = [...HUMANS[e.species].lines.caught, ...(god ? [] : GENERIC_CAUGHT)];
          await showCard(ind, fill(pick(lines), { ...v, grade: gradeOf(e.gradeId).name, no: pad3(ind.no) }));
          const other = godIn(teamInds(), ind); // 一隊只能有一位神
          if (G.team.length < TEAM_HUMANS && !other) {
            G.team.push(ind.uid);
            await say(`${v.human}加入了隊伍！`);
            // 抓到第一個人類：家畜自動退到隊伍最後面
            if (G.humans.length === 1 && teamInds().at(-1) === G.animal) await say(`${nameOf(G.animal)}退到隊伍最後面。\n從現在起，打架是人類的工作。`);
          } else await say(other ? `隊伍裡已經有${nameOf(other)}了。\n${v.human}先住進養殖場。` : `隊伍滿了。${v.human}被拴進了養殖場。`);
          if (G.count.bogo && !god) { // 買一送一券
            delete G.count.bogo;
            const twin = createIndividual('human', e.species, e.level, e.gradeId, { no: G.nextNo++ });
            G.humans.push(twin);
            markCaught(twin);
            await say(`「買一送一！」${v.human}拿出手機，\n揪了一個同事過來。編號 ${pad3(twin.no)}，送進養殖場了。`);
          }
          // 回到地圖時的提示：雷達關掉了、可以去合成了
          if (ready) toast('★ 合成的材料齊了！', `${HUMANS[ready.a].name}＋${HUMANS[ready.b].name}\n去合成工廠看看會變成誰。`, C.win);
          else if (G.radar === e.species) toast(`抓到${e.name}了！`, '雷達先關掉。想找下一隻，再打開選單的「雷達」。');
          if (G.radar === e.species) G.radar = null;
          scene = 'battle';
          return afterBattle(joined, expReward(e));
        }
        // 收服失敗：人類撐破球，戰鬥繼續，這一回合換對方出手
        await say(fill(pick(HUMANS[e.species].lines.breakout), v));
        if (r.ball === 'GOD_BALL') {
          addItem('GOD_CRACK', 1);
          save();
          await say('神級寶貝球裂了一條縫，不能再丟了。\n先收進背包。拿去超商，花點錢能修好。');
        }
        action = { type: 'pass' };
      }
    } else {
      await say(TEXT.run);
      return afterBattle(joined, 0);
    }
    if (!action) continue;

    await play(runTurn(st, [action, chooseAiAction(st, 1)]));
    if (st.winner === 0) {
      music(null);
      jingle('victory');
      if (god) await say(god.leave);
      else for (const s of TEXT.humanFainted.slice(1)) await say(fill(s, v));
      const coins = e.level * (god ? 20 : 3);
      G.money += coins;
      await say(god ? `地上掉了 ${coins} 元香油錢。` : `野生人類掉了 ${coins} 元零錢。`);
      return afterBattle(joined, expReward(e));
    }
    if (st.winner === 1) {
      for (const s of TEXT.playerFainted.slice(1)) await say(fill(s, v));
      return afterBattle(joined, 0, true);
    }
    if (st.need.includes(0)) {
      const slot = await chooseMember({ forced: true });
      await play(replace(st, [slot, null]));
    }
  }
}

// ───────── 訓練家對戰（道館）─────────
async function trainerTalk(tr) {
  if (G.flags[tr.id]) {
    if (tr.champion && finalOpen()) return finaleAgain();
    const re = rematchOf(tr.id); // 再戰天王：先聽他說最近過得怎樣
    if (re?.rank) return rematch(tr, re);
    for (const line of re?.done ?? tr.after) await say(withAnimal(line));
    return;
  }
  const card = missionOf(tr.id);
  if (card && !missionDone(card)) return say(withAnimal(MISSIONS[card].no)); // 任務卡還沒集滿
  for (const line of tr.intro) await say(withAnimal(line));
  if (!teamInds().some((ind) => hpOf(ind)[0] > 0)) {
    await say('你的隊伍都倒下了，先去便當店休息吧。');
    return;
  }
  await trainerBattle(tr);
}

/** 回來找打贏過的天王再比一場：贏了徽章鑲銀框、金框 */
async function rematch(tr, { rank, talk }) {
  for (const line of talk) await say(withAnimal(line));
  if (!teamInds().some((ind) => hpOf(ind)[0] > 0)) return say('你的隊伍都倒下了，先去便當店休息吧。');
  show(`牠好像變強了。要再比一場嗎？\n（贏了，${tr.badge}會鑲上${MEDAL[rank].name}框）`);
  if ((await menu(['再比一場', '不用了'], { x: 200, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) !== 0) return clearText();
  await trainerBattle(rematchTrainer(tr, rank));
}

/**
 * 打贏回傳 true。tr.rescue：救援劇情的小 Boss（覺醒的人類）。
 * tr.lift：101 層挑戰的一層 { bg 背景, ghost 對手是倒影 }，對手的隊伍已經準備好放在 tr.foes；輸了留在電梯前面，不送回便當店。
 * 投降：沒有經驗值，體力維持打到一半的樣子，留在原地（電梯裡的話就回到一樓），對手還在，隨時可以再打。
 */
async function trainerBattle(tr) {
  const r = tr.rescue, lift = tr.lift, played = new Set();
  let foes = tr.foes;
  if (!foes) {
    // 等級看隊伍決定。第一次挑戰時記下來：打輸回去練功再來，對手不會馬上跟著變強
    const key = `LV:${tr.id}`, base = trainerPower(power(), G.flags[key] ?? null);
    G.flags[key] ??= base;
    const levels = trainerLevels(tr.team, base);
    foes = tr.team.map((t, i) => createIndividual(t.kind ?? 'human', t.species, levels[i], t.gradeId, { ...(t.awake && { awake: true }), ...(t.boost && { boost: t.boost }) }));
  }
  const st = createBattle({ mode: 'trainer', seed: (Math.random() * 2 ** 32) >>> 0, teams: [teamInds(), foes], trick: tr.trick && { id: tr.trick, rank: tr.rank ?? 0 } });
  const pet = st.sides[0].team.findIndex((f) => f.kind === 'animal' && f.hp > 0);
  if (r && pet >= 0) st.sides[0].active = pet; // 覺醒的人類只怕家畜，自己先上
  const face = faceOf(tr); // 魔王：先出一張登場圖卡
  if (face) {
    clearText();
    music('boss');
    scene = 'boss';
    await bossCard(face);
  }
  startBattleView(st, 0, r ? null : tr.sprite);
  endBossCard();
  if (r) B.pet = { ...r, over: 0 };
  if (tr.bg) B.bg = tr.bg;
  Object.assign(B, lift);
  const joined = new Set([active(st, 0).uid]);
  const meet = (f) => f.kind === 'human' && markSeen(f.species);
  B.onSwitch = (s, f) => (s === 0 ? joined.add(f.uid) : meet(f));
  music(r || tr.boss || (tr.leader && tr.reward >= 1000) ? 'boss' : 'trainer');
  // 雙方先亮相，再各自丟球派人類上場
  await battleIntro(!!lift || !!face);
  if (r) {
    await say(`${tr.name}擋在${r.name}前面！`);
    if (!G.flags.AWAKE) await say('★ 他是「覺醒的人類」！\n屬性對他沒有用，只有家畜打他才會痛。');
    G.flags.AWAKE = true;
    if (pet >= 0) await say(`這一場，${active(st, 0).name}自己上！`);
  } else {
    if (!lift && !face) await say(`${tr.name}向你挑戰！`);
    const sent = `${tr.name}派出了${active(st, 1).name}！`;
    if (B.thrower[1]) await summon(1, sent); else await say(sent);
  }
  B.view[1].info = true;
  meet(active(st, 1));
  if (st.trick) {
    const T = TRICKS[tr.trick], flag = `TRICK:${tr.trick}`;
    B.trick = { ...st.trick };
    sfx('clank');
    if (!face) await say(T.intro); // 圖卡上已經寫了
    if (!G.flags[flag]) await say(T.hint);
    G.flags[flag] = true;
  }
  await summon(0, `就決定是你了，${active(st, 0).name}！`);
  B.view[0].info = true;

  for (;;) {
    const me = active(st, 0);
    show(`${me.name}\n要做什麼？`, 140);
    const act = await menu([...ACTIONS.slice(0, 3), '投降'], ACTION_BOX, { cancel: false });
    let action = null;
    if (act === 0) action = await chooseMove();
    else if (act === 1) {
      const slot = await chooseMember();
      if (slot !== null) action = { type: 'switch', slot };
    } else if (act === 2) {
      if ((await battleBag(false, r && '他是醒著的，寶貝球關不住他！')) === 'used') action = { type: 'pass' };
    } else if (await giveUp()) {
      music(null);
      sfx('swish');
      await say(fill(r ? QUIT.rescue : lift ? (lift.ghost ? QUIT.mirror : QUIT.lift) : QUIT.trainer, { animal: nameOf(G.animal), foe: tr.name, pet: r?.name }));
      await afterBattle(joined, 0, !!lift, { stay: true });
      return false;
    }
    if (!action) continue;

    await play(runTurn(st, [action, chooseAiAction(st, 1)]));
    if (r && st.winner === null) await rescueScene(r, played);
    if (st.winner === 0) {
      music(null);
      jingle('victory');
      for (const line of tr.win ?? []) await say(withAnimal(line));
      if (tr.id) G.flags[tr.id] = true;
      if (tr.reward) {
        G.money += tr.reward;
        sfx('caught');
        const more = Object.entries(tr.gift ?? {}).map(([id, n]) => { addItem(id, n); return `\n還有 ${n} 包${ITEMS[id].name}！`; }).join('');
        await say(`得到了 ${tr.reward} 元！${more}`);
      }
      if (tr.badge) {
        G.flags[`BADGE:${tr.badge}`] = true;
        jingle('badge');
        await showBadge(badgeOf(tr.badge), () => say(tr.rank ? `★ 「${tr.badge}」鑲上了${MEDAL[tr.rank].name}框！ ★` : `★ 得到了「${tr.badge}」！ ★\n打開選單的「徽章盒」，可以翻到背面看。`));
      }
      await wearGifts();
      const exp = Math.round(foes.reduce((sum, f) => sum + f.level * 6, 0) * (tr.exp ?? 1.5));
      await afterBattle(joined, exp, false, { brief: !!lift });
      if (CARDS[tr.id]) await playCard(tr.id);
      if (tr.champion && finalOpen()) await finale();
      return true;
    }
    if (st.winner === 1) {
      await say(r ? `${tr.name}：「把火關小……牠會回來的。\n到那時候……一起煮！」` : lift ? '全隊都倒下了……\n電梯把大家送回了一樓。' : tr.lose ?? `${tr.name}：「下次再來挑戰吧！」`);
      if (st.trick) await say(TRICKS[tr.trick].hint);
      const stay = !!lift || !!tr.stay;
      if (!stay) for (const s of TEXT.playerFainted.slice(2)) await say(fill(s, { animal: nameOf(G.animal) }));
      await afterBattle(joined, 0, true, { stay });
      return false;
    }
    if (st.need.length) {
      const mine = st.need.includes(0) ? await chooseMember({ forced: true }) : null;
      const theirs = st.need.includes(1) ? aliveSlots(st, 1)[0] : null;
      await play(replace(st, [mine, theirs]));
    }
  }
}

// ───────── 主線故事（文字在 data/story.js，規則在 story.js）─────────
/** 打贏一站：看那一站的圖卡（天王的陷阱、他留下的線索） */
async function playCard(id) {
  G.flags[`CARD:${id}`] = true;
  save();
  music(mapSong());
  await playStory(CARDS[id].pages, CARDS[id].title);
  scene = 'world';
}

/** 勁敵擋在天王前面：聊幾句就打。打贏了牠留下一壺茶，幫大家補滿 */
async function rivalTalk({ n, map }) {
  const R = rivalOf(), stand = [[rivalId(), 306, 3.4]];
  for (const line of n > 1 && G.flags['MET:RIVAL'] ? R.second : R.first) await say(withAnimal(line));
  G.flags['MET:RIVAL'] = true;
  save();
  if (!teamInds().some((ind) => hpOf(ind)[0] > 0)) return say('你的隊伍都倒下了，先去便當店休息吧。');
  if (!(await trainerBattle({ ...rivalTrainer(n), win: [R.win[n - 1]] }))) return;
  healAll();
  save();
  jingle('rest');
  await playStory([[map, R.places[map], stand], [map, TEA, [['#tea', 306, 2]]]], R.name);
  scene = 'world';
}

/** 神級人類：第一次見面先聊幾句，想打再打。用神級寶貝球抓到，祂就住進養殖場 */
async function godTalk(id) {
  const g = GODS[id], { name } = HUMANS[id], title = `神級人類　${name}`;
  if (!G.flags[`MET:${id}`]) {
    music('boss');
    await playStory(g.meet.map((t) => [g.art, t]), title);
    G.flags[`MET:${id}`] = true;
    save();
    scene = 'world';
    if (!itemCount('GOD_BALL')) for (const t of GOD_TIPS) await say(t);
  } else await say(g.again);
  if (!teamInds().some((ind) => hpOf(ind)[0] > 0)) return say('你的隊伍都倒下了，先去休息吧。');
  const n = itemCount('GOD_BALL');
  show(n ? `要挑戰${name}嗎？\n（神級寶貝球 ×${n}）` : `要挑戰${name}嗎？\n（沒有神級寶貝球，只能先打打看）`);
  if ((await menu(['挑戰', '等一下'], { x: 180, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) !== 0) return clearText();
  await wildBattle(null, { species: id, level: Math.max(5, Math.min(LEVEL_CAP, power() + 2)), gradeId: 'A5', boost: g.boost, god: true });
  if (!ownsGod(id)) return;
  music('ranch');
  await playStory([['RANCH', g.home, [[id, W / 2, 4.4]]]], title);
  scene = 'world';
}

/** 路人支線：有人自己跑過來，聊幾句，二選一（data/sides.js） */
async function sideStory(s) {
  await visit(s.who, s.big);
  await sleep(220);
  const art = s.bg ?? G.pos.map, pages = (list) => list.map((t) => [art, t, s.cast]);
  const hold = () => { inStory(art, s.title); STORY.cast = s.cast; STORY.t0 = -9999; }; // 停在同一個畫面，不用再滑進來一次
  await playStory(pages(s.ask), s.title);
  hold();
  show(s.question);
  const i = await menu(s.pick.map((p) => p.label), { x: 8, y: TALK.y - 94, w: 156, h: 88, rowH: 32 }, { cancel: false }), p = s.pick[i];
  await playStory(pages(p.say), s.title);
  G.flags[`SIDE:${s.id}`] = i + 1;
  if (p.money) G.money += p.money;
  for (const [id, n] of Object.entries(p.items ?? {})) addItem(id, n);
  if (p.heal) healAll();
  const pet = s.pet && joinPet(s.pet);
  save();
  hold();
  if (p.heal) { jingle('rest'); await say('大家都吃飽了。\n隊伍的體力和招式次數全部回滿！'); }
  const got = [...Object.entries(p.items ?? {}).map(([id, n]) => `${ITEMS[id].name} ×${n}`), ...(p.money ? [`${p.money} 元`] : [])];
  if (got.length) { sfx('caught'); await say(`得到了${got.join('、')}！`); }
  if (pet) {
    await say(s.join);
    jingle('levelup');
    await say(`★ ${ANIMALS[s.pet].name}住進了養殖場！ ★\n去找牠聊聊，可以換牠當主角。`);
  }
  if (p.human) {
    const ind = createIndividual('human', p.human.species, Math.max(1, power()), p.human.gradeId, { no: G.nextNo++, boost: p.human.boost ?? 0 });
    G.humans.push(ind);
    markCaught(ind);
    const room = G.team.length < TEAM_HUMANS;
    if (room) G.team.push(ind.uid);
    save();
    jingle('capture');
    await showCard(ind, `${nameOf(ind)}錄取了！${room ? '他已經站到隊伍裡了。' : '他先住進養殖場。'}`);
    for (const t of s.after ?? []) await say(t);
  }
  STORY = null;
  scene = 'world';
  music(mapSong());
  await visit(s.who, s.big, false);
}

/** 住在養殖場的牲畜：聊一句，也可以換牠當主角 */
async function petTalk(id) {
  await say(PETS[id].talk);
  show(`要換${ANIMALS[id].name}當主角嗎？`);
  const i = await menu(['換牠上場', '幫牠換衣服', '不用了'], { x: 176, y: TALK.y - 126, w: 144, h: 118, rowH: 32 });
  if (i === 1) {
    scene = 'wear';
    await wearScreen(G.barn.find((x) => x.species === id));
    save();
    scene = 'world';
  }
  if (i !== 0) return clearText();
  const old = nameOf(G.animal);
  swapHero(id);
  save();
  jingle('levelup');
  await say(`${old}拍了拍${nameOf(G.animal)}的背，別過頭去：\n「外面就交給你了……記得，帶人回來！」`);
}

/** 夾娃娃機：沒中就再來，連續沒中 5 次一定中 */
async function clawTalk() {
  if (!G.flags['MET:CLAW']) for (const line of CLAW.first) await say(line);
  G.flags['MET:CLAW'] = true;
  for (;;) {
    show(`投 ${CLAW.price} 元夾一次嗎？（有 ${G.money} 元）\n保證取物：再 ${clawLeft()} 次`);
    if ((await menu(['投錢', '不玩了'], { x: 200, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) !== 0) return clearText();
    if (G.money < CLAW.price) return say('零錢不夠。裡面的人類幫你翻了翻口袋，\n他也沒有。');
    G.money -= CLAW.price;
    const won = claw();
    if (won) addItem(won[0], won[1]);
    save();
    show('爪子慢慢下去……');
    for (let k = 0; k < 4; k++) { await sleep(260); sfx('motor'); }
    if (!won) { sfx('drop'); await say(pick(CLAW.miss)); continue; }
    jingle('levelup');
    await say(fill(CLAW.hit, { item: `${ITEMS[won[0]].name} ×${won[1]}` }));
  }
}

const inStory = (art, title) => { scene = 'story'; STORY = { img: battleBg(art), prev: null, t0: performance.now(), title }; };

/** 最後一晚：垃圾車旁邊遇到他 → 勁敵擋在前面 → 標籤的真相 → 二選一 → 天王交出鑰匙 */
async function finale() {
  const { title, meet, lost } = FINALE, R = rivalOf(), stand = [[rivalId(), 320, 2.9]];
  healAll();
  save();
  if (!G.flags['RIVAL:3']) {
    await playStory([...meet, ['FIN_MEET', R.block, stand]], title);
    if (!(await trainerBattle({ ...rivalTrainer(3), bg: 'STREET', stay: true }))) { scene = 'world'; return say(lost); }
  }
  music('garbage');
  await playStory([['FIN_MEET', R.last, stand], ...FINALE.truth], title);
  return lastChoice();
}

/** 要不要咬那一口。破關之後可以找唐先生再選一次，看另一個結局 */
async function lastChoice() {
  const { title, choices } = FINALE;
  music('garbage');
  inStory('FIN_MEET', title);
  show(withAnimal(FINALE.ask));
  const i = await menu(choices.map((c) => c.pick), { x: 196, y: TALK.y - 94, w: 180, h: 88, rowH: 32 }, { cancel: false });
  const end = choices[i], first = !G.flags.FINAL;
  const cast = end.walk && [[`${rivalId()}_UP`, 212, 2.3], [`${G.animal.species}_UP`, 286, 2.6]];
  await playStory(end.pages.map(([art, t]) => [art, t, cast || undefined]), title);
  music('champion');
  await playStory(FINALE.keys, title);
  G.flags.FINAL = G.flags.CHAMPION = G.flags[`TRUE:${i}`] = true;
  save();
  inStory('FIN_KEYS', title);
  if (first) await say(withAnimal('★ 恭喜！{animal}成為了新的牧場之王！ ★'));
  await say(`★ 主線結局 ${i + 1}／${choices.length}「${end.name}」 ★`);
  if (!choices.every((_, k) => G.flags[`TRUE:${k}`])) await say('（唐先生在台北車站外面喝茶。\n找他聊聊，可以看另一個結局。）');
  STORY = null;
  scene = 'world';
}

/** 打贏老鷹、但最後一晚還沒走完：跟老鷹說一聲，搭電梯下去 */
async function finaleAgain() {
  show(FINALE.again);
  if ((await menu(['下樓', '等一下'], { x: 200, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) !== 0) return;
  return finale();
}

async function tangTalk() {
  for (const line of TANG_TALK) await say(line);
  show(TANG_ASK);
  if ((await menu(['再走一次', '不用了'], { x: 200, y: TALK.y - 96, w: 140, h: 96, rowH: 30 })) === 0) return lastChoice();
}

/**
 * 戰鬥結束：體力和 PP 帶回個體（到便當店才補滿）；
 * 沒倒下的參戰者拿經驗值；全滅就回到最後休息的便當店（stay：補滿之後留在原地）。
 * 已經滿級的隊員不用念經驗值。brief：經驗值合成一句講完（101 層挑戰要連打很多場）
 */
async function afterBattle(joined, exp, wiped = false, { stay = false, brief = false } = {}) {
  scene = 'battle';
  G.count.battles = (G.count.battles ?? 0) + 1;
  for (const f of B.st.sides[0].team) {
    const ind = findInd(f.uid);
    if (!ind) continue;
    ind.hp = f.hp;
    ind.pp = [...f.pp];
  }
  const grew = new Set(); // 這一場升級的隊員
  if (exp > 0) {
    // 沒上場的隊員在旁邊看、倒下的躺著看，也學到一半（救出蔥花之後是全部）；合成一句講完，隊伍變大才不用多按好幾次 A。
    // 倒下的也有份：不然常常倒下的隊員會越落後越打不動，對手卻一直跟著最強的那隻變強
    const mine = B.st.sides[0].team.filter((f) => findInd(f.uid)), half = saved('COW') ? exp : Math.ceil(exp / 2);
    const grows = (f) => findInd(f.uid).level < LEVEL_CAP;
    const fought = mine.filter((f) => f.hp > 0 && joined.has(f.uid) && grows(f)), watched = mine.filter((f) => !(f.hp > 0 && joined.has(f.uid)) && grows(f));
    const lying = watched.filter((f) => f.hp <= 0).length, how = !lying ? '在旁邊看' : lying === watched.length ? '躺著看' : '站著和躺著看';
    if (brief && mine.some(grows)) await say(`打贏了！上場的隊員\n各得到 ${exp} 點經驗值！`);
    for (const f of [...fought, ...watched]) {
      const ind = findInd(f.uid), got = fought.includes(f) ? exp : half;
      const oldMax = makeFighter(ind, 0, 0).stats.hp;
      if (!brief && (fought.includes(f) || watched.length === 1)) await say(fill(TEXT.expGain, { animal: f.name, exp: got }));
      else if (!brief && f === watched[0]) await say(`${how}的 ${watched.length} 隻隊員，\n每隻也得到了 ${half} 點經驗值！`);
      for (const lv of gainExp(ind, got)) {
        grew.add(ind.uid);
        jingle('levelup');
        await say(fill(TEXT.levelUp, { animal: f.name, level: lv }));
        for (const m of movesLearnedAt(ind.kind, ind.species, lv)) await learnMove(ind, m);
      }
      const newMax = makeFighter(ind, 0, 0).stats.hp;
      if (ind.hp) ind.hp = Math.min(newMax, ind.hp + newMax - oldMax); // 升級多出來的體力直接加上去（倒下的還是倒下）
    }
    if (upgraded('FEEDER')) for (const ind of benchHumans()) gainExp(ind, Math.ceil(exp * FEED_SHARE)); // 自動餵食機：養殖場裡的也在長大，不用多按 A
  }
  if (wiped) {
    healAll();
    if (!stay) await appear(G.respawn);
  } else soup(teamInds(), (ind) => makeFighter(ind, 0, 0).stats.hp);
  save();
  if (exp > 0 && !wiped && !stay) for (const ind of teamInds()) {
    const to = careerAfterBattle(ind, { leveled: grew.has(ind.uid), water: B.water });
    if (to) await careerTalk(ind, to);
  }
  return wiped ? 'lose' : 'done';
}

/** 社會新鮮人過夠了那種日子：問一聲，變身，學新的招式 */
async function careerTalk(ind, to) {
  const back = scene, was = nameOf(ind);
  stageEvolve(ind.species, to, G.pos.map);
  scene = 'evolve';
  for (const line of CAREERS[to].why) await say(line);
  show(`${was}的樣子怪怪的……\n要讓他去嗎？`);
  const held = (await menu(['讓他去', '拉住他'], { x: 220, y: TALK.y - 96, w: 140, h: 96, rowH: 30 }, { cancel: false })) === 1;
  clearText();
  if (held) {
    holdBack(ind);
    save();
    await say(HOLD);
  } else {
    music(null);
    await playEvolve(() => jingle('badge'));
    turnInto(ind, to);
    markCaughtSpecies(ind);
    save();
    await say(`${was}變成了「${HUMANS[to].name}」！\n${GROWN}`);
    for (const m of HUMANS[to].moves) await learnMove(ind, m);
    save();
    if (back === 'world') music(mapSong());
  }
  closeEvolve();
  scene = back;
}

/** 學新招：有空位就直接學會，滿 4 招時開「換招式」畫面問玩家。學過的招都會留著 */
function learnMove(ind, id) {
  const back = scene;
  return learnFlow(ind, id, { enter: () => (scene = 'moves'), leave: () => (scene = back) });
}

async function capture(e, ballItem = ITEMS.BALL, { quick = false } = {}) {
  await say(`${active(B.st, 0).name}丟出了${ballItem.name}！`, { wait: false });
  await sleep(250);
  sfx('throw');
  const p = POS.top;
  const sx = POS.bottom.x + 80, sy = POS.bottom.y + 70, tx = p.x + 56, ty = p.y + 58;
  B.ball = { x: sx, y: sy, r: 6, mode: 'fly' };
  await tween(520, (k) => {
    B.ball.x = sx + (tx - sx) * k;
    B.ball.y = sy + (ty - sy) * k - Math.sin(k * Math.PI) * 80;
  });
  sfx('boing');
  B.ball.mode = 'wrap';
  await tween(320, (k) => (B.ball.r = 6 + 56 * ease(k)));

  const capOpts = {
    hpRatio: e.hp / e.stats.hp,
    asleep: e.status === 'sleep',
    strength: HUMANS[e.species].strength,
    gradeStruggle: gradeOf(e.gradeId).struggle,
    ball: ballItem.struggle * (saved('GOAT') ? CALM : 1),
    chaos: chaosOf(ballItem.star, starsOf(e.species)),
  };
  const cap = createCapture(capOpts);
  let result;
  if (quick) {
    // 快速收服：不用按，球自己收緊，用機率決定
    show('快速收服中……');
    for (let i = 0; i < 3; i++) {
      sfx('rock');
      await tween(280, (k) => (B.ball.squash = Math.sin(k * Math.PI * 2) * 0.12));
      await tween(260, (k) => (B.ball.r = 62 - 8 * (i + k)));
    }
    result = Math.random() < quickChance(capOpts) ? 'caught' : 'escaped';
    B.ball.squash = 0;
    clearText();
  }
  clearText();
  if (!quick) { B.cap = cap; B.squeeze = 0; await sleep(400); }
  result ??= await new Promise((res) => {
    let last = performance.now();
    const f = (k) => {
      if (k !== 'A') return;
      const how = press(cap);
      if (!how) return;
      B.squeeze = how === 'perfect' ? 1.6 : how === 'good' ? 1.1 : 0.5;
      sfx(how === 'perfect' ? 'ping' : how === 'good' ? 'squeeze' : 'rock');
    };
    waiters.add(f);
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(cap, dt);
      B.squeeze = Math.max(0, B.squeeze - dt * 6);
      B.ball.r = 62 - 26 * cap.tight;
      if (cap.result) { waiters.delete(f); res(cap.result); } else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  const v = B.view[1];
  if (result === 'caught') {
    const r0 = B.ball.r;
    await tween(380, (k) => {
      B.ball.r = r0 + (9 - r0) * ease(k);
      v.scale = Math.max(0.05, B.ball.r / 62);
    });
    v.vis = false;
    B.cap = null;
    B.ball.mode = 'closed';
    sfx('rock');
    const y0 = B.ball.y;
    await tween(300, (k) => (B.ball.y = y0 + (p.y + 102 - y0) * k * k));
    show(`（球裡面）\n「${pick(INSIDE)}」`); // 關起來之後，裡面還在講話
    for (let i = 0; i < 3; i++) {
      await sleep(350);
      sfx('rock');
      await tween(260, (k) => (B.ball.squash = Math.sin(k * Math.PI * 2) * 0.25));
    }
    sfx('caught');
    fx.stars = [0, 1, 2].map((i) => ({ x: B.ball.x - 20 + i * 20, y: p.y + 78 }));
    await tween(500, (k) => fx.stars.forEach((s, i) => (s.y = p.y + 84 - k * 20 - i * 3)));
    await sleep(200);
    fx.stars = [];
    clearText();
    return 'caught';
  }
  sfx('pop');
  B.cap = null;
  B.ball.mode = 'burst';
  B.ball.t = 0;
  await tween(320, (k) => (B.ball.t = k));
  B.ball = null;
  // 撐破球之後人類還在場上，抖一下表示掙脫
  await tween(300, (k) => (v.x = Math.sin(k * Math.PI * 4) * 6));
  v.x = 0;
  return 'escaped';
}

// ───────── 連線 PK ─────────
async function chooseCode() {
  LOBBY.editing = true;
  LOBBY.pos = 0;
  show('上下改數字，左右移動，A 確定。');
  for (;;) {
    const k = await waitKey(['UP', 'DOWN', 'LEFT', 'RIGHT', 'A', 'B']);
    const d = LOBBY.digits;
    if (k === 'UP') d[LOBBY.pos] = (d[LOBBY.pos] + 1) % 10;
    if (k === 'DOWN') d[LOBBY.pos] = (d[LOBBY.pos] + 9) % 10;
    if (k === 'LEFT') LOBBY.pos = (LOBBY.pos + 3) % 4;
    if (k === 'RIGHT') LOBBY.pos = (LOBBY.pos + 1) % 4;
    sfx('move');
    if (k === 'A' || k === 'B') {
      LOBBY.editing = false;
      return k === 'A';
    }
  }
}

async function pvpLobby() {
  scene = 'lobby';
  LOBBY = { digits: [0, 0, 0, 0], pos: 0, editing: false };
  show('檢查連線中……');
  if (!(await canConnect())) {
    await say('這個畫面沒辦法連線。請用 Claude 打開遊戲網址，朋友也要有權限打開同一個網址。');
    LOBBY = null;
    return;
  }
  show('要開房間還是加入朋友的房間？');
  const i = await menu(['開新房間', '輸入房號'], { x: 160, y: TALK.y, w: 160, h: TALK.h, rowH: 24 });
  if (i < 0) { LOBBY = null; return; }
  show('要打哪一種？（兩個人要選一樣的）');
  const m = await menu(['公平賽', '無差別賽'], { x: 160, y: TALK.y, w: 160, h: TALK.h, rowH: 24 });
  if (m < 0) { LOBBY = null; return; }
  LOBBY.mode = m === 0 ? 'fair' : 'open';
  await say(m === 0 ? '公平賽：全部 Lv.50，肉質和強化都不算，只比隊伍搭配。' : '無差別賽：全部 Lv.50，肉質和強化照算。');
  if (i === 0) LOBBY.digits = [0, 0, 0, 0].map(() => Math.floor(Math.random() * 10));
  else if (!(await chooseCode())) { LOBBY = null; return; }
  const code = LOBBY.digits.join('');

  let opp = null;
  const conn = await openRoom(`${LOBBY.mode}-${code}`, (p) => (opp = p));
  if (!conn) {
    await say('連不上房間，請稍後再試。');
    LOBBY = null;
    return;
  }
  const nonce = randomId(12);
  const mine = myPresence({ nonce, team: teamInds(), mode: LOBBY.mode });
  conn.setMine(mine);
  try {
    for (;;) {
      show(`${LOBBY.mode === 'fair' ? '公平賽' : '無差別賽'}房號 ${code}。把房號和模式告訴朋友，等待對手加入……（B 離開）`);
      const r = await waitUntil(() => opp && opp.nonce, { cancel: true });
      if (r === 'cancel') return;
      const check = checkOpponent(opp);
      if (check.ok) break;
      if (check.reason === 'version') {
        await say('雙方的遊戲版本不同，請兩邊都重新整理網頁再試一次。');
        return;
      }
      await say('對手的隊伍資料有問題，沒辦法開打。');
      return;
    }
    sfx('ping');
    await say('對手來了！');
    await pvpBattle(conn, mine, () => opp);
  } finally {
    conn.close();
    LOBBY = null;
  }
}

async function pvpBattle(conn, mine, getOpp) {
  const opp0 = getOpp();
  const { state: st, mySide } = setupBattle(mine, opp0);
  startBattleView(st, mySide);
  music('trainer');
  await battleIntro();
  const sent = `對手派出了${active(st, 1 - mySide).name}！`;
  if (B.thrower[1 - mySide]) await summon(1 - mySide, sent); else await say(sent);
  B.view[1 - mySide].info = true;
  await summon(mySide, `就決定是你了，${active(st, mySide).name}！`);
  B.view[mySide].info = true;
  const acts = [];
  const sameOpp = () => getOpp()?.nonce === opp0.nonce;

  for (let k = 0; st.winner === null; k++) {
    let a = null;
    if (mustChoose(st, mySide)) {
      if (st.need.length) a = { type: 'switch', slot: await chooseMember({ forced: true }) };
      else {
        for (;;) {
          show(`${active(st, mySide).name}\n要做什麼？`, 140);
          const c = await menu(['技能', '換人', '投降'], ACTION_BOX, { cancel: false });
          if (c === 0) a = await chooseMove();
          if (c === 1) {
            const slot = await chooseMember();
            if (slot !== null) a = { type: 'switch', slot };
          }
          if (c === 2 && (await giveUp())) a = { type: 'forfeit' };
          if (a) break;
        }
      }
    }
    acts.push(encodeAct(a));
    conn.setMine({ ...mine, acts });

    // 等對手這一步的選擇；對手斷線就等他回來（最多 60 秒）
    for (;;) {
      show('等待對手……');
      const r = await waitUntil(() => !sameOpp() || getOpp().acts?.length > k, { timeoutMs: 15000 });
      if (r === 'ok' && sameOpp()) break;
      show('對手好像斷線了，等他回來……（B 放棄）');
      const back = await waitUntil(() => sameOpp() && getOpp().acts?.length > k, { cancel: true, timeoutMs: 60000 });
      if (back === 'ok') break;
      await say('對手離開了，這場不算。');
      return;
    }
    const raw = [];
    raw[mySide] = acts[k];
    raw[1 - mySide] = getOpp().acts[k];
    const step = stepActions(st, raw);
    clearText();
    await play(st.need.length ? replace(st, step) : runTurn(st, step));
  }

  if (st.winner === mySide) {
    G.pvp.w++;
    sfx('caught');
    await say('你贏了！人類就是要這樣養。');
  } else if (st.winner === -1) {
    G.pvp.d++;
    await say('平手。雙方的人類都累倒了。');
  } else {
    G.pvp.l++;
    await say('你輸了……回養殖場再練練吧。');
  }
  save();
}

// ───────── 啟動 ─────────
async function boot() {
  try { sessionStorage.removeItem('cth-retry'); } catch {} // 程式都載到了（見 index.html 的自動重試）
  await Promise.all([loadFont(), loadArt(), loadScenes()]);
  loadFx(); // 特效圖在背景載入，不拖慢標題畫面
  loadBadges();
  loadItems();
  loadWear();
  requestAnimationFrame(render);
  // 檢查美術用：網址加 ?test-battle=代號，直接跟那隻人類打
  const t = new URLSearchParams(location.search).get('test-battle');
  if (t && HUMANS[t]) {
    if (!load()) newGame('PIG');
    AREAS.__TEST = { name: '測試', encounters: [{ species: t, weight: 1, levels: [5, 5] }] };
    return wildBattle('__TEST');
  }
  titleScreen();
}
boot();

// 自動測試用：網址加上 #debug 才會開放
if (location.hash === '#debug') {
  window.__cth = {
    G,
    DATA_VERSION,
    data: { ANIMALS, HUMANS },
    get scene() { return scene; },
    setScene: (s) => { scene = s; },
    get menu() { return UI.menu?.items; },
    get text() { return UI.text?.lines.join(''); },
    get battle() { return B; },
    get story() { return STORY; },
    // 直接跳到某一段來測：__cth.go(() => __cth.fn.wildBattle('TPE_PLAZA_POND'))，做完回到地圖
    fn: { settings, keySetting, wearScreen: async (ind) => { scene = 'wear'; await wearScreen(ind ?? G.animal); }, wearGifts, teamScreen, wildBattle, speciesDex, trainerBattle, rivalTalk, finale, playCard, tangTalk, ranchMenu, shopMenu, trainerTalk, sideStory, petTalk, clawTalk, careerTalk, talk, arrive, playStage, playStory, climb, lastChoice, topOfTower },
    go: async (f) => { await f(); scene = 'world'; },
    at: async (map, x, y, dir = 'DOWN') => { await needRoom(map); placeAt({ map, x, y, dir }); }, // 把主角放到某一格
    play: (f) => { OW.jump = f; }, // 站在地圖上時用這個：演完才回到地圖，按鍵不會兩邊都收到
  };
}
