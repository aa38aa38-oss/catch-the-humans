// 每一關打天王之前的任務：集滿一張卡，天王才肯見你。每集到一格，就有一個證人說出唐先生的事，故事往前推一點。
// 規則在 src/missions.js，卡片的畫法在 src/mission-card.js，流程在 main.js 的 seals。
//
// boss：這張卡是給誰看的。name、sub：卡片的標題和小字；paper、ink：紙和印章的顏色
// badge、seat、element：開打前的登場圖卡用的（贏了拿哪個徽章、頭銜、屬性）
// no：還沒集滿就跑去找他，他說的話；full：蓋滿那一刻的旁白
// steps：id 做完的旗標（G.flags）；skill：這一格要先學會能力，任務欄的字改用 data/skills.js 的；
//   who 印章上的臉（圖的代號，# 開頭是道具）、seal 印章上的字；goal、tip、at 任務欄的字和箭頭；line 證人說的話
// 一頁最多兩行，一行 21 個字。
export const MISSIONS = {
  TRAIN_GYM: {
    boss: 'TRAIN_LEADER', badge: '列車徽章', seat: '自強號道館・館主', element: null, name: '補票單', sub: '抓滿兩個逃票的，列車長才出手', paper: '#f3ecd2', ink: '#b8402c',
    no: '鴿子列車長：「還有逃票的沒抓到。\n票沒補完，列車不開。咕。」',
    full: '罰單都開好了。列車長慢慢站了起來，\n整了整領帶：「……輪到我了。咕。」',
    steps: [
      { id: 'TRAIN_RAT', who: 'RAT', seal: '便當', goal: '抓逃票的老鼠', tip: '列車長說，車上有兩隻老鼠沒買票。', at: ['TRAIN_GYM', 7, 2],
        line: '「那個一千歲的阿伯，把排骨讓給我吃！\n他說……他吃素！」（閃電）' },
      { id: 'TRAIN_SEAT', who: 'RAT', seal: '霸位', goal: '抓另一隻逃票的', tip: '他坐在博愛座上，假裝睡著了。', at: ['TRAIN_GYM', 13, 2],
        line: '「他讓座給我！一個一千歲的人，\n讓座給三歲的我！我……我坐不住了！」' },
    ],
  },
  NIGHT_MARKET: {
    boss: 'BOSS_BEAR', badge: '火焰徽章', seat: '四大天王・火之座', element: 'FIRE', name: '夜市集點卡', sub: '集滿三個章，老闆才見客', paper: '#fff3d8', ink: '#c8342c',
    no: '黑熊老闆：「章呢？沒集滿，不見！\n我的時間……要拿去繳房貸！」',
    full: '三個章都滿了！今天晚上，\n黑熊要在這裡撒網抓他。要快！',
    steps: [
      { id: 'NM_CAT', who: 'NPC_STUDENT', seal: '彈珠', goal: '蓋第一個章：彈珠台', tip: '黑熊老闆只見集滿三個章的客人。', at: ['NIGHT_MARKET', 9, 15],
        line: '「那個阿伯拿宋朝的銅板來打彈珠。\n機台……它吃不下啊！」' },
      { id: 'NM_DUCK', who: 'NPC_DUCK', seal: '撈魚', goal: '蓋第二個章：撈金魚', tip: '往上走，鴨阿伯在顧他的攤子。', at: ['NIGHT_MARKET', 9, 9],
        line: '「他撈了一晚的魚，又一條一條放回去。\n他說……他也被人撈過！」（閃電）' },
      { id: 'SKILL:PUSH', skill: 'PUSH', who: 'NPC_BEETLE', seal: '搬家',
        line: '「他每年都找我搬家。箱子打開，\n從頭到尾……只有一個保溫杯！」' },
    ],
  },
  HARBOR: {
    boss: 'BOSS_PENGUIN', badge: '海潮徽章', seat: '四大天王・水之座', element: 'WATER', name: '登船證', sub: '蓋滿三個章，船長才放行', paper: '#e6f2f7', ink: '#1f5fa8',
    no: '企鵝船長：「登船證。」\n他看了很久。「……不載。」',
    full: '登船證蓋滿了！對岸的燈一盞盞亮起，\n企鵝今晚……要把他釣上來！',
    steps: [
      { id: 'HB_FROG', who: 'NPC_FROG', seal: '報關', goal: '蓋第一個章：報關', tip: '沒有登船證，企鵝船長不見客。', at: ['HARBOR', 9, 17],
        line: '「報關單上有一個活的。出生年月日……\n寫的是，民國前九百年！」' },
      { id: 'HB_TURTLE', who: 'NPC_TURTLE', seal: '保證', goal: '蓋第二個章：保證人', tip: '碼頭邊的龜阿嬤，認識港口的每一個人。', at: ['HARBOR', 9, 11],
        line: '「他年輕的時候喔……不對！\n是我年輕的時候，他就長這樣了！」' },
      { id: 'SKILL:SWIM', skill: 'SWIM', who: 'NPC_OTTER', seal: '合格',
        line: '「他游得很好，說是鄭和教的。\n我問他……鄭和是哪一隊的？」' },
    ],
  },
  GORGE: {
    boss: 'BOSS_BOAR', badge: '磐石徽章', seat: '四大天王・土之座', element: 'EARTH', name: '進場單', sub: '三樣東西備齊，才能進工地', paper: '#efe6d6', ink: '#a04a18',
    no: '山豬工頭：「東西沒備齊，不准進場！\n沒有提神飲料……我舉不起這支鎚子！」',
    full: '三樣都備齊了！懸崖邊掛起了愛心框，\n山豬的陷阱……只差他一個！',
    steps: [
      { id: 'GG_MONKEY', who: 'NPC_MONKEY', seal: '安全', goal: '拿回安全帽', tip: '進工地要三樣東西。安全帽被獼猴搶走了。', at: ['GORGE', 9, 17],
        line: '「安全帽還你！他戴過，嫌太新。\n他說他習慣……清朝的！」' },
      { id: 'GG_RAT', who: 'RAT', seal: '過路', goal: '拿到隧道的過路單', tip: '隧道是老鼠挖的，要他點頭才過得去。', at: ['GORGE', 9, 11],
        line: '「他走過這條隧道三次！可是……\n我上禮拜，才剛剛挖通啊！」（閃電）' },
      { id: 'GOT:GORGE:22,12', who: '#DRINK', seal: '提神', goal: '找工頭的提神飲料', tip: '冰在溪的最右邊。騎人類往右游，再往下就到了。', at: ['GORGE', 22, 12],
        line: '箱子上貼著一張紙條：（風聲）\n「工頭，辛苦了。路過的唐先生　敬上」' },
    ],
  },
  TOWER101: {
    boss: 'BOSS_EAGLE', badge: '蒼空徽章', seat: '四大天王・風之座', element: 'WIND', name: '訪客單', sub: '三個簽名到齊，董事長才見客', paper: '#eef0ea', ink: '#2c6a4a',
    no: '老鷹董事長：「少一個簽名。（閃電）\n……退件。」',
    full: '三個簽名都到齊了。老鷹拉上百葉窗，\n撥了一通電話：「……就是今晚。」',
    steps: [
      { id: 'TW_RABBIT', who: 'NPC_RABBIT', seal: '已閱', goal: '簽名一：加班的兔子', tip: '老鷹董事長要看到三個簽名，才肯見客。', at: ['TOWER101', 9, 17],
        line: '「我簽！他每天晚上幫我倒垃圾……\n三年了，我連他姓什麼都沒問過！」' },
      { id: 'TW_STAFF', who: 'STAFF', seal: '敬會', goal: '簽名二：電梯柴犬', tip: '他守在往董事長室的路上。', at: ['TOWER101', 9, 11],
        line: '「他搭電梯，都先讓別人。讓到最後……\n走了九十一層樓梯！」（閃電）' },
      { id: 'SIGN:TW_DUCK', who: 'NPC_DUCK', seal: '同意', goal: '簽名三：爬樓梯的鴨阿伯', tip: '他在水池的對岸喘氣，去請他簽名。', at: ['TOWER101', 13, 8],
        line: '「我爬樓梯遇到他，他叫我慢慢來。\n他說……他有的是時間！」' },
    ],
  },
};

/** 登場圖卡：救援劇情裡覺醒的人類、最後一晚的勁敵 */
export const AWAKE_CARD = { seat: '覺醒的人類', name: '醒著', line: '屬性對他沒有用，只有家畜打他才會痛。' };
export const LAST_CARD = { seat: '最後一晚・勁敵' };
