// 技能資料表。新增技能只要在這裡加一筆。
// kind: 'attack' 攻擊 / 'status' 變化技
// element: 'FIRE' | 'EARTH' | 'WIND' | 'WATER' | null（無屬性）
// effect（可選）：
//   { heal: 0.4 }                         回復最大體力 40%
//   { stat: 'def', stages: 1, target: 'self' }   能力變化（atk/def/acc）
//   { status: 'sleep', target: 'foe' }    異常狀態（sleep 睡著 / burn 燒傷）
//   chance：附加效果的機率（攻擊技用），省略就是 100%
// hits: [最少, 最多] 連續攻擊次數
// pp：一場戰鬥裡可以用幾次（跟寶可夢一樣），用完就不能再用
// recoil：使用者自己受到最大體力多少比例的反作用力傷害
// drain：打出傷害的多少比例回到自己身上
// priority：先制度，數字大的先出手（預設 0），一樣才比速度
// accuracy: null 代表必中
// effect.limit：這招最多只能把能力變化疊到幾段（例如 2 = 最多降兩次）
// effect.rest：回血後自己睡著幾回合
// text：使用後的額外描述，{user} 使用者、{foe} 對手

export const MOVES = {
  // 所有招式都用完時自動使用
  STRUGGLE: {
    name: '垂死掙扎', kind: 'attack', element: null, pp: 0, power: 50, accuracy: 100, recoil: 0.25,
    text: '{user}已經沒有招式可以用了！',
  },

  // ── 家畜 ──
  RAMMING: { name: '蠻牛衝撞', kind: 'attack', element: null, pp: 15, power: 60, accuracy: 90 },
  RUMINATE: {
    name: '反芻', kind: 'status', element: null, pp: 5, accuracy: 100,
    effect: { heal: 0.4 },
    text: '{user}把早上吃的草吐出來，再嚼了一次。',
  },
  BODY_SLAM: { name: '肉彈壓頂', kind: 'attack', element: null, pp: 20, power: 50, accuracy: 100 },
  MUD_BATH: {
    name: '滾泥巴', kind: 'status', element: null, pp: 10, accuracy: 100,
    effect: { stat: 'def', stages: 1, target: 'self' },
    text: '{user}全身裹滿泥巴。順便完成了醃料步驟。',
  },
  HEADBUTT: { name: '頭槌', kind: 'attack', element: null, pp: 20, power: 45, accuracy: 100 },
  LULLABY: {
    name: '咩～催眠曲', kind: 'status', element: null, pp: 10, accuracy: 75,
    effect: { status: 'sleep', target: 'foe' },
  },
  PECK: { name: '啄啄啄', kind: 'attack', element: null, pp: 20, power: 18, accuracy: 95, hits: [2, 4] },
  DAWN_CALL: {
    name: '凌晨五點叫床', kind: 'status', element: null, pp: 15, accuracy: 100,
    effect: { stat: 'atk', stages: -1, target: 'foe' },
    text: '{foe}被吵醒，整個人沒力了。',
  },

  // ── 家畜升級學的招（名稱黑色幽默，效果要實際有用）──
  // 牛
  BULL_TEMPER: {
    name: '牛脾氣', kind: 'status', element: null, pp: 10, accuracy: 100,
    effect: { stat: 'atk', stages: 2, target: 'self' },
    text: '{user}的牛脾氣上來了，誰勸都沒用。',
  },
  REVERSE_MILKING: {
    name: '反向擠奶', kind: 'attack', element: null, pp: 15, power: 45, accuracy: 100, drain: 0.5,
  },
  BULLFIGHT: {
    name: '西班牙鬥牛', kind: 'attack', element: null, pp: 10, power: 90, accuracy: 85, recoil: 0.15,
  },
  BRAGGING: {
    name: '吹牛', kind: 'status', element: null, pp: 15, accuracy: 100,
    effect: { stat: 'acc', stages: -1, target: 'foe', limit: 2 },
    text: '{user}開始吹牛，{foe}聽得頭昏眼花。',
  },
  LAST_SUPPER: {
    name: '最後的晚餐', kind: 'attack', element: null, pp: 5, power: 120, accuracy: 100,
    effect: { stat: 'atk', stages: -1, target: 'self' },
    text: '{user}把力氣用光了。',
  },
  // 豬
  PIG_TEAMMATE: {
    name: '豬隊友', kind: 'status', element: null, pp: 15, accuracy: 100,
    effect: { stat: 'def', stages: -1, target: 'foe' },
    text: '{user}熱情地拖累了{foe}。',
  },
  EAT_AND_SLEEP: {
    name: '吃飽就睡', kind: 'status', element: null, pp: 5, accuracy: 100,
    effect: { heal: 1, rest: 2 },
    text: '{user}吃了一整桶廚餘。',
  },
  PORK_BELLY_RUSH: { name: '三層肉衝撞', kind: 'attack', element: null, pp: 15, power: 75, accuracy: 95 },
  LARD_ARMOR: {
    name: '豬油護體', kind: 'status', element: null, pp: 10, accuracy: 100,
    effect: { stat: 'def', stages: 2, target: 'self' },
    text: '{user}全身抹滿自己煉的豬油。',
  },
  ROAST_PIG: {
    name: '烤全豬', kind: 'attack', element: 'FIRE', pp: 5, power: 100, accuracy: 90, recoil: 0.2,
  },
  // 羊
  OWN_WOOL: {
    name: '羊毛出在羊身上', kind: 'status', element: null, pp: 10, accuracy: 100,
    effect: { heal: 0.5 },
    text: '{user}剃下自己的羊毛，織了一件毛衣給自己。',
  },
  WOLF_CLOTHING: {
    name: '披著羊皮的狼', kind: 'status', element: null, pp: 10, accuracy: 100,
    effect: { stat: 'atk', stages: 2, target: 'self' },
    text: '{user}脫下羊皮，露出了狼的眼神。',
  },
  COUNTING_SHEEP: {
    name: '數羊', kind: 'status', element: null, pp: 10, accuracy: 90,
    effect: { status: 'sleep', target: 'foe' },
    text: '一隻羊、兩隻羊、三隻羊……',
  },
  WOOL_FELT: {
    name: '羊毛氈', kind: 'status', element: null, pp: 10, accuracy: 100,
    effect: { stat: 'def', stages: 2, target: 'self' },
    text: '{user}把自己壓成了一塊羊毛氈。',
  },
  SCAPEGOAT: { name: '代罪羔羊', kind: 'attack', element: null, pp: 10, power: 80, accuracy: null },
  // 雞
  BUSYBODY: {
    name: '雞婆', kind: 'status', element: null, pp: 20, accuracy: 100,
    effect: { stat: 'def', stages: -1, target: 'foe' },
    text: '{user}對{foe}的人生指指點點。',
  },
  CHICKEN_FIRST: { name: '先有雞', kind: 'attack', element: null, pp: 20, power: 40, accuracy: 100, priority: 1 },
  NO_EGG_TODAY: {
    name: '今天不生蛋', kind: 'status', element: null, pp: 5, accuracy: 100,
    effect: { heal: 0.5 },
    text: '{user}決定今天不生蛋，把營養留給自己。',
  },
  POPCORN_CHICKEN: {
    name: '鹽酥雞', kind: 'attack', element: 'FIRE', pp: 15, power: 70, accuracy: 100,
    effect: { status: 'burn', target: 'foe', chance: 0.3 },
  },
  CHAOS: { name: '雞飛狗跳', kind: 'attack', element: null, pp: 10, power: 25, accuracy: 90, hits: [2, 5] },

  // 狗
  CORGI_BITE: { name: '咬住不放', kind: 'attack', element: null, pp: 25, power: 45, accuracy: 100 },
  PUPPY_EYES: {
    name: '無辜眼神', kind: 'status', element: null, pp: 15, accuracy: 100,
    effect: { stat: 'atk', stages: -1, target: 'foe' },
    text: '{user}用水汪汪的大眼睛看著{foe}。{foe}下不了手。',
  },
  GUARD_DOG: {
    name: '看門狗', kind: 'status', element: null, pp: 15, accuracy: 100,
    effect: { stat: 'def', stages: 1, target: 'self' },
    text: '{user}擺出看門的架勢，連主人都不放過。',
  },
  BUTT_BUMP: { name: '電臀衝撞', kind: 'attack', element: null, pp: 15, power: 65, accuracy: 100, priority: 1 },
  LICK_WOUND: {
    name: '舔舔傷口', kind: 'status', element: null, pp: 5, accuracy: 100,
    effect: { heal: 0.5 },
    text: '{user}認真舔了舔傷口。口水療法。',
  },
  DOG_BITES_DONGBIN: { name: '狗咬呂洞賓', kind: 'attack', element: null, pp: 10, power: 85, accuracy: 95 },
  CORNERED_DOG: { name: '狗急跳牆', kind: 'attack', element: null, pp: 5, power: 115, accuracy: 90, recoil: 0.15 },

  // ── 野生人類 ──
  FIRE_FIST: { name: '連環鞭炮', kind: 'attack', element: 'FIRE', pp: 15, power: 50, accuracy: 100 },
  FLAME_RING: {
    name: '鞭炮護身', kind: 'attack', element: 'FIRE', pp: 15, power: 25, accuracy: 100,
    effect: { status: 'burn', target: 'foe', chance: 0.5 },
  },
  ROCK_PUNCH: { name: '岩石重拳', kind: 'attack', element: 'EARTH', pp: 15, power: 55, accuracy: 90 },
  STONE_BODY: {
    name: '磐石體', kind: 'status', element: 'EARTH', pp: 10, accuracy: 100,
    effect: { stat: 'def', stages: 1, target: 'self' },
    text: '{user}變得更硬了。離能吃又遠了一步。',
  },
  PALM_FAN: { name: '芭蕉扇', kind: 'attack', element: 'WIND', pp: 15, power: 55, accuracy: 95 },
  SANDSTORM: {
    name: '飛沙走石', kind: 'attack', element: 'WIND', pp: 15, power: 30, accuracy: 100,
    effect: { stat: 'acc', stages: -1, target: 'foe', chance: 0.6, limit: 2 },
    text: '沙子跑進{foe}的眼睛！',
  },
  WATER_JET: { name: '高壓水柱', kind: 'attack', element: 'WATER', pp: 15, power: 50, accuracy: 100 },
  RESCUE_FIRST: {
    name: '救人優先', kind: 'status', element: 'WATER', pp: 5, accuracy: 100,
    effect: { heal: 0.35 },
    text: '{user}先救了自己。',
  },

  // ── 第二批野生人類 ──
  // 火
  GREAT_ERUPTION: { name: '土窯噴火', kind: 'attack', element: 'FIRE', pp: 10, power: 70, accuracy: 90 },
  ABSOLUTE_JUSTICE: {
    name: '吃飽再上', kind: 'status', element: 'FIRE', pp: 10, accuracy: 100,
    effect: { stat: 'atk', stages: 2, target: 'self' },
    text: '{user}塞了三條地瓜進嘴裡：「吃飽才有力氣！」',
  },
  SHIRANUI: { name: '炭火快刺', kind: 'attack', element: 'FIRE', pp: 15, power: 45, accuracy: 100, priority: 1 },
  FLAME_TIGER: { name: '香腸連環烤', kind: 'attack', element: 'FIRE', pp: 10, power: 75, accuracy: 90 },
  I_CHOOSE_YOU: {
    name: '瓦斯桶重擊', kind: 'attack', element: 'FIRE', pp: 15, power: 55, accuracy: 100,
    text: '{user}把瓦斯桶砸了過去：「簽收！」',
  },
  FOREVER_TEN: {
    name: '電梯口休息', kind: 'status', element: 'FIRE', pp: 5, accuracy: 100,
    effect: { heal: 0.5 },
    text: '{user}坐在樓梯口喘了一下，順便滑手機。',
  },
  WOK_FIRE: { name: '大火快炒', kind: 'attack', element: 'FIRE', pp: 15, power: 60, accuracy: 95 },
  THICKEN: {
    name: '勾芡', kind: 'status', element: 'FIRE', pp: 15, accuracy: 100,
    effect: { stat: 'acc', stages: -1, target: 'foe', limit: 2 },
    text: '一勺太白粉水潑過去，{foe}黏得睜不開眼睛。',
  },
  FIRE_WALK: {
    name: '過火', kind: 'attack', element: 'FIRE', pp: 15, power: 50, accuracy: 100,
    effect: { status: 'burn', target: 'foe', chance: 0.3 },
  },
  POSSESSION: {
    name: '起乩', kind: 'status', element: 'FIRE', pp: 10, accuracy: 100,
    effect: { stat: 'atk', stages: 2, target: 'self' },
    text: '{user}全身發抖……神明附身了！',
  },
  // 水
  ICE_AGE: {
    name: '剉冰雪崩', kind: 'attack', element: 'WATER', pp: 10, power: 60, accuracy: 95,
    effect: { status: 'sleep', target: 'foe', chance: 0.2 },
    text: '{foe}被凍住，動不了了！',
  },
  LAZY_JUSTICE: {
    name: '提早打烊', kind: 'status', element: 'WATER', pp: 5, accuracy: 100,
    effect: { heal: 0.5 },
    text: '{user}拉下鐵門，睡了一下。',
  },
  CAST_ROD: { name: '甩竿', kind: 'attack', element: 'WATER', pp: 20, power: 45, accuracy: 95 },
  SLACK_OFF: {
    name: '摸魚', kind: 'status', element: 'WATER', pp: 10, accuracy: 100,
    effect: { heal: 0.35 },
    text: '{user}坐下來等魚上鉤，順便休息一下。',
  },
  TYPHOON_RAFTING: { name: '水管大爆裂', kind: 'attack', element: 'WATER', pp: 10, power: 75, accuracy: 85, recoil: 0.1 },
  SHOUT_OUT: {
    name: '馬桶吸盤', kind: 'status', element: 'WATER', pp: 15, accuracy: 100,
    effect: { stat: 'atk', stages: -1, target: 'foe' },
    text: '啵！{user}把吸盤貼在{foe}臉上再拔起來。{foe}完全不想靠近了。',
  },
  TRIDENT: { name: '撈魚網突刺', kind: 'attack', element: 'WATER', pp: 15, power: 65, accuracy: 95 },
  FISH_SWARM: { name: '召喚魚群', kind: 'attack', element: 'WATER', pp: 15, power: 20, accuracy: 95, hits: [2, 4] },
  LIFEBUOY: { name: '丟救生圈', kind: 'attack', element: 'WATER', pp: 20, power: 50, accuracy: 100 },
  CPR: {
    name: '人工呼吸', kind: 'status', element: 'WATER', pp: 5, accuracy: 100,
    effect: { heal: 0.4 },
    text: '{user}對自己做了人工呼吸。……這在醫學上不太可能。',
  },
  // 土
  DEMON_BULL_FIST: { name: '大力牛魔拳', kind: 'attack', element: 'EARTH', pp: 15, power: 70, accuracy: 90 },
  BULL_ROAR: {
    name: '牛魔吼', kind: 'status', element: 'EARTH', pp: 15, accuracy: 100,
    effect: { stat: 'atk', stages: -1, target: 'foe' },
    text: '{user}一聲大吼，地面都在晃。',
  },
  SECRET_SPICES: {
    name: '胡椒鹽風暴', kind: 'status', element: 'EARTH', pp: 15, accuracy: 100,
    effect: { stat: 'def', stages: -1, target: 'foe' },
    text: '{user}對著{foe}狂撒胡椒鹽，醃得很入味。',
  },
  ORIGINAL_RECIPE: { name: '雞排拍擊', kind: 'attack', element: 'EARTH', pp: 15, power: 60, accuracy: 100 },
  HULK_SMASH: { name: '冰箱重摔', kind: 'attack', element: 'EARTH', pp: 10, power: 85, accuracy: 85 },
  ANGRIER: {
    name: '越搬越有力', kind: 'status', element: 'EARTH', pp: 10, accuracy: 100,
    effect: { stat: 'atk', stages: 2, target: 'self' },
    text: '{user}背上又多疊了一台洗衣機，反而更有精神了。',
  },
  POLICE_BIKE: { name: '推車衝撞', kind: 'attack', element: 'EARTH', pp: 20, power: 55, accuracy: 100 },
  GET_RICH_SCHEME: {
    name: '賣紙箱', kind: 'status', element: 'EARTH', pp: 5, accuracy: 100,
    effect: { heal: 0.5 },
    text: '{user}賣掉一車紙箱，吃了一頓好的。',
  },
  SAND_BURIAL: { name: '貓砂活埋', kind: 'attack', element: 'EARTH', pp: 15, power: 65, accuracy: 95 },
  SAND_SHIELD: {
    name: '貓砂護牆', kind: 'status', element: 'EARTH', pp: 10, accuracy: 100,
    effect: { stat: 'def', stages: 2, target: 'self' },
    text: '{user}用貓砂堆起一道牆。貓很滿意。',
  },
  // 風
  HAPPY_MEAL: {
    name: '催眠氣球', kind: 'status', element: 'WIND', pp: 10, accuracy: 80,
    effect: { status: 'sleep', target: 'foe' },
    text: '{foe}盯著哭臉氣球晃啊晃……不知不覺睡著了。',
  },
  FRY_MISSILE: { name: '氣球連爆', kind: 'attack', element: 'WIND', pp: 15, power: 20, accuracy: 90, hits: [2, 5] },
  BATARANG: { name: '傘骨飛鏢', kind: 'attack', element: 'WIND', pp: 20, power: 45, accuracy: 100, priority: 1 },
  SMOKE_BOMB: {
    name: '傘下隱身', kind: 'status', element: 'WIND', pp: 15, accuracy: 100,
    effect: { stat: 'acc', stages: -1, target: 'foe', limit: 2 },
    text: '{user}同時打開十支雨傘，{foe}看不出人躲在哪一支後面。',
  },
  KNEE_DOWN: { name: '壓車過彎', kind: 'attack', element: 'WIND', pp: 15, power: 65, accuracy: 90 },
  STRAIGHT_PIPE: {
    name: '改管排氣', kind: 'status', element: 'WIND', pp: 15, accuracy: 100,
    effect: { stat: 'atk', stages: -1, target: 'foe' },
    text: '轟轟轟轟——！{foe}被吵到耳鳴了。',
  },
  SHURIKEN: { name: '手裡劍', kind: 'attack', element: 'WIND', pp: 20, power: 25, accuracy: 95, hits: [2, 4] },
  NINJA_VANISH: {
    name: '忍術・隱身', kind: 'status', element: 'WIND', pp: 10, accuracy: 100,
    effect: { stat: 'acc', stages: -1, target: 'foe', limit: 2 },
    text: '{user}消失了。……其實躲在{foe}背後。',
  },
  // ── 第三批野生人類 ──
  // 火
  SEAT_REMOVAL: {
    name: '火鉗夾擊', kind: 'attack', element: 'FIRE', pp: 15, power: 40, accuracy: 100,
    effect: { stat: 'def', stages: -1, target: 'foe', chance: 0.5 },
    text: '{user}用火鉗夾住{foe}，順便敲掉一塊護甲。',
  },
  WHY_SO_LOUD: { name: '燒紅大鐵鎚', kind: 'attack', element: 'FIRE', pp: 10, power: 75, accuracy: 90 },
  SNAP_SPARK: {
    name: '辣油飛濺', kind: 'status', element: 'FIRE', pp: 10, accuracy: 85,
    effect: { status: 'burn', target: 'foe' },
    text: '{user}甩了一下湯杓，辣油噴得{foe}滿臉都是。',
  },
  FLAME_ALCHEMY: { name: '麻辣滾鍋', kind: 'attack', element: 'FIRE', pp: 10, power: 80, accuracy: 90 },
  STILL_RAW: {
    name: '火候不足', kind: 'attack', element: 'FIRE', pp: 15, power: 40, accuracy: 100,
    effect: { stat: 'def', stages: -1, target: 'foe', chance: 0.5 },
  },
  IDIOT_SANDWICH: {
    name: '滾油潑灑', kind: 'status', element: 'FIRE', pp: 10, accuracy: 85,
    effect: { status: 'burn', target: 'foe' },
    text: '{user}一勺滾油潑向{foe}：「幫你逼一下油！」',
  },
  DESK_SLAM: { name: '鍵盤重砸', kind: 'attack', element: 'FIRE', pp: 10, power: 75, accuracy: 90 },
  BLAME_SHIFT: {
    name: '咆哮甩鍋', kind: 'attack', element: 'FIRE', pp: 15, power: 40, accuracy: 100,
    effect: { stat: 'def', stages: -1, target: 'foe', chance: 0.5 },
  },
  // 水
  SHARK_BOMB: { name: '冷凍鮪魚全壘打', kind: 'attack', element: 'WATER', pp: 10, power: 75, accuracy: 90 },
  SHARK_PRISON: {
    name: '冰水潑灑', kind: 'attack', element: 'WATER', pp: 15, power: 40, accuracy: 100,
    effect: { stat: 'acc', stages: -1, target: 'foe', chance: 0.5, limit: 2 },
  },
  FROZEN_LAND: {
    name: '冰封萬里', kind: 'attack', element: 'WATER', pp: 15, power: 45, accuracy: 100,
    effect: { stat: 'atk', stages: -1, target: 'foe', chance: 0.5 },
  },
  ICE_CASTLE: {
    name: '冰獄之牆', kind: 'status', element: 'WATER', pp: 10, accuracy: 100,
    effect: { stat: 'def', stages: 1, target: 'self' },
  },
  BE_WATER: {
    name: '鬍鬚流水', kind: 'status', element: 'WATER', pp: 10, accuracy: 100,
    effect: { stat: 'def', stages: 1, target: 'self' },
  },
  ONE_INCH: { name: '寸勁連擊', kind: 'attack', element: 'WATER', pp: 15, power: 20, accuracy: 95, hits: [2, 5] },
  PRESSURE_GROUT: {
    name: '高壓灌注止水', kind: 'status', element: 'WATER', pp: 10, accuracy: 100,
    effect: { stat: 'def', stages: 1, target: 'self' },
  },
  POLE_BARRIER: {
    name: '防水膠纏身', kind: 'attack', element: 'WATER', pp: 15, power: 45, accuracy: 100,
    effect: { stat: 'atk', stages: -1, target: 'foe', chance: 0.5 },
  },
  // 土
  BREAKWATER: {
    name: '田埂護體', kind: 'status', element: 'EARTH', pp: 10, accuracy: 100,
    effect: { stat: 'def', stages: 1, target: 'self' },
  },
  TETRAPOD: { name: '巨大芋頭鎮壓', kind: 'attack', element: 'EARTH', pp: 10, power: 75, accuracy: 90 },
  EYEBROW_RAISE: {
    name: '石化繃緊', kind: 'status', element: 'EARTH', pp: 10, accuracy: 100,
    effect: { stat: 'def', stages: 1, target: 'self' },
  },
  PEOPLES_ELBOW: { name: '石槓鈴重壓', kind: 'attack', element: 'EARTH', pp: 10, power: 80, accuracy: 90 },
  BRICK_WALL: {
    name: '紅磚牆構築', kind: 'status', element: 'EARTH', pp: 10, accuracy: 100,
    effect: { stat: 'def', stages: 1, target: 'self' },
  },
  GROUT_SEAL: { name: '灌漿封頂', kind: 'attack', element: 'EARTH', pp: 10, power: 70, accuracy: 95 },
  // 風
  SONIC_TAKEOFF: {
    name: '強風起飛', kind: 'attack', element: 'WIND', pp: 15, power: 45, accuracy: 100,
    effect: { stat: 'def', stages: -1, target: 'foe', chance: 0.5 },
  },
  HEAT_VISION_DIVE: { name: '啤酒肚俯衝', kind: 'attack', element: 'WIND', pp: 10, power: 80, accuracy: 90 },
  SHAKE_SHAKE: { name: '順風滑翔', kind: 'attack', element: 'WIND', pp: 20, power: 40, accuracy: 100, priority: 1 },
  AFRO_SPIN: { name: '風箏連擊', kind: 'attack', element: 'WIND', pp: 15, power: 20, accuracy: 95, hits: [2, 5] },
  SUMMON_TORNADO: {
    name: '吹風機龍捲', kind: 'attack', element: 'WIND', pp: 15, power: 45, accuracy: 100,
    effect: { stat: 'acc', stages: -1, target: 'foe', chance: 0.5, limit: 2 },
  },
  AIR_SHIELD: {
    name: '定型噴霧護盾', kind: 'status', element: 'WIND', pp: 10, accuracy: 100,
    effect: { stat: 'def', stages: 1, target: 'self' },
  },
  EAST_WIND: {
    name: '七星壇借東風', kind: 'status', element: 'WIND', pp: 10, accuracy: 100,
    effect: { stat: 'atk', stages: 2, target: 'self' },
    text: '{user}：「萬事俱備，只欠東風。」東風來了。',
  },
  EIGHT_TRIGRAMS: {
    name: '八卦陣迷霧', kind: 'attack', element: 'WIND', pp: 15, power: 70, accuracy: 100,
    effect: { stat: 'acc', stages: -1, target: 'foe', chance: 0.4, limit: 2 },
  },
  GUST_WARNING: { name: '強烈陣風警報', kind: 'attack', element: 'WIND', pp: 20, power: 40, accuracy: 100, priority: 1 },
  TWIN_TYPHOON: {
    name: '雙颱共舞路徑圖', kind: 'status', element: 'WIND', pp: 15, accuracy: 100,
    effect: { stat: 'acc', stages: -1, target: 'foe', limit: 2 },
    text: '{foe}盯著颱風路徑圖，看到頭暈了。',
  },

  // ── 2026-12-23 新增 14 隻的招式 ──
  THUNDER_FIST: { name: '雷電鐵手套', kind: 'attack', element: 'WIND', pp: 10, power: 80, accuracy: 90, },
  GOAT_LUNCH: { name: '山羊便當', kind: 'status', element: 'WIND', pp: 5, accuracy: 100, effect: { heal: 0.5 }, text: '{user}啃了一口山羊補充體力。山羊看起來已經習慣了。', },
  FLAME_FORK: { name: '烈火三叉戟', kind: 'attack', element: 'FIRE', pp: 15, power: 50, accuracy: 100, effect: { status: 'burn', target: 'foe', chance: 0.2 }, },
  CROWD_CHEER: { name: '全場歡呼', kind: 'status', element: 'FIRE', pp: 10, accuracy: 100, effect: { stat: 'atk', stages: 2, target: 'self' }, text: '{user}對著空氣揮手，不知道哪裡傳來一陣歡呼聲。', },
  LAMP_BEAM: { name: '落地燈光束', kind: 'attack', element: 'FIRE', pp: 10, power: 70, accuracy: 95, },
  HOT_TEA: { name: '熱茶潑灑', kind: 'status', element: 'FIRE', pp: 10, accuracy: 85, effect: { status: 'burn', target: 'foe' }, text: '{user}手一抖，整杯熱茶都潑在{foe}身上。', },
  GIFT_SACK: { name: '禮物袋重砸', kind: 'attack', element: 'WATER', pp: 10, power: 75, accuracy: 90, },
  BLACK_COAL: { name: '壞孩子冰塊', kind: 'attack', element: 'WATER', pp: 15, power: 40, accuracy: 100, effect: { stat: 'def', stages: -1, target: 'foe', chance: 0.5 }, },
  BAMBOO_STICK: { name: '翠竹亂棒', kind: 'attack', element: 'WATER', pp: 15, power: 20, accuracy: 95, hits: [2, 5], },
  DRUNK_NAP: { name: '葫蘆灌酒', kind: 'status', element: 'WATER', pp: 5, accuracy: 100, effect: { heal: 0.5 }, text: '{user}咕嚕咕嚕灌了好幾口，傷口好像不痛了。', },
  RIVER_ARROW: { name: '大河穿雲箭', kind: 'attack', element: 'WATER', pp: 15, power: 55, accuracy: 100, priority: 1, },
  PYTHON_WRAP: { name: '蟒蛇圍巾', kind: 'attack', element: 'WATER', pp: 15, power: 45, accuracy: 100, effect: { stat: 'atk', stages: -1, target: 'foe', chance: 0.5 }, },
  CURSE_SELFIE: { name: '詛咒自拍', kind: 'status', element: 'EARTH', pp: 15, accuracy: 100, effect: { stat: 'acc', stages: -1, target: 'foe', limit: 2 }, text: '喀嚓！{foe}被閃光燈閃到，什麼都看不清楚。', },
  PYRAMID_DROP: { name: '金字塔壓頂', kind: 'attack', element: 'EARTH', pp: 10, power: 80, accuracy: 85, },
  SHIELD_WALL: { name: '刺蝟盾牆', kind: 'status', element: 'EARTH', pp: 10, accuracy: 100, effect: { stat: 'def', stages: 2, target: 'self' }, text: '{user}舉起插滿箭的盾牌。看起來很像刺蝟，但沒人敢說。', },
  BBQ_SPEAR: { name: '烤肉長矛', kind: 'attack', element: 'EARTH', pp: 15, power: 65, accuracy: 95, },
  METEOR_PULL: { name: '隕石拉繩', kind: 'attack', element: 'EARTH', pp: 15, power: 60, accuracy: 95, },
  NOODLE_STEAM: { name: '泡麵熱氣', kind: 'status', element: 'EARTH', pp: 5, accuracy: 100, effect: { heal: 0.5 }, text: '{user}在頭盔裡吸了一大口麵，整個人都好起來了。', },
  PICKAXE: { name: '十字鎬猛敲', kind: 'attack', element: 'EARTH', pp: 15, power: 45, accuracy: 100, effect: { stat: 'def', stages: -1, target: 'foe', chance: 0.5 }, },
  MINE_CART: { name: '寶石礦車衝撞', kind: 'attack', element: 'EARTH', pp: 10, power: 75, accuracy: 90, },
  MOONCAKE_THROW: { name: '月餅飛盤', kind: 'attack', element: 'WIND', pp: 20, power: 45, accuracy: 100, priority: 1, },
  MOON_LULLABY: { name: '月光催眠', kind: 'status', element: 'WIND', pp: 10, accuracy: 75, effect: { status: 'sleep', target: 'foe' }, text: '月光灑了下來，{foe}的眼皮越來越重……兔子也打了個哈欠。', },
  SHADOW_FIST: { name: '殘影連拳', kind: 'attack', element: 'WIND', pp: 15, power: 22, accuracy: 95, hits: [2, 5], },
  BRAID_WHIP: { name: '辮子旋風', kind: 'attack', element: 'WIND', pp: 10, power: 70, accuracy: 95, },
  MISFIRE_SPELL: { name: '唸錯咒語', kind: 'attack', element: 'WIND', pp: 10, power: 85, accuracy: 75, recoil: 0.1, text: '{user}唸錯了一個字，結果比正確的咒語還可怕！', },
  MOP_SWEEP: { name: '拖把橫掃', kind: 'attack', element: 'WIND', pp: 15, power: 40, accuracy: 100, effect: { stat: 'acc', stages: -1, target: 'foe', chance: 0.5, limit: 2 }, },
  ROPE_SWING: { name: '盪繩飛踢', kind: 'attack', element: 'WIND', pp: 20, power: 50, accuracy: 100, priority: 1, },
  SQUEEGEE_SLASH: { name: '玻璃刮刀斬', kind: 'attack', element: 'WIND', pp: 10, power: 70, accuracy: 95, },
  // ── 神級人類的招式 ──
  // ── 社會新鮮人和他的四種出路 ──
  SEND_RESUME: { name: '海投履歷', kind: 'attack', element: 'WIND', pp: 20, power: 16, accuracy: 95, hits: [2, 5] },
  CAN_LEARN: { name: '我可以學', kind: 'status', element: 'WIND', pp: 15, effect: { stat: 'atk', stages: 1, target: 'self' }, text: '{user}拿出筆記本：「這個我可以學！」' },
  OVERTIME_FIRE: { name: '爆肝趕工', kind: 'attack', element: 'FIRE', pp: 8, power: 100, accuracy: 90, recoil: 0.12 },
  COFFEE_8: { name: '第八杯咖啡', kind: 'status', element: 'FIRE', pp: 10, effect: { stat: 'atk', stages: 2, target: 'self' }, text: '{user}一口喝乾第八杯咖啡，手開始抖，眼睛開始發光。' },
  PEARL_SHOT: { name: '珍珠連射', kind: 'attack', element: 'WATER', pp: 15, power: 20, accuracy: 95, hits: [3, 5] },
  SEAL_FILM: { name: '封膜', kind: 'status', element: 'WATER', pp: 15, accuracy: 100, effect: { stat: 'atk', stages: -1, target: 'foe' }, text: '喀噠！{foe}被封得緊緊的，還插了一根吸管。' },
  CASH_RAIN: { name: '撒幣', kind: 'attack', element: 'EARTH', pp: 12, power: 80, accuracy: 95 },
  BUY_STREET: { name: '這條街我買了', kind: 'status', element: 'EARTH', pp: 10, effect: { stat: 'def', stages: 2, target: 'self' }, text: '{user}掏出一疊地契：「從這裡到那裡，都是我的牆。」' },
  SPIN_WIND: { name: '帶風向', kind: 'attack', element: 'WIND', pp: 12, power: 75, accuracy: 95, effect: { stat: 'acc', stages: -1, target: 'foe', chance: 0.4 } },
  CANCEL_YOU: { name: '大家退讚', kind: 'status', element: 'WIND', pp: 15, accuracy: 100, effect: { stat: 'def', stages: -1, target: 'foe' }, text: '{foe}的追蹤人數一直往下掉，心也跟著掉。' },

  ERUPTION: { name: '火山大噴發', kind: 'attack', element: 'FIRE', pp: 8, power: 95, accuracy: 85, effect: { status: 'burn', target: 'foe', chance: 0.3 }, },
  SELFIE_FLASH: { name: '先拍再說', kind: 'status', element: 'FIRE', pp: 15, accuracy: 100, effect: { stat: 'acc', stages: -1, target: 'foe', limit: 2 }, text: '喀嚓喀嚓喀嚓！{foe}的眼前只剩下一片白光。', },
  PLASTIC_WAVE: { name: '微塑膠海嘯', kind: 'attack', element: 'WATER', pp: 8, power: 95, accuracy: 85, effect: { stat: 'def', stages: -1, target: 'foe', chance: 0.3 }, },
  STRAW_TRIDENT: { name: '吸管三叉戟', kind: 'attack', element: 'WATER', pp: 15, power: 60, accuracy: 100, drain: 0.5, },
  MUD_ASSEMBLY: { name: '量產甩泥', kind: 'attack', element: 'EARTH', pp: 10, power: 27, accuracy: 95, hits: [2, 5], },
  PATCH_SKY: { name: '五色石補天', kind: 'status', element: 'EARTH', pp: 5, accuracy: 100, effect: { heal: 0.5 }, text: '{user}拿出一顆五色石，把自己裂開的地方補好了。', },
};
