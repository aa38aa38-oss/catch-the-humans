#!/usr/bin/env bash
# 自動測試（不用開瀏覽器）：資料完整性、地圖、機關、師傅和任務卡、雷達、主線故事、天王本領、神級人類、拍賣場和再戰、路人支線、救援劇情、101 層挑戰、戰鬥、連線同步、收服、養殖場、存檔、配樂、招式動畫。
# 各項互不影響，所以同時跑；有一項沒過就印出它的訊息並回報失敗。
cd "$(dirname "$0")/.."
tests=(elements battle save music field missions fx radar rescue tower story gods money sides wear)
out=$(mktemp -d)
for t in "${tests[@]}"; do (node "src/$t.test.mjs" > "$out/$t" 2>&1; echo $? > "$out/$t.code") & done
wait
bad=0
for t in "${tests[@]}"; do
  if [ "$(cat "$out/$t.code")" = 0 ]; then if [ "$t" = battle ]; then tail -1 "$out/$t"; else cat "$out/$t"; fi
  else bad=1; echo "✘ $t 沒過："; cat "$out/$t"; fi
done
rm -rf "$out"
exit $bad
