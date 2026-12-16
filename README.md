# 巷口代買｜中央大學周邊店家資訊網站

原生 HTML、CSS、JavaScript 前端。網站現列中央大學宵夜街可查證的公開店家資訊，並附地圖、目錄及公開菜單來源。Google 登入連接 Firebase Authentication；學生證核驗需要 Firestore，目前尚未建立。

**目前可用範圍：**消費者登入後可查店家地址、公開營業資訊，並在已整理菜單的店家頁面直接選擇餐點、調整數量及查看小計。菜單待補的店家不會顯示未核實的品項。選餐清單只供參考，不會建立訂單；店家尚未確認與本站合作，所以線上代買、建立訂單及付款入口均保持關閉。網站沒有真實收款功能；現有跑腿、管理和訂單流程仍是瀏覽器 `localStorage` 展示資料，不可用於真實交易。

店家資訊來源、查詢日期及營運限制見 [中央大學周邊店家資料來源](testing/中央大學周邊店家資料來源.md)。

## 啟用 Google 登入

GitHub Pages 是靜態主機，Firebase Web App 的用戶端設定已填入 [src/firebase-config.js](src/firebase-config.js)。這些 Web 設定值（`apiKey`、`authDomain`、`projectId`、`appId`）會公開給瀏覽器，**不要填入 service account 私鑰或其他伺服器密鑰**。

1. Firebase 專案已有 Web App，且 **Authentication → Sign-in method** 的 Google 提供者已啟用。
2. `localhost` 和 `sam2598580-lgtm.github.io` 已列在 Authentication 授權網域。
3. 程式推送部署後，按「使用 Google 帳號登入」；登入後會進入待核驗狀態。

登入程式已連到 Firebase 專案；Google 提供者及 Pages 授權網域已設定。本機真實 Google 登入與重新整理恢復已通過，公開版需在程式部署後重測。

## 尚未提供的正式服務

目前沒有正式訂單後端、伺服器端授權、付款通知或退款介接。正式收款暫定評估綠界信用卡及 ATM 虛擬帳號兩種方式，兩者都尚未接線啟用；需先完成商戶審核、決定款項收取主體、建立受保護的訂單資料庫與公開 HTTPS 後端，並在主機密鑰設定中輸入金流憑證。GitHub Pages 只能提供靜態檔案，不能安全存放付款金鑰或接收金流回呼。

## 一般價、學生價與學生證核驗

消費者不需學生證即可依一般價格消費。管理者可為個別菜單品項設定較低的學生價；只有完成核驗的學生帳號會套用該價，未標示學生價的品項依一般價計算。跑腿接單仍限已核驗學生。

目前網站僅提供店家與公開菜單資訊，線上訂購、付款與學生優惠尚未啟用。GitHub Pages 為靜態網站，管理者的本機展示資料不會同步成全站價目。

## 學生證照片核驗（Firebase Firestore）

真實 Google 學生帳號可在「個人資料」拍攝／選擇學生證照片；瀏覽器會先把照片縮小為 JPEG（最多 420 KiB），再傳送至 `studentVerifications/{Firebase UID}` 私有文件。照片不會存進 `localStorage`。僅本人及程式指定的管理者 `sam2598580@gmail.com` 可以讀取；管理者核驗通過或退回後，照片影像會從文件刪除，只留下結果、時間及選填備註。展示帳號不能上傳或審核真實照片。

這個流程使用 Cloud Firestore，不使用 Cloud Storage，因此不需為 Storage 升級 Blaze；Firestore 本身仍需在 Firebase 專案建立。Firestore 資料庫位置一經建立無法變更，建議選台灣 `asia-east1`。建立後請部署本 repo 的 `firestore.rules`（使用 Firebase CLI：`firebase deploy --only firestore:rules`，或在 Firebase Console → Firestore → 規則貼入同一份規則並發布）。規則部署前，真實學生上傳和管理者審核會被拒絕。

截至 2026-12-16，使用者選擇暫不建立 Firestore。尚未建立資料庫並部署規則，因此真實學生照片送件與審核尚不可用；學生證照片流程目前不能在公開網站啟用。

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
- [中央大學周邊店家資料來源](testing/中央大學周邊店家資料來源.md)
- [正式營運準備操作試驗檢核表](testing/實際營運準備補充_2026-12-16/操作試驗檢核表.csv)
- [正式營運準備 AI 技術檢核表](testing/實際營運準備補充_2026-12-16/AI技術檢核表.csv)
- [正式營運準備系統測試與驗收報告](testing/實際營運準備補充_2026-12-16/系統測試與驗收報告.md)
- [中央大學周邊店家資料來源](testing/中央大學周邊店家資料來源.md)
- [三分鐘操作體驗影片](deliverables/2026-12-16/校園代買網站操作體驗_3分鐘.mp4)
- [三頁系統介紹簡報](deliverables/2026-12-16/校園代買系統介紹_3頁簡報.pptx)
