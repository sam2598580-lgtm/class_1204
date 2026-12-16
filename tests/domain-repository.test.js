import test from "node:test";
import assert from "node:assert/strict";
import { calculateFoodSubtotal, calculateTotal, canTransition, feeForDistance, isApprovedStudent, priceForCustomer } from "../src/domain.js";
import { createSeedState } from "../src/mock-data.js";
import { MockRepository } from "../src/repository.js";

class MemoryStorage {
  value = null;
  getItem() { return this.value; }
  setItem(_key, value) { this.value = value; }
}

function makeRepo(uid = "stu-001") {
  const repo = new MockRepository(new MemoryStorage());
  // Unit tests exercise the retired local demo flow; the real store seed stays closed to orders.
  for (const storeId of ["moon-kitchen", "backgate-stew"]) {
    const store = repo.state.stores.find((entry) => entry.id === storeId);
    store.isOpen = true;
    store.acceptingOrders = true;
  }
  repo.signIn(uid);
  return repo;
}

function createFreshOrder(repo, overrides = {}) {
  return repo.createOrder({ storeId: "moon-kitchen", items: [{ itemId: "dong-01", quantity: 2 }], ...overrides });
}

function completeOrder(repo) {
  const order = createFreshOrder(repo);
  repo.claimOrder(order.id, "stu-002");
  repo.updateOrderStatus(order.id, "purchasing", "stu-002");
  repo.updateOrderStatus(order.id, "ready_for_pickup", "stu-002");
  repo.updateOrderStatus(order.id, "completed", "stu-001");
  return repo.getState().orders.find((item) => item.id === order.id);
}

test("金額、小計與每店距離級距計算正確，拒絕無效值", () => {
  assert.equal(calculateFoodSubtotal([{ unitPriceNtd: 115, quantity: 2 }, { unitPriceNtd: 35, quantity: 1 }]), 265);
  assert.equal(calculateTotal({ foodSubtotalNtd: 265, runnerFeeNtd: 20, tipNtd: 15 }), 300);
  assert.equal(feeForDistance([{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }], 0.8), 30);
  assert.throws(() => calculateFoodSubtotal([{ unitPriceNtd: 10, quantity: 1.2 }]), /數量無效/);
  assert.throws(() => calculateTotal({ foodSubtotalNtd: -1 }), /金額/);
  assert.throws(() => feeForDistance([], 1), /尚未設定/);
  assert.equal(canTransition("open", "accepted"), true);
  assert.equal(canTransition("completed", "open"), false);
  assert.equal(isApprovedStudent(createSeedState().users.find((user) => user.uid === "stu-001")), true);
  assert.deepEqual(priceForCustomer({ priceNtd: 100, studentPriceNtd: 85 }, createSeedState().users.find((user) => user.uid === "stu-001")), { unitPriceNtd: 85, regularPriceNtd: 100, studentDiscountNtd: 15 });
  assert.deepEqual(priceForCustomer({ priceNtd: 100, studentPriceNtd: 85 }, createSeedState().users.find((user) => user.uid === "stu-pending")), { unitPriceNtd: 100, regularPriceNtd: 100, studentDiscountNtd: 0 });
});

test("一般價格不需學生核驗；只有已核驗學生可接跑腿任務", () => {
  const repo = makeRepo("stu-pending");
  const regularOrder = createFreshOrder(repo);
  assert.equal(regularOrder.items[0].unitPriceNtd, 85);
  assert.equal(regularOrder.items[0].studentDiscountNtd, 0);
  assert.throws(() => repo.claimOrder("order-demo-open"), /已核驗學生/);

  repo.signIn("admin-001");
  repo.updateMenuItem("moon-kitchen", "dong-01", { studentPriceNtd: 75 });
  repo.signIn("stu-pending");
  assert.equal(createFreshOrder(repo).items[0].unitPriceNtd, 85);
  repo.signIn("stu-001");
  const studentOrder = createFreshOrder(repo);
  assert.equal(studentOrder.items[0].unitPriceNtd, 75);
  assert.equal(studentOrder.items[0].regularUnitPriceNtd, 85);
  assert.equal(studentOrder.items[0].studentDiscountNtd, 10);
});

test("舊版瀏覽器資料缺少菜單時會補入選餐品項且不保留外部菜單網址", () => {
  const storage = new MemoryStorage();
  const oldState = createSeedState();
  oldState.stores.find((store) => store.id === "manshiki").items = [];
  storage.value = JSON.stringify(oldState);
  const migrated = new MockRepository(storage).getStore("manshiki");
  assert.ok(migrated.items.some((item) => item.id === "manshiki-01"));
  assert.equal(migrated.menuSourceUrl, undefined);
});

test("舊版瀏覽器資料缺少體驗帳號時會自動補齊", () => {
  const storage = new MemoryStorage();
  const oldState = createSeedState();
  oldState.users = oldState.users.filter((user) => !user.isExperience);
  storage.value = JSON.stringify(oldState);
  const repo = new MockRepository(storage);
  repo.signIn("experience-buyer");
  assert.equal(repo.getCurrentUser().experienceRole, "buyer");
  assert.ok(repo.getState().users.some((user) => user.uid === "experience-runner"));
});

test("體驗登入入口可補建目前工作階段缺少的體驗帳號", () => {
  const repo = new MockRepository(new MemoryStorage());
  repo.state.users = repo.state.users.filter((user) => user.uid !== "experience-buyer");
  repo.ensureExperienceAccount("experience-buyer");
  repo.signIn("experience-buyer");
  assert.equal(repo.getCurrentUser().experienceRole, "buyer");
});

test("Google 帳號以 Firebase uid 建立唯一待核驗學生，重複登入沿用同一筆資料", () => {
  const storage = new MemoryStorage();
  const repo = new MockRepository(storage);
  const first = repo.signInGoogle({ uid: "firebase-123", email: "real@example.edu", displayName: "真實同學" });
  assert.equal(first.uid, "google-firebase-123");
  assert.equal(first.authProvider, "google");
  assert.equal(first.studentStatus, "pending");
  assert.equal(first.isAdmin, undefined);
  repo.signInGoogle({ uid: "firebase-123", email: "real@example.edu", displayName: "同學改名" });
  assert.equal(repo.getState().users.filter((user) => user.uid === "google-firebase-123").length, 1);
  assert.equal(repo.getCurrentUser().displayName, "同學改名");
  const restored = new MockRepository(storage);
  assert.equal(restored.getCurrentUser(), null, "App localStorage must not restore a Google session without Firebase Auth");
});

test("一般 Google 登入會自動開啟全店下單及不收款付款體驗", () => {
  const repo = new MockRepository(new MemoryStorage());
  repo.signInGoogle({ uid: "firebase-ordering", email: "buyer@example.edu", displayName: "一般登入者" });
  const stores = repo.getState().stores.filter((store) => store.active);
  assert.equal(stores.length, 29);
  assert.ok(stores.every((store) => store.isOpen && store.acceptingOrders && store.items.some((item) => item.available)));
  const store = stores.find((entry) => entry.id === "alley-noodle");
  const item = store.items.find((entry) => entry.available);
  const order = repo.createOrder({ storeId: store.id, items: [{ itemId: item.id, quantity: 1 }], paymentMethod: "line_pay" });
  assert.equal(order.paymentMethod, "line_pay");
  assert.equal(order.paymentStatus, "not_collected");
  assert.equal(order.experienceOnly, true);
});

test("管理者核驗通過後，同一學生帳號可建立訂單並承接他人訂單", () => {
  const repo = makeRepo("admin-001");
  repo.setStudentStatus("stu-pending", "approved", "校務資料確認完成");
  repo.signIn("stu-pending");
  const ownOrder = createFreshOrder(repo);
  const claimedOrder = repo.claimOrder("order-demo-open");
  assert.equal(ownOrder.customerUid, "stu-pending");
  assert.equal(claimedOrder.runnerUid, "stu-pending");
});

test("訂單凍結品項快照；預設店家關閉，建立的體驗訂單不收款", () => {
  const productionSeed = new MockRepository(new MemoryStorage());
  productionSeed.signIn("stu-001");
  assert.throws(() => createFreshOrder(productionSeed), /尚未確認與本站合作/);
  const repo = makeRepo();
  const order = createFreshOrder(repo, { tipNtd: 12.4, note: "少辣" });
  assert.equal(order.foodSubtotalNtd, 170);
  assert.equal(order.runnerFeeNtd, 20);
  assert.equal(order.tipNtd, 12);
  assert.equal(order.totalNtd, 202);
  assert.equal(order.status, "open");
  assert.equal(order.paymentMode, "none");
  assert.equal(order.paymentStatus, "not_collected");
  assert.equal(order.experienceOnly, true);
  assert.equal(order.storeSnapshot.name, "東東生鮮手工大水餃");
  assert.equal(order.items[0].name, "韭菜水餃 10 顆");
  assert.throws(() => createFreshOrder(repo, { items: [{ itemId: "dong-01", quantity: "NaN" }] }), /數量/);
  assert.throws(() => createFreshOrder(repo, { tipNtd: -5 }), /金額/);
  repo.signIn("admin-001");
  repo.updateMenuItem("moon-kitchen", "dong-01", { name: "新菜名", priceNtd: 999 });
  repo.updateStore("moon-kitchen", { name: "更新後店名" });
  assert.equal(repo.getState().orders.find((entry) => entry.id === order.id).items[0].name, "韭菜水餃 10 顆");
  assert.equal(repo.getState().orders.find((entry) => entry.id === order.id).items[0].unitPriceNtd, 85);
  assert.equal(repo.getState().orders.find((entry) => entry.id === order.id).storeSnapshot.name, "東東生鮮手工大水餃");
});

test("未營業或停用的服務及店家不能建立訂單", () => {
  const repo = makeRepo();
  repo.signIn("admin-001");
  repo.updateConfig({ serviceOpen: false });
  repo.signIn("stu-001");
  assert.throws(() => createFreshOrder(repo), /未開放/);
  repo.signIn("admin-001");
  repo.updateConfig({ serviceOpen: true });
  repo.updateStore("moon-kitchen", { isOpen: false });
  repo.signIn("stu-001");
  assert.throws(() => createFreshOrder(repo), /未開放/);
});

test("接單只允許一名核驗學生承接，且不可承接自己的訂單", () => {
  const repo = makeRepo();
  const order = createFreshOrder(repo);
  assert.throws(() => repo.claimOrder(order.id, "stu-001"), /自己的訂單/);
  repo.claimOrder(order.id, "stu-002");
  assert.equal(repo.getState().orders.find((entry) => entry.id === order.id).runnerUid, "stu-002");
  assert.throws(() => repo.claimOrder(order.id, "stu-001"), /已被其他人接走/);
});

test("體驗模式可在同一瀏覽器完成下單、接單與進度更新，全程不收款", () => {
  const repo = new MockRepository(new MemoryStorage());
  repo.enableExperienceMode();
  repo.signIn("experience-buyer");
  const order = createFreshOrder(repo, { distanceKm: 0.8, runnerFeeNtd: 30, note: "少冰" });
  assert.equal(order.status, "open");
  assert.equal(order.note, "少冰");
  assert.equal(order.runnerFeeNtd, 30);
  assert.equal(order.paymentMode, "none");
  assert.equal(order.paymentStatus, "not_collected");
  assert.equal(order.experienceOnly, true);

  repo.signIn("experience-runner");
  repo.claimOrder(order.id, "experience-runner");
  repo.updateOrderStatus(order.id, "purchasing", "experience-runner");
  repo.updateOrderStatus(order.id, "ready_for_pickup", "experience-runner");
  repo.signIn("experience-buyer");
  const completed = repo.updateOrderStatus(order.id, "completed", "experience-buyer");
  assert.equal(completed.status, "completed");
  assert.equal(completed.paymentStatus, "not_collected");
});

test("全部店家都能體驗下單並選擇現金、信用卡或 LINE Pay，且不會收款", () => {
  const repo = new MockRepository(new MemoryStorage());
  repo.ensureExperienceAccount("experience-buyer");
  repo.enableExperienceMode();
  repo.signIn("experience-buyer");
  const methods = ["cash", "credit_card", "line_pay"];
  const stores = repo.getState().stores.filter((store) => store.active);
  assert.equal(stores.length, 29);

  for (const store of stores) {
    assert.equal(store.isOpen, true, `${store.name} is open in experience mode`);
    assert.equal(store.acceptingOrders, true, `${store.name} accepts experience orders`);
    const item = store.items.find((entry) => entry.available);
    assert.ok(item, `${store.name} has an available item`);
    for (const paymentMethod of methods) {
      const order = repo.createOrder({ storeId: store.id, items: [{ itemId: item.id, quantity: 1 }], paymentMethod });
      assert.equal(order.paymentMethod, paymentMethod);
      assert.equal(order.paymentStatus, "not_collected");
      assert.equal(order.experienceOnly, true);
    }
  }
});

test("跑腿者與消費者只能執行自己角色允許的狀態更新", () => {
  const repo = makeRepo();
  const order = createFreshOrder(repo);
  repo.claimOrder(order.id, "stu-002");
  assert.throws(() => repo.updateOrderStatus(order.id, "purchasing", "stu-001"), /沒有權限/);
  repo.updateOrderStatus(order.id, "purchasing", "stu-002");
  repo.updateOrderStatus(order.id, "ready_for_pickup", "stu-002");
  assert.throws(() => repo.updateOrderStatus(order.id, "completed", "stu-002"), /沒有權限/);
  repo.updateOrderStatus(order.id, "completed", "stu-001");
  assert.equal(repo.getState().orders.find((entry) => entry.id === order.id).status, "completed");
});

test("取消申請被駁回後回復原狀態，核准後維持未收款", () => {
  const repo = makeRepo();
  const order = createFreshOrder(repo);
  repo.claimOrder(order.id, "stu-002");
  repo.requestCancellation(order.id, "stu-001", "臨時有事");
  assert.throws(() => repo.resolveCancellation(order.id, "approve", "stu-001"), /管理者/);
  repo.resolveCancellation(order.id, "reject", "admin-001", "繼續履約");
  assert.equal(repo.getState().orders.find((entry) => entry.id === order.id).status, "accepted");
  repo.requestCancellation(order.id, "stu-001", "再次取消");
  repo.resolveCancellation(order.id, "approve", "admin-001");
  const cancelled = repo.getState().orders.find((entry) => entry.id === order.id);
  assert.equal(cancelled.status, "cancelled");
  assert.equal(cancelled.paymentStatus, "not_collected");
});

test("管理者可留下處理理由，將待取餐訂單轉爭議並結案", () => {
  const repo = makeRepo();
  const order = createFreshOrder(repo);
  repo.claimOrder(order.id, "stu-002");
  repo.updateOrderStatus(order.id, "purchasing", "stu-002");
  repo.updateOrderStatus(order.id, "ready_for_pickup", "stu-002");
  assert.throws(() => repo.updateOrderStatus(order.id, "disputed", "admin-001"), /處理理由/);
  repo.updateOrderStatus(order.id, "disputed", "admin-001", "雙方對取餐時間有爭議");
  repo.updateOrderStatus(order.id, "cancelled", "admin-001", "核對後取消並退款");
  const resolved = repo.getState().orders.find((item) => item.id === order.id);
  assert.equal(resolved.status, "cancelled");
  assert.equal(resolved.paymentStatus, "not_collected");
  assert.equal(resolved.events.at(-1).reason, "核對後取消並退款");
});

test("變更請求暫停採買；買方接受後更新小計和總額，拒絕則進入取消流程", () => {
  const repo = makeRepo();
  const order = createFreshOrder(repo);
  repo.claimOrder(order.id, "stu-002");
  repo.updateOrderStatus(order.id, "purchasing", "stu-002");
  repo.requestChange(order.id, { reason: "原品項售完", items: [{ ...order.items[0], name: "替代餐點", unitPriceNtd: 125 }] }, "stu-002");
  assert.equal(repo.getState().orders.find((entry) => entry.id === order.id).status, "awaiting_buyer_approval");
  const updated = repo.respondToChange(order.id, true, "stu-001");
  assert.equal(updated.items[0].name, "替代餐點");
  assert.equal(updated.foodSubtotalNtd, 250);
  assert.equal(updated.totalNtd, 270);
  repo.requestChange(order.id, { reason: "另一品項缺貨" }, "stu-002");
  repo.respondToChange(order.id, false, "stu-001");
  assert.equal(repo.getState().orders.find((entry) => entry.id === order.id).status, "cancellation_requested");
});

test("完成訂單的消費者和跑腿者各可評價一次；一般消費者可評價本人完成的訂單", () => {
  const repo = makeRepo();
  const order = completeOrder(repo);
  repo.addReview(order.id, { rating: 5, comment: "準時" }, "stu-001");
  repo.addReview(order.id, { rating: 4 }, "stu-002");
  assert.equal(repo.getState().reviews.length, 2);
  assert.throws(() => repo.addReview(order.id, { rating: 5 }, "stu-001"), /每人每單只能評價一次/);
  const publicBuyer = makeRepo("stu-pending");
  const publicOrder = createFreshOrder(publicBuyer);
  publicBuyer.claimOrder(publicOrder.id, "stu-002");
  publicBuyer.updateOrderStatus(publicOrder.id, "purchasing", "stu-002");
  publicBuyer.updateOrderStatus(publicOrder.id, "ready_for_pickup", "stu-002");
  publicBuyer.updateOrderStatus(publicOrder.id, "completed", "stu-pending");
  assert.equal(publicBuyer.addReview(publicOrder.id, { rating: 5 }, "stu-pending").reviewerUid, "stu-pending");
  const secondOrder = completeOrder(repo);
  assert.throws(() => repo.addReview(secondOrder.id, { rating: 0 }, "stu-001"), /1 到 5/);
});

test("訂單參與者可檢舉評價，管理者可記錄處理並隱藏評價", () => {
  const repo = makeRepo();
  const order = completeOrder(repo);
  const review = repo.addReview(order.id, { rating: 1, comment: "測試文字" }, "stu-001");
  const report = repo.addReport(order.id, { category: "不當評價", description: "請檢視內容", reviewId: review.id }, "stu-002");
  assert.equal(report.reviewId, review.id);
  repo.resolveReport(report.id, { status: "resolved", resolutionNote: "已檢視" }, "admin-001");
  repo.hideReview(review.id, true, "admin-001");
  assert.equal(repo.getState().reports[0].status, "resolved");
  assert.equal(repo.getState().reviews[0].hidden, true);
  assert.throws(() => repo.addReport(order.id, { category: "其他", description: "非參與者" }, "stu-pending"), /參與者/);
});

test("管理者可以維護費率、菜單及店家；學生不能修改，且費率需涵蓋店距", () => {
  const repo = makeRepo("admin-001");
  repo.updateStore("moon-kitchen", { feeBands: [{ maxKm: 0.5, feeNtd: 22 }, { maxKm: 99, feeNtd: 45 }] });
  assert.equal(feeForDistance(repo.getStore("moon-kitchen").feeBands, 0.4), 22);
  assert.throws(() => repo.updateStore("moon-kitchen", { feeBands: [{ maxKm: 0.2, feeNtd: 20 }] }), /涵蓋/);
  const item = repo.addMenuItem("moon-kitchen", { name: "新餐點", priceNtd: 40, studentPriceNtd: 30 });
  assert.equal(item.studentPriceNtd, 30);
  assert.throws(() => repo.addMenuItem("moon-kitchen", { name: "錯誤折扣", priceNtd: 40, studentPriceNtd: 40 }), /低於一般價格/);
  repo.updateMenuItem("moon-kitchen", item.id, { studentPriceNtd: 25 });
  assert.equal(repo.getStore("moon-kitchen").items.at(-1).studentPriceNtd, 25);
  repo.updateMenuItem("moon-kitchen", item.id, { studentPriceNtd: "" });
  assert.equal(repo.getStore("moon-kitchen").items.at(-1).studentPriceNtd, null);
  repo.updateMenuItem("moon-kitchen", item.id, { name: "新品", priceNtd: 55 });
  assert.equal(repo.getState().stores.find((store) => store.id === "moon-kitchen").items.at(-1).name, "新品");
  assert.throws(() => repo.addStore({ name: "未授權", area: "back_gate", category: "小食" }, "stu-001"), /管理者/);
});
