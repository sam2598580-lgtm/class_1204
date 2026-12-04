# 巷口代買｜校園代買前端原型

原生 HTML、CSS、JavaScript 前端；以 `localStorage` 和展示資料模擬帳號、訂單、付款及管理操作。本階段未連接 Firebase 或真實金流。

## 本機執行

需要 Node.js 20 或更新版本：

```sh
node server.js
```

瀏覽器開啟 `http://127.0.0.1:4173`。展示資料會保存在目前瀏覽器的 `localStorage`；頁面右上方可切換示範身份或重設資料。

## 功能測試

```sh
node --test
```

## GitHub Pages

此專案為靜態網站，推送至 GitHub 後可在 repository 的 **Settings → Pages** 選擇部署分支與根目錄。後續串接 Firebase 時，需將實際 Pages 網域加入 Firebase Authentication 的 Authorized domains，並用 Firestore Security Rules 限制每個角色的資料讀寫權限。
