import test from "node:test";
import assert from "node:assert/strict";
import { createSeedState } from "../src/mock-data.js";
import { distanceTo, renderApp } from "../src/views.js";
import { feeForDistance } from "../src/domain.js";
import { formatNtd } from "../src/mock-data.js";
import { isGoogleAuthConfigured } from "../src/firebase-config.js";

function asUser(uid) {
  const state = createSeedState();
  state.currentUserId = uid;
  return state;
}

test("登入頁提供 Google OAuth 與不付款體驗入口", () => {
  const html = renderApp(createSeedState(), "discover", { guest: false });
  assert.match(html, /data-action="login-google"/);
  assert.doesNotMatch(html, /Google 登入（模擬）/);
  assert.match(html, /data-action="experience-start"/);
  assert.doesNotMatch(html, /快速體驗帳號|demo-account|login-demo/);
  assert.doesNotMatch(html, /guest-browse/);
  assert.equal((html.match(/data-action=/g) || []).length, 2);
  assert.equal(html.includes("真實登入尚未啟用"), !isGoogleAuthConfigured());
});

test("首頁不顯示舊店家瀏覽提示橫幅；待核驗狀態可直達學生證區塊", () => {
  const html = renderApp(asUser("stu-pending"), "discover", {});
  assert.doesNotMatch(html, /demo-banner|店家資訊瀏覽|線上代買與付款服務準備中|重設體驗資料/);
  assert.match(html, /data-action="open-student-verification"/);

  const applicantState = createSeedState();
  applicantState.users.push({ uid: "google-applicant", displayName: "申請學生", email: "student@example.edu", studentStatus: "pending", authProvider: "google" });
  applicantState.currentUserId = "google-applicant";
  assert.match(renderApp(applicantState, "profile", {}), /id="student-id-verification"/);
});

test("訪客可直接選店家餐點並調整選餐清單，但尚不能下單", () => {
  const state = createSeedState();
  const list = renderApp(state, "discover", { guest: true, area: "all", query: "" });
  assert.match(list, /宵夜街/);
  assert.match(list, /東東生鮮手工大水餃/);
  assert.match(list, /data-action="open-store"/);
  assert.match(list, /role="button" tabindex="0" aria-label="查看東東生鮮手工大水餃/);
  const menu = renderApp(state, "store", { guest: true, selectedStoreId: "moon-kitchen", area: "all" });
  assert.match(menu, /韭菜水餃 10 顆/);
  assert.match(menu, /在 Google Maps 查看/);
  assert.match(menu, /體驗下單不會付款/);
  assert.match(menu, /data-action="add-cart"/);
  assert.match(menu, /選餐清單/);
  assert.doesNotMatch(menu, /開啟店家公開菜單|搜尋菜單與近期餐點照片/);
  const selected = renderApp(state, "store", {
    guest: true, selectedStoreId: "moon-kitchen", area: "all",
    cart: [{ storeId: "moon-kitchen", itemId: "dong-01", name: "韭菜水餃 10 顆", priceNtd: 85, quantity: 1 }],
  });
  assert.match(selected, /data-action="cart-plus"/);
  assert.doesNotMatch(menu, /data-form="checkout"/);
});

test("店家詳情使用站內菜單選品，不把消費者導去外部菜單", () => {
  const state = createSeedState();
  const menu = renderApp(state, "store", { guest: true, selectedStoreId: "manshiki", area: "all", cart: [] });
  assert.match(menu, /炙燒牛丼/);
  assert.match(menu, /一般價 \$150/);
  assert.match(menu, /菜單價格參考/);
  assert.match(menu, /data-action="add-cart" data-store-id="manshiki"/);
  assert.doesNotMatch(menu, /ubereats\.com\/tw\/store/);
  const selected = renderApp(state, "store", {
    guest: true, selectedStoreId: "manshiki", area: "all",
    cart: [{ storeId: "manshiki", itemId: "manshiki-01", name: "炙燒牛丼", priceNtd: 150, quantity: 2 }],
  });
  assert.match(selected, /炙燒牛丼/);
  assert.match(selected, /選餐小計<\/span><strong>\$300/);
  assert.match(selected, /data-action="cart-minus"/);
  assert.match(selected, /清空選餐/);
});

test("校園內三家分店菜單依類別整理並能加入選餐清單", () => {
  const state = createSeedState();
  const cases = [
    ["comebuy-ncu", "小葉紅茶", "原葉鮮萃茶 TEAPRESSO"],
    ["wooden-house-waffle", "原味鬆餅", "找甜的鬆餅"],
    ["louisa-ncu", "咖啡拿鐵-大熱", "經典義式咖啡"],
  ];
  for (const [storeId, itemName, category] of cases) {
    const store = state.stores.find((entry) => entry.id === storeId);
    assert.ok(store.items.length > 10, `${store.name} has a store menu`);
    const html = renderApp(state, "store", { guest: true, selectedStoreId: storeId, area: "all", cart: [] });
    assert.match(html, new RegExp(itemName));
    assert.match(html, new RegExp(category));
    assert.match(html, new RegExp(`data-action="add-cart" data-store-id="${storeId}"`));
    assert.match(html, /可直接選餐加入清單/);
  }
});

test("消費者選擇地圖位置後，店家距離與預估跑腿費依距離級距同步重算", () => {
  const state = createSeedState();
  const store = state.stores.find((item) => item.id === "moon-kitchen");
  const campus = { latitude: 24.9684403, longitude: 121.1915503 };
  const selected = { latitude: 24.959, longitude: 121.205 };
  const campusFee = feeForDistance(store.feeBands, distanceTo(campus, store));
  const selectedFee = feeForDistance(store.feeBands, distanceTo(selected, store));
  assert.notEqual(selectedFee, campusFee);

  const html = renderApp(state, "discover", {
    guest: true, area: "all", query: "", userLocation: selected, locationPickerOpen: true,
  });
  assert.match(html, /在地圖點一下放置圖釘，也可以拖曳圖釘微調/);
  assert.match(html, /consumer-location-map/);
  assert.match(html, /© OpenStreetMap 貢獻者/);
  assert.match(html, /目前選定：24\.95900, 121\.20500/);
  assert.ok(html.includes(`預估跑腿費 ${formatNtd(selectedFee)}`));
  assert.match(html, new RegExp(`離你約 ${distanceTo(selected, store).toFixed(1)} km`));
  assert.ok(!html.includes(`預估跑腿費 ${formatNtd(campusFee)}`));
});

test("一般消費者可按一般價購買；核驗學生會看到已設定的學生價", () => {
  const state = createSeedState();
  const item = state.stores.find((store) => store.id === "moon-kitchen").items.find((entry) => entry.id === "dong-01");
  item.studentPriceNtd = 75;
  const guestMenu = renderApp(state, "store", { guest: true, selectedStoreId: "moon-kitchen", area: "all" });
  assert.match(guestMenu, /一般消費者可依一般價消費，不需要學生證/);
  assert.match(guestMenu, /一般價 \$85/);
  assert.match(guestMenu, /學生優惠價 \$75/);
  state.currentUserId = "stu-001";
  const studentMenu = renderApp(state, "store", { selectedStoreId: "moon-kitchen", cart: [] });
  assert.match(studentMenu, /學生價 \$75/);
  assert.match(renderApp(asUser("stu-pending"), "profile", {}), /一般消費者可依一般價格選購/);
  assert.match(renderApp(asUser("stu-pending"), "profile", {}), /跑腿接單屬校園服務，仍限已核驗學生/);
});

test("待核驗學生看不到待接訂單明細", () => {
  const html = renderApp(asUser("stu-pending"), "runner", {});
  assert.match(html, /跑腿接單仍須學生身分核驗/);
  assert.doesNotMatch(html, /招牌綜合滷味/);
  assert.doesNotMatch(html, /data-action="claim-order"/);
});

test("跑腿者的已承接訂單包含完成紀錄，可進入訂單評價流程", () => {
  const state = asUser("stu-002");
  const html = renderApp(state, "runner", { runnerFilter: "mine" });
  assert.match(html, /我已接取/);
  assert.match(html, /查看訂單/);
  const detail = renderApp(state, "order", { selectedOrderId: "order-demo-complete" });
  assert.match(detail, /為這次合作留下評價/);
});

test("已核驗學生可選菜單並進入不付款體驗結帳", () => {
  const state = asUser("stu-001");
  const ui = { selectedStoreId: "moon-kitchen", cart: [{ storeId: "moon-kitchen", itemId: "dong-01", name: "韭菜水餃 10 顆", priceNtd: 85, quantity: 1 }], orderFilter: "active" };
  const store = renderApp(state, "store", ui);
  assert.match(store, /韭菜水餃 10 顆/);
  assert.match(store, /體驗下單不會付款/);
  assert.match(store, /data-action="cart-plus"/);
  assert.match(store, /選餐清單/);
  const checkout = renderApp(state, "checkout", ui);
  assert.match(checkout, /建立訂單/);
  assert.match(checkout, /不會實際收款/);
  assert.doesNotMatch(checkout, /模擬付款並建立訂單/);
  assert.match(renderApp(state, "orders", ui), /我的訂單/);
  assert.match(renderApp(asUser("stu-002"), "order", { selectedOrderId: "order-demo-open" }), /不會實際收款/);
});

test("全部 29 間店的結帳頁都提供三種付款方式畫面", () => {
  const state = asUser("stu-001");
  assert.equal(state.stores.length, 29);
  for (const store of state.stores) {
    const item = store.items[0];
    const html = renderApp(state, "checkout", {
      selectedStoreId: store.id,
      cart: [{ storeId: store.id, itemId: item.id, name: item.name, priceNtd: item.priceNtd, quantity: 1 }],
    });
    assert.match(html, /value="cash"/);
    assert.match(html, /value="credit_card"/);
    assert.match(html, /value="line_pay"/);
    assert.match(html, /不會扣款/);
  }
});

test("登入後的側欄清楚說明可選付款方式但不會扣款", () => {
  const html = renderApp(asUser("stu-001"), "discover", {});
  assert.match(html, /可選付款方式，不會扣款/);
  assert.doesNotMatch(html, /付款功能已停用/);
});

test("真實 Google 學生可以拍照或選擇學生證，展示帳號不能提交照片", () => {
  const state = createSeedState();
  const applicant = { uid: "google-student-01", displayName: "測試學生", email: "student@example.edu", studentStatus: "pending", authProvider: "google" };
  state.users.push(applicant);
  state.currentUserId = applicant.uid;
  const html = renderApp(state, "profile", {});
  assert.match(html, /data-form="student-id"/);
  assert.match(html, /type="file"[^>]+capture="environment"/);
  assert.match(html, /privacyConsent/);
  assert.match(html, /sam2598580@gmail\.com/);

  const demo = renderApp(asUser("stu-pending"), "profile", {});
  assert.match(demo, /展示帳號只供體驗畫面/);
  assert.doesNotMatch(demo, /data-form="student-id"/);
});

test("指定 Google 管理者可檢視私有學生證申請", () => {
  const state = createSeedState();
  const admin = state.users.find((user) => user.uid === "admin-001");
  Object.assign(admin, { email: "sam2598580@gmail.com", authProvider: "google" });
  state.currentUserId = admin.uid;
  const html = renderApp(state, "admin", { adminTab: "verification", studentVerifications: [{ uid: "applicant-01", displayName: "測試學生", email: "student@example.edu", photoMimeType: "image/jpeg", photoData: "cGhvdG8=", submittedAt: "2026-12-16T01:00:00.000Z" }] });
  assert.match(html, /PRIVATE STUDENT ID REVIEW/);
  assert.match(html, /data:image\/jpeg;base64,cGhvdG8=/);
  assert.match(html, /data-cloud="true"/);
});

test("管理者可查詢訂單、編輯菜單、費率和處理例外", () => {
  const state = asUser("admin-001");
  assert.match(renderApp(state, "admin", { adminTab: "stores" }), /data-form="edit-menu-item"/);
  assert.match(renderApp(state, "admin", { adminTab: "stores" }), /data-form="edit-store"/);
  assert.match(renderApp(state, "admin", { adminTab: "stores" }), /data-form="fee-bands"/);
  const ops = renderApp(state, "admin", { adminTab: "operations", adminOrderFilter: { id: "", status: "all", date: "" } });
  assert.match(ops, /data-form="admin-order-search"/);
  assert.match(ops, /建立日期/);
  assert.match(ops, /取消申請與爭議/);
});

test("一般學生不能開啟管理者控制台，已登入頁面不提供身份升權切換", () => {
  const html = renderApp(asUser("stu-001"), "admin", {});
  assert.match(html, /只有管理者可以使用此頁面/);
  assert.doesNotMatch(html, /data-control="switch-user"/);
});

test("樣式表包含桌機與手機斷點及手機導覽列", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /@media \(max-width: 760px\)/);
  assert.match(css, /@media \(max-width: 375px\)/);
  assert.match(css, /\.mobile-nav/);
  assert.match(css, /\.store-card:focus-visible/);
  assert.match(css, /\.verification-link:hover/);
  assert.match(css, /\.verification-link:focus-visible/);
  assert.match(css, /\.verification-notice \.verify-icon/);
});
