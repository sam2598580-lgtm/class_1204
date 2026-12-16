# 巷口代買｜校園代買前端原型

原生 HTML、CSS、JavaScript 前端。登入使用 Firebase Authentication 的 Google OAuth；店家、訂單和管理資料目前仍由 `localStorage` 展示，付款也不會實際扣款。Google 帳號首次登入會建立「待核驗」學生帳號。

## 啟用 Google 登入

GitHub Pages 是靜態主機，Firebase Web App 的用戶端設定已填入 [src/firebase-config.js](src/firebase-config.js)。這些 Web 設定值（`apiKey`、`authDomain`、`projectId`、`appId`）會公開給瀏覽器，**不要填入 service account 私鑰或其他伺服器密鑰**。

1. Firebase 專案已有 Web App，且 **Authentication → Sign-in method** 的 Google 提供者已啟用。
2. `localhost` 和 `sam2598580-lgtm.github.io` 已列在 Authentication 授權網域。
3. 程式推送部署後，按「使用 Google 帳號登入」；登入後會進入待核驗狀態。

登入程式已連到 Firebase 專案；Google 提供者及 Pages 授權網域已設定。本機真實 Google 登入與重新整理恢復已通過，公開版需在程式部署後重測。

## 尚未提供的正式服務

目前訂單、付款和一般管理資料仍是 `localStorage` 展示資料，沒有伺服器端儲存或授權；它們不能保護真實交易或營運資料。學生證核驗則另依下方 Firestore 流程存放，需先建立資料庫並發布規則後才可使用。

## 學生證照片核驗（Firebase Firestore）

真實 Google 學生帳號可在「個人資料」拍攝／選擇學生證照片；瀏覽器會先把照片縮小為 JPEG（最多 420 KiB），再傳送至 `studentVerifications/{Firebase UID}` 私有文件。照片不會存進 `localStorage`。僅本人及程式指定的管理者 `sam2598580@gmail.com` 可以讀取；管理者核驗通過或退回後，照片影像會從文件刪除，只留下結果、時間及選填備註。展示帳號不能上傳或審核真實照片。

這個流程使用 Cloud Firestore，不使用 Cloud Storage，因此不需為 Storage 升級 Blaze；Firestore 本身仍需在 Firebase 專案建立。Firestore 資料庫位置一經建立無法變更，建議選台灣 `asia-east1`。建立後請部署本 repo 的 `firestore.rules`（使用 Firebase CLI：`firebase deploy --only firestore:rules`，或在 Firebase Console → Firestore → 規則貼入同一份規則並發布）。規則部署前，真實學生上傳和管理者審核會被拒絕。

截至 2026-12-16，使用者選擇暫不建立 Firestore。學生證程式及規則目前只在本機 repo，尚未推送或部署；公開網站仍使用舊的展示核驗流程。

Firestore 的免費配額有限，應在 Firebase Console 留意使用量與預算通知。學生證屬敏感個資，請只拍攝核驗所需範圍，避免把照片貼到公開議題或展示畫面。

## 本機執行

需要 Node.js 20 或更新版本：

```sh
node server.js
```

瀏覽器開啟 `http://localhost:4173`（Firebase 已授權的本機網域）。展示帳號僅供流程體驗；登入狀態與展示資料保存在瀏覽器 `localStorage`。

## 測試

```sh
node --test
```

## GitHub Pages 與交付

公開網站：[巷口代買 GitHub Pages](https://sam2598580-lgtm.github.io/class_1204/)

測試表、驗收報告、三分鐘操作體驗影片及三頁簡報位於：

- [原始操作試驗檢核表](testing/執行版_2026-12-16/操作試驗檢核表.csv)
- [學生證功能補充操作試驗檢核表](testing/補充版_2026-12-16/操作試驗檢核表.csv)
- [學生證功能補充 AI 技術檢核表](testing/補充版_2026-12-16/AI技術檢核表.csv)
- [學生證功能補充系統測試與驗收報告](testing/補充版_2026-12-16/系統測試與驗收報告.md)
- [三分鐘操作體驗影片](deliverables/2026-12-16/校園代買網站操作體驗_3分鐘.mp4)
- [三頁系統介紹簡報](deliverables/2026-12-16/校園代買系統介紹_3頁簡報.pptx)
