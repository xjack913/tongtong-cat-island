# 桐桐貓貓島 2.0｜全島貓貓生日合唱會

2026-12-19 試玩版，從 `origin/main` 的 `a61f232faa64bada20744fe80d0fdf84c5cb1680` 建立。交付範圍是獨立的 Cloudflare Pages 測試專案。尚未發布到正式島。

[8 隻合唱](https://tongtong-choir-lab-913.pages.dev/?cats=8&v=islands-14) · [14 隻跑步](https://tongtong-choir-lab-913.pages.dev/?cats=14&v=islands-14) · [3 隻領養](https://tongtong-choir-lab-913.pages.dev/?cats=3&island=adopt&v=islands-14) · [35 隻](https://tongtong-choir-lab-913.pages.dev/?cats=35) · [50 隻](https://tongtong-choir-lab-913.pages.dev/?cats=50) · [100 隻](https://tongtong-choir-lab-913.pages.dev/?cats=100)

點「🎂 一起唱生日快樂歌」，再點中文版或 English。唱完等小朋友許願，點蛋糕才吹蠟燭。歡呼後倒數 3、2、1。合照可儲存、再唱、換語言或回到表演區。iPad 建議橫放，照片可長按。右側切換隻數會重新開島，試玩資料隨頁面重置。

[中文實錄](https://tongtong-choir-lab-913.pages.dev/birthday-zh.mp4) · [英文實錄](https://tongtong-choir-lab-913.pages.dev/birthday-en.mp4) · [100 隻示範合照](https://tongtong-choir-lab-913.pages.dev/photo-100.png)

## 場景與資料

- `app.js` 只在表演區開放時啟動。沿用 `UNLOCK.stage` 和 `ownedCats(profile)`，包含其他裝置的有效 ID。每次起唱重取一份名單。未選造型暫用女孩，不寫回島主卡。沿用聲音開關。
- `scene.js` 讓原本的 render loop 交給暫時的演出。原地保留島上的相機、角色與路徑。`village.js` 借出 Apricot 網格和配件批次。離開後回到原場景。沒載到 2.0 模型時會提示重新整理。
- `choir/seats.js` 計算扇形階梯。`concert.js` 用暫時的關節驅動同一套花色與五官，演出使用低面數版本，拍照改用原網格。影子、嘴型、星星、彩紙各用 InstancedMesh。`stage.js` 以現有 Parts 組合舞臺。
- `show.js` 處理選歌、重播、失敗與退出。`score.js` 讀音訊時間，前奏 3.6 秒，四句各 3.6 秒，含尾奏共 19.8 秒。Web Audio 無法使用時改讀 HTMLAudioElement 的播放位置。`finale.js` 讓許願不限時，背景時間不計入倒數。
- `photo.js` 只繪製 Three.js 場景與祝福，輸出 2560 × 1600 的 PNG。按儲存才會呼叫分享或下載。演出照片在頁內持有，離開或重唱時釋放。上面的示範檔是以假資料另外產生的靜態檔。
- 試玩封裝固定開啟 CHOIR_TEST，預設 8 隻，附 100 枚試玩金幣，取互質步長 37 打散的真實模型 ID。右側可選 0、3～14、34、35、50 和 100 隻。14 隻直接開田徑場，少於 8 隻或加上 island=adopt 時開領養島。測試版略過存檔讀寫、同存檔分頁鎖、排行更新與入口、天氣、GA、表單回報、島主卡雲端連線。靜態站不含 Worker、D1、CNAME 或正式 API 路徑。Three.js 0.160.0 連同 MIT 授權放在測試站同源目錄。一般版單靠網址參數無法啟用試玩存檔。

## 聲音製作與素材

- 使用傳統 Happy Birthday to You 曲調與短句。英文第三句為「Happy birthday dear kitty」，國語第三句尾加「喵」。美國公有領域依據見 [WIPO 的曲調沿革](https://www.wipo.int/en/web/wipo-magazine/articles/in-the-courts-court-confirms-legal-status-of-happy-birthday-to-you-55581) 和 [2016 年法院核准和解說明](https://www.lawfirmalliance.org/uploads/1305.pdf)。未採用第三方演出錄音、商業伴奏或現成編曲。
- `tools/sing.py` 自製兩份演唱音軌。離線將樂譜的音素長度、音高曲線和力度輸入合成器，逐句演唱。主唱、兩側貓咪、低聲部各有不同的音色、換氣和節拍差異。前奏與句尾的喵聲配合左右嘴型。伴奏是程式合成的三拍子音樂。沒有使用桐桐的聲音。
- 離線聲庫來自 [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) 與 [ONNX 版本](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/tree/1939ad2a8e416c0acfeecc08a694d14ef25f2231)，模型標示 Apache-2.0。使用 zf_xiaobei、zf_xiaoyi、zf_xiaoni、zf_xiaoxiao、af_sarah、af_jessica、af_bella、af_river。只發行輸出音檔，未散布權重、模型程式或工具。歡呼音由 score.js 的振盪器生成，cheer.mp3 是從同一遊戲音訊匯流排擷取的備援音效。
- 重製音軌時，把原模型 config.json、ONNX 版 onnx/model.onnx 和 voices 下的八個 .bin 存在同一個工作目錄，使用 Python、NumPy、SciPy、onnx、onnxruntime、imageio-ffmpeg，從該目錄執行 tools/sing.py 的絕對路徑。合成器在記憶體中改接三個控制輸入，需使用上方連結指定版本的模型。中間音軌快取在工作目錄 takes，輸出更新專案內兩個語言檔。

## 重測

```sh
node --test tests/*.test.mjs
node tools/preview.mjs ../choir-preview ../node_modules/three
python tools/choir-playtest.py
python tools/choir-playtest.py --webkit
```

封裝需 Node 24、Three.js 0.160.0 和獨立空白輸出目錄。瀏覽器腳本使用 Python Playwright、新建的 Chrome 或 WebKit context，固定連線上面的試玩網址。示範影片與成品照片另行放入測試站，不會被遊戲預載。

## 試玩驗證報告

2026-12-19。發布專案 tongtong-choir-lab-913，初版部署版本 1c038fc0。公開入口和兩支影片、合照、兩個語言檔皆已讀回，影片、照片、歌曲、app.js 與本機封裝逐位元組相同。使用匿名新分頁測試。網站回傳 noindex、nofollow，持有連結者皆能開啟。

### 解鎖與領養費用調整

測試站部署 5c0fc3fa。施工中的考試島只開放外圍，不參與解鎖與「全島走透透」徽章計算，原有足跡及已取得徽章保留。16 座可玩島嶼的門檻以 logic.js 的 UNLOCK 為準。表演區 8 隻，田徑場 14 隻。保留首批 3 隻免費、一次一隻及 24 小時等待。新增領養第 4、5 隻每隻 10 枚，第 6～10 隻每隻 25 枚，第 11 隻起每隻 50 枚。按確認時依本機和已同步的貓咪聯集核對報價。已付款訂單不重算。

- Node 48/48 通過。空白、領養改版前、v1、v2 及兩版並存的隔離假存檔，啟動後資料和 origin/main 對照相同。另用 3、4、5、9、10 隻的假存檔驗證報價、取消、連點、重載和模擬一天後到島，只扣款一次。
- 公開站 Windows Chrome 國語和 Windows WebKit 英文均用 8 隻完成演唱、許願、合照、退出。Chrome 驗證 PNG 2560 × 1600。14 隻時，Chrome 七隻貓參賽，WebKit 島主加入並加速，兩場都完成並顯示名次。從試玩選單可見到能開始比賽，這兩次分別約 5.9 秒與 6.2 秒。另以含三位跳高冠軍的隔離假存檔，先逛島 14.5 秒再進田徑場，約 7.1 秒排滿七道並完成比賽。此版本未用實體 iPad 驗證。
- 測試站只用假資料，切換隻數或重整會重置。歷史驗證中的 35 隻門檻適用於更動前。

### C 版分部接唱

[100 隻試玩](https://tongtong-choir-lab-913.pages.dev/?cats=100&v=choir-c) · [國語試聽](https://tongtong-choir-lab-913.pages.dev/choir/zh.mp3?v=choir-c) · [英文試聽](https://tongtong-choir-lab-913.pages.dev/choir/en.mp3?v=choir-c)

試玩部署 886ee04b 採用試聽室選定的兩首 C 版原檔。主唱與 11 軌合唱分部進場，另有最多 4 軌哼唱，搭配撥弦、低音和音樂盒。選歌後才下載對應語言，每首 397,484 B，解碼後 19.8 秒。兩種播放方式使用相同版本參數。已用原始快取重製並比對音檔，Node 44/44 通過，包含兩首 C 版的 SHA-256 檢查。

公開網址已核對 35、50、100 隻入口、程式、雙語歌曲與兩支實錄。桌面 Chrome 100 隻國語及 Windows WebKit 35 隻英文都完成字幕、靜音、轉向、吹蠟燭、合照、換語言和退出，沒有站外請求或本機存檔。尚未實測 iPad。這次只替換歌曲、音檔載入網址與兩支實錄，沿用原場景和時間軸。

### 第二版配唱（歷史紀錄）

[國語試聽](https://4db475a5.tongtong-choir-lab-913.pages.dev/choir/zh.mp3) · [英文試聽](https://4db475a5.tongtong-choir-lab-913.pages.dev/choir/en.mp3)

兩首各 19.8 秒、278,252 B，選歌後才載入。Node 43/43 通過，新增左右貓咪接唱與換氣邊界測試。獨立測試站部署 4db475a5，公開站讀回兩首歌曲、兩支影片、入口與異動程式，均與本機檔案相同。Windows Chrome 100 隻國語、Windows WebKit 35 隻英文都完成字幕、靜音切換、轉向、許願、合照、換語言與退出，沒有站外請求。未用實體 iPad 驗證。

### 初版自動測試與交叉審查

- Node 42/42，包含原本 36 項及新 6 項。新測試涵蓋名單與門檻、35 到 100 各數量扇形間距、兩語字幕與嘴型邊界、靜音與播放時鐘、吹蠟燭後暫停、PNG 分享和取消下載。
- 獨立程式審查查到歡呼切背景會重跑進場。拆開時間基準後，模擬中斷 10 秒能從 21.24 秒接到 21.25 秒。另修正載入期間仍能切換跟隨目標、CSS 失敗會失去退出按鈕。載入時原頁停用，提供取消按鈕。後續用 HTTP 503 和連點重測。
- 獨立遊戲測試以 50 隻完成中英全程。兩首都試過音檔 503 後重試成功、靜音與復原、點蛋糕、合照、換語言及中途退出。用模擬的分享失敗確認可退回下載。一般表演的轉圈、揮手、翻跟斗、唱歌和拍手正常。
- 獨立視覺驗證覆核 1180×820、820×1180 與 390×844。100 隻由後到前為 17、16、15、15、13、12、12 隻。35 隻為 11、10、8、6 隻。修正 35 隻時兩側氣球線碰到貓臉、火焰貼近島主鞋子、手機直向舞臺下留白。複查合照與五種島主造型。直向手機上的百貓臉仍小。
- 獨立存檔驗證以空白、v1、v2、兩版並存比對原版，搬移及讀寫結果相同。0 隻和 34 隻分別提示差 35 隻和 1 隻。合成本機與遠端名單去重後門檻正確。35、50、100 隻借用模型的 ID 和座位逐一相同。退出後島主、進度、錢包、棋局、待領養等資料一致。沒有測正式雲端。
- 公開站複驗，桌面 Chrome 100 隻中文和 Windows WebKit 35 隻英文均完成旋轉、聲音開關、合照、換語言、退出。Chrome 另測音訊中斷、歡呼切背景及 PNG 下載。兩輪瀏覽器觀察均只有站內 GET 和本機資源，localStorage 為空。測試站不會在選歌前抓歌曲，也不會預載示範影片或合照。

### 初版 100 隻桌面量測

Windows、Chrome 159、RTX 5070 Ti、模擬觸控 1180×820、DPR 2。演出畫布限制為 1439×1000。獨立效能檢查錄得中文全段 119.69 FPS，p95 幀時間 8.5 ms，一幀超過 50 ms。較早一輪以 Chrome 四倍 CPU 降速跑英文為 55.92 FPS。此測法不模擬 Apple GPU 或 iOS 記憶體上限。

最終封裝在本機用相同瀏覽器五次完整演出、吹蠟燭、合照後重播。每幀在渲染結束記時，統計每首 3.6 到 18 秒演唱段。每次最少 100 個可見島民，最多 42 draw calls、615,458 個三角形。五輪平均各約 120 FPS，p95 幀間隔 9.9、10.0、9.9、10.0、9.9 ms。

五輪合照後強制 GC，JS heap 依次為 20.30、20.49、20.62、20.65、20.71 MiB。進場前 18.06 MiB，離場後 20.10 MiB。五輪場景幾何和貼圖計數維持 338 和 15。獨立測試三次退出後監聽器維持 390，較早版本六次離場後未留合唱介面節點。JS 數字含量測資料及首次載入模組，未涵蓋顯示記憶體和音訊緩衝。五輪差額 0.41 MiB，還無法排除長時間累積。合照單幀約 315 萬個三角形。

公開站 Chrome Resource Timing 的 encodedBodySize 顯示，進入 100 隻表演區共 2,146,074 B 子資源，不含 HTML 和標頭。打開合唱新增 JS 與 CSS 15,605 B，選語言另載一首 238,508 B。無 Web Audio 時點蛋糕才會額外取 17,612 B 的歡呼音。

### 仍待實機確認

沒有 iPad 實測數據。首觸出聲、背景或來電後恢復、100 隻穩定 30 FPS、拍照瞬間記憶體峰值、系統分享表單和長按存入相簿仍需真機驗收。Windows WebKit 使用 HTML 音訊備援。原生分享只模擬呼叫與取消，未向外傳送照片。兩語均為完整合成演唱，部分音節仍有電子接音感。
