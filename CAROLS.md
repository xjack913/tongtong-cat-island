# 表演區的耶誕合唱

表演區開放後，點「耶誕合唱」直接進入全島貓咪的合唱舞臺。跟生日合唱用同一份到島名單、造型和階梯座位。演出期間新到家的貓在下一首歌入場。用同一段串流音檔循環，靠音訊時間切換曲名和嘴型，換曲或從頭播放時不用重排座位。

- 支援全螢幕的瀏覽器會顯示「全螢幕」按鈕。控制列在觸控操作約四秒後隱藏，輕點畫面喚回。演出會向瀏覽器請求保持螢幕開啟，視裝置和電源政策而定。離場或切到背景就釋放。
- 演出時不放島上其他音效。關聲音或音量歸零仍可看合唱。切背景暫停，回到前景繼續。每輪約 4 分 59 秒。點「回到表演區」結束。
- 「邊逛邊聽」保留目前進度，表演區可按「回合唱團」，其他島可在「聽貓叫」停止。縮小後靜音或進入生日合唱會暫停耶誕曲。重開遊戲不自動開唱。

## 音源和曲目

用島上的八個喵聲取樣（編號 0、2、9、20、25、14、10、98）依老樂譜調整長度和音高，每段使用四到五隻貓的聲音。伴奏參考下列公版譜的聲部，部分音域、和弦與時值經簡化。沒有使用第三方錄音或現代伴奏。

| 開始秒數 | 曲名 | 參考樂譜 |
| --- | --- | --- |
| 0 | 鈴兒響叮噹 | J. Pierpont，G. W. Bemis 編曲，[Jingle Bells，1888，頁 109](https://files.hawaii.gov/dags/archives/M93/M93-17-135_o.pdf#page=112) |
| 84.268 | 裝飾大廳（Deck the Halls） | C. V. Stanford，[The National Song Book，1906，頁 199，Nos Galan](https://www.hymnsandcarolsofchristmas.com/Hymns_and_Carols/Images/Nos_Galan-Natl_Song_Book-199.jpg) |
| 198.936 | 平安夜 | F. Gruber，[Wartburg Hymnal，1918，第 113 首，頁 149，Stille Nacht](https://www.hymnsandcarolsofchristmas.com/Hymns_and_Carols/Images/Hardwig/Silent_Night_Hardwig-700.jpg) |

## 重製與隔離試玩

從專案根目錄執行。重製用 Python、NumPy、SciPy、SoundFile、praat-parselmouth 與 imageio-ffmpeg。指定新的輸出目錄，核對 WAV 和 MP3 後再替換遊戲音檔。調整曲長時一併更新 `island-sound.js` 的曲名時間和測試。

```sh
python tools/render-carols.py ../carols-output
node --test tests/*.test.mjs
node tools/preview.mjs ../carols-preview <three-0.160.0套件目錄> --sound
python tools/carols-playtest.py ../carols-preview
python tools/carols-playtest.py ../carols-preview wk
```

瀏覽器測試使用 Python Playwright 的 Chrome 與 WebKit。測試會跳到曲目交界附近並檢查尾端回到開頭後仍在播放。試玩包網址可加 `?cats=12&island=stage` 直接進表演區，正式版不讀取這組試玩進度。
