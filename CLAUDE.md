# 給 Claude 的工作說明（人類捕捉計畫）

使用者不會寫程式，用中文溝通。**用量有限，請省 token。**

## 開始工作前
1. 先讀 `DESIGN.md`（所有已決定的設計都在裡面），不要重新問已經決定的事。
2. 只讀這次任務需要的檔案；用 Grep 找位置，不要整個檔案讀完。

## 省 token 規則
- **只改資料（人類、招式、台詞、數值、地圖）時：只跑 `scripts/test.sh`，不開瀏覽器、不截圖。**
- 只有改到畫面或操作時，才用 Playwright 測，而且只截一張圖。
- 回報要短：做了什麼（條列）、哪裡需要使用者決定。細節寫進 `DESIGN.md`，不要在訊息裡重複。
- 不要為了確認而重讀剛改過的檔案。
- 人類的台詞、圖鑑，使用者如果已經寫好就直接用，不要自己重寫。

## 檔案位置
- 人類：`src/data/humans.js`（精簡格式 `h(...)`，一隻一筆，依屬性分組）
- 招式：`src/data/moves.js`；出現地點：`src/data/areas.js`；家畜：`src/data/animals.js`
- 招式特效：`src/data/fx.js`（每招一行，新增招式一定要加）、動作在 `src/fx-motions.js`；圖的原稿 `art/source/fx/` → `python scripts/process-fx.py` → `art/fx/`
- 招式：學過的都留著，帶上場 4 招；規則 `src/individual.js`，畫面 `src/moves-screen.js`
- 第二版企劃（已全部定案、做到哪一批）：`docs/第二版企劃.md`
- 哪裡會遇敵、牲畜專用道：`src/wild.js`；星級：`src/stars.js`；收服節奏：`src/capture.js`
- 徽章：資料 `src/data/badges.js`、畫面 `src/badge-screen.js`、圖 `python scripts/process-badges.py`；存檔 5 格的畫面：`src/slots-screen.js`
- 雷達：規則 `src/radar.js`；雷達清單、配方筆記、能力畫面的「進化」頁 `src/radar-screen.js`
- 主線故事：文字 `src/data/story.js`（開場、圖卡、勁敵、結局）、規則 `src/story.js`；天王本領：`src/tricks.js`，難度用 `node scripts/balance.mjs 300 boss` 看
- 救援劇情：文字 `src/data/rescues.js`、規則 `src/rescue.js`（覺醒的人類、救出來的牲畜、圓桌結局）；流程在 `main.js` 的 `rescueTalk`、`tableTalk`
- 101 層挑戰：文字與樓層 `src/data/tower.js`、規則 `src/tower.js`、電梯畫面 `src/tower-screen.js`；流程在 `main.js` 的 `towerTalk`、`climb`；難度用 `node scripts/balance.mjs 150 tower` 看
- 神級人類：`src/data/gods.js`、`src/gods.js`；再戰天王（銀金徽章）：`src/data/rematch.js`、`src/rematch.js`；拍賣場：`src/data/auction.js`、`src/auction.js`；養殖場升級：`src/data/upgrades.js`、`src/upgrades.js`
- 路人支線、告示牌、夾娃娃機、養殖場牲畜的台詞：`src/data/sides.js`（規則 `src/sides.js`、換主角 `src/pets.js`）；社會新鮮人的出路：`src/data/careers.js`、`src/careers.js`、動畫 `src/evolve-scene.js`
- 等級規則：`src/levels.js`（野生、訓練家都跟著隊伍走，不要寫死等級）；改數值後跑 `node scripts/balance.mjs` 看勝率
- 景點大地圖（西門町、故宮、九份…共 10 張）：全部資料和文字 `src/data/maps/trips.js`、規則 `src/trip.js`；圖的原稿 `art/source/maps/` → `python scripts/process-maps.py` → `art/rooms/代號.webp`；流程在 `main.js` 的 `arrive`、`stampTalk`
- 地圖：`src/data/maps/`；關卡劇情與地圖地點：`src/data/stages.js`；特殊能力（擋路的地方、教的師傅）：`src/data/skills.js`；道具：`src/data/items.js`；像素圖：`src/sprites.js`（暫時版，之後換圖檔）
- 天王任務卡（集滿三個章才肯打）：文字 `src/data/missions.js`、規則 `src/missions.js`、卡片 `src/mission-card.js`；開戰登場圖卡 `src/boss-card.js`，圖 `python scripts/process-boss.py 代號` → `art/boss/`
- 背包：`src/bag-screen.js`（分頁）、`src/key-items.js`（重要物品）、`src/item-art.js`（圖示）；按鍵模式：`src/stick.js`；鋪滿手機的畫面範圍：`ui.js` 的 `VIEW`、`CLEAR`（新畫面的重點放在 `CLEAR` 裡），文字框和場景的位置：`TALK`、`SCENE`（場景用 `inScene()` 畫、文字框用 `talkBox()`，不要寫死 192），直式戰鬥 `src/arena.js`
- 正式美術：原圖放 `art/source/代號.png` → `python3 scripts/process-art.py` → `art/humans/代號.png`，再把代號加進 `src/sprites.js` 的 `ART`。
  - 使用者在遊戲裡看美術：廣場左下角的暗門測試室（方向鍵輸入 81000）。
  - 檢查美術只截一張圖：本機開 `dist/index.html?test-battle=代號`，等 4.5 秒（出場字幕條會出現）再截。
- **圖片收納（使用者要求）**：Gemini 下載的圖不要留在「下載」資料夾，搬到 `../美術圖庫/06_Gemini原始大圖/` 的對應分類；加完圖跑 `python scripts/gallery.py`，會用中文名字分類放進 `../美術圖庫/`。
- **角色一律原創**：自己的名字、造型、台詞，不畫知名作品角色。
- **形容人類用「他」，不用「牠」**；牲畜和其他動物才用「牠」（使用者 2026-12-30 要求，畫面文字和台詞都一樣）。
- 新增人類的填寫範本：`docs/新增人類範本.md`；候選名單：`docs/人類候選名單.md`

## 測試與發布
- 測試：`scripts/test.sh`（資料完整性、地圖連通、戰鬥、連線同步都會檢查）
- 自動玩家（改到主線、任務、選單或數值時用，一次約一分鐘）：`node scripts/autoplay/run.mjs 60 - a1 '{"cheat":true,"power":9,"K":18}'` 從頭玩；第二個參數換成 `a1` 就接著上次玩。用法寫在檔案開頭。新增選單時，把選項加進 `scripts/autoplay/bot.js` 的 `FIRST`／`LAST`
- 家畜服飾：文字 `src/data/wear.js`、規則 `src/wear.js`、疊圖 `src/wear-art.js`、衣櫃畫面 `src/wear-screen.js`；圖的做法和怎麼加新的一套：`docs/服飾企劃.md`（工具在 `scripts/wardrobe/`）
- 劇情簡報（使用者要看劇情又不想玩到破關）：`scripts/storybook/`，用法在各檔案開頭；一組一組拍、一次只開一個瀏覽器，做好的檔案放 `../劇情簡報/`；2026-12-30 已換成新台詞。之後台詞又改：重拍 → `reslide.py` 把 `slides.py` 裡找畫面用的台詞換成新的，標題自己看著改 → 重排
- 劇情台詞的口氣（使用者選好的 A 八點檔／B／C／原來的）：哪一頁用哪個在 `scripts/storybook/voices/picks.md`，每一句的四個版本在 `voices/*.txt`，換版本用 `voices-apply.mjs`；規則在 `DESIGN.md` 2026-12-29 ⑦
- 發布：`scripts/build-artifact.sh`，再用 Artifact 工具發布 `dist/index.html`，`root` 設為 `dist`，`files` 用腳本印出的清單。
  - 遊戲網址（更新同一個）：https://claude.ai/artifact/18T75fpgM7C7kKjF2vVYNU （要帶 `url` 參數更新）
- **做好就自動更新公開網址（使用者 2026-12-22 要求，不用再問）**：測試全過後 commit、推工作分支，再快轉推到 `main`（`git push origin HEAD:main`，不可強推），等 GitHub Pages 部署完並確認線上檔案是新版，最後給網址 https://aa38aa38-oss.github.io/catch-the-humans/ 。測試沒過就不要推 `main`。
- 開發分支：用這次對話指定的分支，改完 commit 並 push。
  - 每個新對話的分支可能停在舊版本。開工前先 `git fetch origin`，找出最新的 `claude/*` 分支（`git log --oneline --all -3`），用 `git merge --ff-only` 接上，再開始改。
