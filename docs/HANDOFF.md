# nl-postnl-size 接手紀錄

## 專案定位與地區標記
- **產品名稱**：PostNL Size & Postage（荷蘭語：PostNL Formaat & Tarief；中文：荷蘭 PostNL 尺寸與郵資試算）
- **Slug / Repo**：`nl-postnl-size` / 預計 `peterkuo/nl-postnl-size`
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`NL`**（Netherlands，公開清單標記 `data-region="NL"`）。
- **語系政策**：Beta 期產品內文 UI 提供 `nl` + `en`（其餘語系回退 `en`）；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並附荷蘭地區標示。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首純文字低調顯示 `v001 · Beta by TaiOne`）。

## 預覽編號與離線單檔
- 已執行 `node tools/icons.mjs` 產生客製荷蘭信箱與包裹圖示、`node tools/prepare-preview.mjs` 確認 `v001` 並產出零 CDN 單檔 `offline.html`。
- `offline.html` 保留精確白名單外部連結 `#moreApps`（`https://peterkuo.github.io/webApps/`）與 `#feedback`（`https://peterkuo.github.io/webApps/feedback/`），內嵌完整 MIT License；`#share` 依 R053 置於「？」說明彈窗頂端，守住主頁極簡。

## 本機預覽、測試與發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs nl-postnl-size --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs nl-postnl-size
```

## GitHub 儲存庫、Pages 與公開目錄狀態
- **目前狀態**：已完成本機獨立 Git 初始化（`main`）與乾淨提交，**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（依 GH 單線發布解耦規範，開發對話不自行執行 `gh repo create` 或 `git push`）。
- **預期遠端與正式網址**：`https://github.com/peterkuo/nl-postnl-size`（Public，`main` `/` 根目錄 Pages 部署）→ `https://peterkuo.github.io/nl-postnl-size/`
- **Local 測試清單**：已透過 `catalog.mjs --add nl-postnl-size "PostNL Size & Postage"` 登記至 `webapp-kit/catalog.local`。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 `icons/app-180.png`、`192.png`、`512.png`）
- `node tools/prepare-preview.mjs`：PASS（`Preview v001`，同步產出 `offline.html`）
- `node --test tools/verify.mjs`：19/19 PASS（含 `calc.js` 國內信件 20g/50g/350g/2kg、Brievenbuspakje+ 38×26.5×3.2cm、0–10kg 與 10–23kg 包裹邊界測試、`(A)` 類 `nl`+`en` 語系回退、18 語系 `directory-names.json`、雙導流白名單與 SW 一致性）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs nl-postnl-size --strict`：PASS（0 error(s), 0 warn(s)）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs nl-postnl-size`（於 `concurrency-gate` 槽位保護下執行並立即釋放）：PASS（5/5 gates）
- 無頭 Edge 深度互動與 Hit-Test（`1280×800` 與 `390×844`，27 個可見控件）：0 溢位、0 遮擋、手機按鈕全數 ≥ 44×44px、`nl`/`en` 切換、Preset/Reset+Undo、`?` 彈窗 `#share` 與 2025/2026 切換、`file://offline.html` 運作正常、0 console/page errors。

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「僅供本機試算參考，非正式法律／稅務／郵務意見」。
- 模型依據：PostNL 荷蘭國內（Binnenland）2025–2026 公開消費級距——Brief 信件（0–20g / 20–50g / 50–350g / 350g–2kg，限 38×26.5×3.2 cm）、Brievenbuspakje+（38×26.5×3.2 cm，2 kg 內）、Pakket（0–10 kg，100×50×50 cm）與 Groot pakket（10–23 kg 或超 100×50×50 cm，限 176×78×58 cm）。

## 已知限制與下一步
- **待 GH 發布員統一執行**：建立 `peterkuo/nl-postnl-size` 倉、推送 `main`、啟用 GitHub Pages、驗證正式站並投遞 `directory-queue`（標註 `data-region="NL"` 與 `Beta`）。
- 日後轉正式版（移除 `Beta`）前須依 `languages.md` 補齊全 18 語系 UI 並通過 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T21:42:47.323Z
- **GitHub 儲存庫**：https://github.com/peterkuo/nl-postnl-size（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/nl-postnl-size/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs nl-postnl-size --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
