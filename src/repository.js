import { STORAGE_KEY, createSeedState } from "./mock-data.js?v=google-order-experience-20261216";
import { calculateFoodSubtotal, calculateTotal, canReview, canTransition, feeForDistance, isApprovedStudent, priceForCustomer } from "./domain.js?v=google-order-experience-20261216";
import { isStudentVerificationAdmin } from "./firebase-config.js?v=google-order-experience-20261216";

const clone = (value) => JSON.parse(JSON.stringify(value));
const now = () => new Date().toISOString();
const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export class MockRepository {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    this.state = this.#read();
  }

  #read() {
    try {
      const saved = this.storage?.getItem(STORAGE_KEY);
      if (!saved) return createSeedState();
      const state = JSON.parse(saved);
      const seededState = createSeedState();
      const catalog = seededState.stores;
      state.users ||= [];
      for (const user of seededState.users.filter((entry) => entry.isExperience)) {
        if (!state.users.some((entry) => entry.uid === user.uid)) state.users.push(user);
      }
      state.stores ||= [];
      for (const store of catalog) {
        const existing = state.stores.find((entry) => entry.id === store.id);
        if (!existing) {
          state.stores.push(store);
          continue;
        }
        for (const key of ["latitude", "longitude", "categoryGroup", "photoUrl"]) {
          if (store[key] !== undefined) existing[key] = store[key];
        }
        for (const key of ["sourceUrl", "menuSourceUrl", "menuSearchUrl", "menuUpdatedAt", "photoSourceUrl", "photoCredit"]) delete existing[key];
        if (store.description && /公開來源|取自公開|公開外送菜單|不同公開來源|時段取自|Uber Eats/.test(existing.description || "")) existing.description = store.description;
        if (store.menuVerified) existing.priceNote = "菜單價格與供應請以店家公告為準。";
        if (!Array.isArray(existing.items)) existing.items = [];
        for (const item of existing.items) {
          const catalogItem = store.items?.find((candidate) => candidate.id === item.id);
          if (catalogItem) {
            if (catalogItem.imageUrl) item.imageUrl = catalogItem.imageUrl;
            if (/Uber Eats|平台參考價/.test(`${item.description || ""} ${item.tag || ""}`)) {
              item.description = catalogItem.description;
              item.tag = catalogItem.tag;
            }
          }
        }
        if (existing.items.length === 0 && store.items?.length) existing.items = store.items;
      }
      // A Google identity must be restored from Firebase Auth, never trusted from app storage.
      if (state.users?.find((user) => user.uid === state.currentUserId)?.authProvider === "google") state.currentUserId = null;
      return state;
    } catch {
      return createSeedState();
    }
  }

  #commit(mutator) {
    mutator(this.state);
    this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.state));
    return this.getState();
  }

  getState() { return clone(this.state); }
  getCurrentUser() { return this.state.users.find((user) => user.uid === this.state.currentUserId) || null; }
  getUser(uidValue) { return this.state.users.find((user) => user.uid === uidValue) || null; }
  getStore(storeId) { return this.state.stores.find((store) => store.id === storeId) || null; }
  ensureExperienceAccount(uidValue) {
    const account = createSeedState().users.find((user) => user.uid === uidValue && user.isExperience);
    if (!account) throw new Error("找不到此體驗帳號");
    if (!this.getUser(uidValue)) {
      this.#commit((state) => {
        state.users ||= [];
        if (!state.users.some((user) => user.uid === uidValue)) state.users.push(account);
      });
    }
    return this.getUser(uidValue);
  }
  signIn(uidValue) {
    if (!this.getUser(uidValue)) throw new Error("找不到此示範帳號");
    this.#commit((state) => { state.currentUserId = uidValue; });
    return this.getCurrentUser();
  }

  signInGoogle({ uid: googleUid, email = "", displayName = "Google 使用者" }) {
    if (!googleUid || !email) throw new Error("Google 帳號沒有提供有效的使用者識別資料");
    const appUid = `google-${googleUid}`;
    this.#commit((state) => {
      let user = state.users.find((item) => item.uid === appUid);
      if (!user) {
        user = { uid: appUid, displayName: String(displayName).slice(0, 80), email: String(email).slice(0, 254), studentStatus: "pending", verificationNote: "", verifiedBy: null, verifiedAt: null, createdAt: now(), authProvider: "google" };
        state.users.push(user);
      } else {
        user.displayName = String(displayName || user.displayName).slice(0, 80);
        user.email = String(email).slice(0, 254);
        user.authProvider = "google";
      }
      if (isStudentVerificationAdmin(email)) {
        user.isAdmin = true;
        user.studentStatus = "approved";
      } else {
        delete user.isAdmin;
      }
      state.currentUserId = appUid;
    });
    this.enableExperienceMode();
    return this.getCurrentUser();
  }
  setGoogleStudentVerification(googleUid, verification) {
    const appUid = `google-${googleUid}`;
    this.#commit((state) => {
      const user = state.users.find((item) => item.uid === appUid && item.authProvider === "google");
      if (!user || user.isAdmin) return;
      user.studentStatus = verification?.status === "approved" ? "approved" : verification?.status === "rejected" ? "rejected" : "pending";
      user.verificationNote = String(verification?.reviewNote || "").slice(0, 200);
      user.verifiedBy = verification?.reviewedBy || null;
      user.verifiedAt = verification?.reviewedAt || null;
    });
    return this.getUser(appUid);
  }
  signOut() { this.#commit((state) => { state.currentUserId = null; }); }
  resetDemo() {
    this.state = createSeedState();
    this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.state));
    return this.getState();
  }

  enableExperienceMode() {
    this.#commit((state) => {
      state.config.serviceOpen = true;
      for (const store of state.stores) {
        if (!store.active || !store.items?.some((item) => item.available !== false)) continue;
        store.isOpen = true;
        store.acceptingOrders = true;
      }
    });
  }

  createOrder({ storeId, items, tipNtd = 0, note = "", runnerFeeNtd, distanceKm, paymentMethod = "cash" }) {
    const user = this.getCurrentUser();
    if (!user) throw new Error("請先使用 Google 帳號登入");
    const store = this.getStore(storeId);
    if (!this.state.config.serviceOpen || !store || !store.active) throw new Error("此店家或校園服務目前未開放下單");
    if (store.acceptingOrders === false) throw new Error("此店家尚未確認與本站合作，目前只提供店家資訊參考");
    if (!store.isOpen) throw new Error("此店家或校園服務目前未開放下單");
    if (!Array.isArray(items)) throw new Error("訂單餐點資料無效");
    if (!["cash", "credit_card", "line_pay"].includes(paymentMethod)) throw new Error("請選擇付款方式");
    const snapshots = items.map(({ itemId, quantity }) => {
      const item = store.items.find((candidate) => candidate.id === itemId);
      if (!item || !item.available) throw new Error("菜單品項已售罄或不存在");
      const qty = Number(quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new Error("每項數量需介於 1 到 20 的整數");
      const price = priceForCustomer(item, user);
      return {
        itemId: item.id, name: item.name, unitPriceNtd: price.unitPriceNtd,
        regularUnitPriceNtd: price.regularPriceNtd, studentDiscountNtd: price.studentDiscountNtd,
        quantity: qty,
      };
    });
    if (!snapshots.length) throw new Error("請先選擇餐點");
    const foodSubtotalNtd = calculateFoodSubtotal(snapshots);
    const actualDistanceKm = Number.isFinite(Number(distanceKm)) && Number(distanceKm) >= 0 ? Number(distanceKm) : Number(store.distanceKm);
    const resolvedRunnerFeeNtd = Number.isFinite(Number(runnerFeeNtd)) && Number(runnerFeeNtd) >= 0
      ? Math.round(Number(runnerFeeNtd))
      : feeForDistance(store.feeBands, actualDistanceKm);
    const normalizedTip = Math.round(Number(tipNtd));
    const totalNtd = calculateTotal({ foodSubtotalNtd, runnerFeeNtd: resolvedRunnerFeeNtd, tipNtd: normalizedTip });
    const createdAt = now();
    const order = {
      id: uid("order"), customerUid: user.uid, runnerUid: null, storeId: store.id, status: "open",
      storeSnapshot: { name: store.name, area: store.area, distanceKm: actualDistanceKm, category: store.category, description: store.description },
      items: snapshots, foodSubtotalNtd, runnerFeeNtd: resolvedRunnerFeeNtd, tipNtd: normalizedTip, totalNtd,
      paymentMode: "none", paymentMethod, paymentStatus: "not_collected", experienceOnly: true,
      pickupPoint: { name: this.state.config.pickupPointName, description: this.state.config.pickupPointDescription },
      note: String(note).trim().slice(0, 240), createdAt, updatedAt: createdAt, events: [], reviewedBy: [], changeRequest: null,
    };
    this.#commit((state) => { state.orders.unshift(order); });
    return clone(order);
  }

  claimOrder(orderId, runnerUid = this.state.currentUserId) {
    const runner = this.getUser(runnerUid);
    if (!isApprovedStudent(runner)) throw new Error("只有已核驗學生可以接單");
    const order = this.state.orders.find((item) => item.id === orderId);
    if (!order || order.status !== "open") throw new Error("此訂單已被其他人接走");
    if (order.customerUid === runnerUid) throw new Error("不能接取自己的訂單");
    order.runnerUid = runnerUid;
    this.#move(order, "accepted", runnerUid);
    this.#commit(() => {});
    return clone(order);
  }

  updateOrderStatus(orderId, nextStatus, actorUid = this.state.currentUserId, reason = "") {
    const order = this.#order(orderId);
    const actor = this.getUser(actorUid);
    if (!actor) throw new Error("請先登入");
    if (!actor.isAdmin && actorUid !== order.customerUid && !(actorUid === order.runnerUid && isApprovedStudent(actor))) throw new Error("目前帳號沒有權限執行此狀態更新");
    if (nextStatus === "completed" && actorUid === order.customerUid && order.status === "ready_for_pickup") {
      this.#move(order, nextStatus, actorUid);
    } else if (actor.isAdmin && ["completed", "cancelled", "disputed"].includes(nextStatus)) {
      if (["completed", "cancelled", "disputed"].includes(nextStatus) && !String(reason).trim()) throw new Error("管理者結案或標記爭議時請填寫處理理由");
      this.#move(order, nextStatus, actorUid, String(reason).trim().slice(0, 240));
      if (nextStatus === "cancelled") order.paymentStatus = "not_collected";
    } else if (actorUid === order.runnerUid && ["purchasing", "ready_for_pickup"].includes(nextStatus)) {
      this.#move(order, nextStatus, actorUid);
    } else {
      throw new Error("目前帳號沒有權限執行此狀態更新");
    }
    this.#commit(() => {});
    return clone(order);
  }

  cancelOrder(orderId, actorUid = this.state.currentUserId) {
    const order = this.#order(orderId);
    if (!this.getUser(actorUid)) throw new Error("請先登入");
    if (actorUid !== order.customerUid || order.status !== "open") throw new Error("只有尚未接單的本人訂單可以直接取消");
    this.#move(order, "cancelled", actorUid, "消費者取消");
    order.paymentStatus = "not_collected";
    this.#commit(() => {});
    return clone(order);
  }

  requestCancellation(orderId, actorUid = this.state.currentUserId, reason = "") {
    const order = this.#order(orderId);
    if (!this.getUser(actorUid)) throw new Error("請先登入");
    if (actorUid !== order.customerUid || !["accepted", "purchasing", "awaiting_buyer_approval", "ready_for_pickup"].includes(order.status)) throw new Error("此訂單目前不能提出取消申請");
    order.cancellationReason = String(reason).trim().slice(0, 240);
    this.#move(order, "cancellation_requested", actorUid, order.cancellationReason || "消費者提出取消");
    this.#commit(() => {});
    return clone(order);
  }

  resolveCancellation(orderId, decision, adminUid = this.state.currentUserId, reason = "") {
    const admin = this.getUser(adminUid);
    if (!admin?.isAdmin) throw new Error("只有管理者可以處理取消申請");
    if (!["approve", "reject"].includes(decision)) throw new Error("取消申請處理結果無效");
    const order = this.#order(orderId);
    if (order.status !== "cancellation_requested") throw new Error("此訂單沒有待處理的取消申請");
    if (decision === "approve") {
      this.#move(order, "cancelled", adminUid, reason || "管理者核准取消");
      order.paymentStatus = "not_collected";
    } else {
      const previous = order.events.slice().reverse().find((event) => event.toStatus === "cancellation_requested")?.fromStatus || "accepted";
      this.#move(order, previous, adminUid, reason || "管理者駁回取消，恢復原狀態");
    }
    this.#commit(() => {});
    return clone(order);
  }

  requestChange(orderId, change, runnerUid = this.state.currentUserId) {
    const order = this.#order(orderId);
    if (!isApprovedStudent(this.getUser(runnerUid))) throw new Error("只有已核驗學生可以送出變更請求");
    if (runnerUid !== order.runnerUid || order.status !== "purchasing") throw new Error("只有採買中的承接者可以提出變更");
    const newItems = (change.items || order.items).map((item) => ({
      itemId: String(item.itemId || ""),
      name: String(item.name || "").trim().slice(0, 100),
      unitPriceNtd: Number(item.unitPriceNtd),
      quantity: Number(item.quantity),
    }));
    if (!newItems.length || newItems.some((item) => !item.name || !Number.isInteger(item.unitPriceNtd) || item.unitPriceNtd < 0 || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20)) {
      throw new Error("變更品項、單價或數量無效");
    }
    const originalItems = new Map(order.items.map((item) => [item.itemId, item]));
    if (newItems.length !== originalItems.size || newItems.some((item) => originalItems.get(item.itemId)?.quantity !== item.quantity)) throw new Error("變更請求必須保留原訂單的品項與數量");
    if (!String(change.reason || "").trim()) throw new Error("請填寫變更原因");
    const foodSubtotalNtd = calculateFoodSubtotal(newItems);
    const newTotalNtd = calculateTotal({ foodSubtotalNtd, runnerFeeNtd: order.runnerFeeNtd, tipNtd: order.tipNtd });
    order.changeRequest = { id: uid("change"), reason: String(change.reason || "品項缺貨").trim(), items: newItems, foodSubtotalNtd, newTotalNtd, requestedAt: now(), requestedBy: runnerUid, status: "pending" };
    this.#move(order, "awaiting_buyer_approval", runnerUid, order.changeRequest.reason);
    this.#commit(() => {});
    return clone(order);
  }

  respondToChange(orderId, accepted, customerUid = this.state.currentUserId) {
    const order = this.#order(orderId);
    if (!this.getUser(customerUid)) throw new Error("請先登入");
    if (customerUid !== order.customerUid || order.status !== "awaiting_buyer_approval" || !order.changeRequest) throw new Error("目前沒有可回覆的變更請求");
    order.changeRequest.status = accepted ? "accepted" : "rejected";
    order.changeRequest.respondedAt = now();
    if (accepted) {
      order.items = order.changeRequest.items;
      order.foodSubtotalNtd = order.changeRequest.foodSubtotalNtd;
      order.totalNtd = order.changeRequest.newTotalNtd;
      this.#move(order, "purchasing", customerUid, "消費者接受品項或價格變更");
    } else {
      this.#move(order, "cancellation_requested", customerUid, "消費者拒絕品項或價格變更");
    }
    this.#commit(() => {});
    return clone(order);
  }

  addReview(orderId, { rating, comment = "" }, reviewerUid = this.state.currentUserId) {
    const order = this.#order(orderId);
    if (!this.getUser(reviewerUid) || !canReview(order, reviewerUid)) throw new Error("只有訂單參與者可評價已完成訂單，每人每單只能評價一次");
    const stars = Number(rating);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new Error("請選擇 1 到 5 星");
    const review = { id: uid("review"), orderId, reviewerUid, revieweeUid: reviewerUid === order.customerUid ? order.runnerUid : order.customerUid, rating: stars, comment: String(comment).trim().slice(0, 240), hidden: false, createdAt: now() };
    this.#commit((state) => { state.reviews.unshift(review); const target = state.orders.find((item) => item.id === orderId); target.reviewedBy.push(reviewerUid); });
    return clone(review);
  }

  addReport(orderId, { category, description, reviewId = null }, reporterUid = this.state.currentUserId) {
    const order = this.#order(orderId);
    if (!this.getUser(reporterUid)) throw new Error("請先登入");
    if (![order.customerUid, order.runnerUid].includes(reporterUid)) throw new Error("只有訂單參與者可以提交檢舉");
    if (!String(description || "").trim()) throw new Error("請填寫檢舉說明");
    if (reviewId) {
      const review = this.state.reviews.find((item) => item.id === reviewId && item.orderId === orderId);
      if (!review) throw new Error("找不到此訂單的評價");
      if (review.revieweeUid !== reporterUid) throw new Error("只能檢舉涉及自己的評價");
    }
    const report = { id: uid("report"), orderId, reviewId, reporterUid, category: String(category), description: String(description).trim().slice(0, 500), status: "open", resolutionNote: "", handledBy: null, createdAt: now(), updatedAt: now() };
    this.#commit((state) => { state.reports.unshift(report); });
    return clone(report);
  }

  setStudentStatus(userUid, status, note = "", adminUid = this.state.currentUserId) {
    this.#requireAdmin(adminUid);
    if (!["pending", "approved", "rejected"].includes(status)) throw new Error("學生核驗狀態無效");
    this.#commit((state) => {
      const user = state.users.find((item) => item.uid === userUid);
      if (!user || user.isAdmin) throw new Error("找不到可核驗學生");
      user.studentStatus = status; user.verificationNote = String(note).trim().slice(0, 200); user.verifiedBy = adminUid; user.verifiedAt = now();
    });
  }

  updateStore(storeId, changes, adminUid = this.state.currentUserId) {
    this.#requireAdmin(adminUid);
    const original = this.state.stores.find((item) => item.id === storeId);
    if (!original) throw new Error("找不到店家");
    const name = changes.name === undefined ? original.name : String(changes.name).trim();
    const area = changes.area === undefined ? original.area : String(changes.area);
    const category = changes.category === undefined ? original.category : String(changes.category).trim();
    const description = changes.description === undefined ? original.description : String(changes.description).trim().slice(0, 240);
    if (!name || !category || !["night_market", "back_gate"].includes(area)) throw new Error("請設定有效的店家名稱、商圈與類別");
    const distanceKm = changes.distanceKm === undefined ? original.distanceKm : Number(changes.distanceKm);
    const feeBands = changes.feeBands
      ? changes.feeBands.map((band) => ({ maxKm: Number(band.maxKm), feeNtd: Number(band.feeNtd) })).sort((a, b) => a.maxKm - b.maxKm)
      : clone(original.feeBands);
    if (!Number.isFinite(distanceKm) || distanceKm < 0 || distanceKm > 99) throw new Error("店家距離需介於 0 至 99 公里");
    if (!feeBands.length || feeBands.some((band, index) => !Number.isFinite(band.maxKm) || band.maxKm <= 0 || !Number.isInteger(band.feeNtd) || band.feeNtd < 0 || (index > 0 && band.maxKm === feeBands[index - 1].maxKm))) throw new Error("距離級距或跑腿費設定無效");
    if (feeBands.at(-1).maxKm < distanceKm) throw new Error("最遠距離級距必須涵蓋此店家");
    this.#commit((state) => {
      const store = state.stores.find((item) => item.id === storeId);
      if (changes.name !== undefined) store.name = name;
      if (changes.area !== undefined) store.area = area;
      if (changes.category !== undefined) store.category = category;
      if (changes.description !== undefined) store.description = description;
      if (changes.isOpen !== undefined) store.isOpen = Boolean(changes.isOpen);
      if (changes.active !== undefined) store.active = Boolean(changes.active);
      if (changes.distanceKm !== undefined) store.distanceKm = distanceKm;
      if (changes.feeBands) store.feeBands = feeBands;
    });
  }

  addStore({ name, area, category, description = "", distanceKm = 0.5 }, adminUid = this.state.currentUserId) {
    this.#requireAdmin(adminUid);
    if (!String(name).trim()) throw new Error("請輸入店家名稱");
    const distance = Number(distanceKm);
    if (!["night_market", "back_gate"].includes(area) || !String(category).trim() || !Number.isFinite(distance) || distance < 0 || distance > 99) throw new Error("請設定有效的商圈、類別與店家距離");
    const store = { id: uid("store"), name: String(name).trim(), area, category: String(category).trim(), description: String(description).trim(), distanceKm: distance, isOpen: false, active: true, feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }], items: [] };
    this.#commit((state) => { state.stores.push(store); });
    return clone(store);
  }

  addMenuItem(storeId, { name, description = "", priceNtd, studentPriceNtd = null }, adminUid = this.state.currentUserId) {
    this.#requireAdmin(adminUid);
    if (!String(name).trim() || !Number.isInteger(Number(priceNtd)) || Number(priceNtd) < 0) throw new Error("請填寫有效的品項名稱與整數價格");
    const parsedStudentPrice = studentPriceNtd === null || studentPriceNtd === "" ? null : Number(studentPriceNtd);
    if (parsedStudentPrice !== null && (!Number.isInteger(parsedStudentPrice) || parsedStudentPrice < 0 || parsedStudentPrice >= Number(priceNtd))) throw new Error("學生價需為 0 元以上且低於一般價格");
    const item = { id: uid("item"), name: String(name).trim(), description: String(description).trim().slice(0, 240), priceNtd: Number(priceNtd), studentPriceNtd: parsedStudentPrice, available: true, tag: "" };
    this.#commit((state) => { const store = state.stores.find((entry) => entry.id === storeId); if (!store) throw new Error("找不到店家"); store.items.push(item); });
    return clone(item);
  }

  updateMenuItem(storeId, itemId, changes, adminUid = this.state.currentUserId) {
    this.#requireAdmin(adminUid);
    if (changes.name !== undefined && !String(changes.name).trim()) throw new Error("品項名稱不可空白");
    this.#commit((state) => {
      const item = state.stores.find((entry) => entry.id === storeId)?.items.find((entry) => entry.id === itemId);
      if (!item) throw new Error("找不到菜單品項");
      const nextRegularPrice = changes.priceNtd === undefined ? Number(item.priceNtd) : Number(changes.priceNtd);
      if (!Number.isInteger(nextRegularPrice) || nextRegularPrice < 0) throw new Error("價格必須是 0 以上的整數金額");
      let nextStudentPrice = item.studentPriceNtd ?? null;
      if (changes.studentPriceNtd !== undefined) nextStudentPrice = changes.studentPriceNtd === null || changes.studentPriceNtd === "" ? null : Number(changes.studentPriceNtd);
      if (nextStudentPrice !== null && (!Number.isInteger(nextStudentPrice) || nextStudentPrice < 0 || nextStudentPrice >= nextRegularPrice)) throw new Error("學生價需為 0 元以上且低於一般價格；若不提供優惠請清空學生價欄位");
      if (changes.priceNtd !== undefined) item.priceNtd = nextRegularPrice;
      item.studentPriceNtd = nextStudentPrice;
      if (changes.available !== undefined) item.available = Boolean(changes.available);
      if (changes.name !== undefined) item.name = String(changes.name).trim();
      if (changes.description !== undefined) item.description = String(changes.description).trim().slice(0, 240);
    });
  }

  updateConfig(changes, adminUid = this.state.currentUserId) {
    this.#requireAdmin(adminUid);
    this.#commit((state) => {
      for (const key of ["pickupPointName", "pickupPointDescription", "serviceHours"]) if (changes[key] !== undefined) state.config[key] = String(changes[key]).trim();
      if (changes.serviceOpen !== undefined) state.config.serviceOpen = Boolean(changes.serviceOpen);
    });
  }

  resolveReport(reportId, { status, resolutionNote }, adminUid = this.state.currentUserId) {
    this.#requireAdmin(adminUid);
    this.#commit((state) => { const report = state.reports.find((item) => item.id === reportId); if (!report) throw new Error("找不到檢舉"); report.status = status; report.resolutionNote = String(resolutionNote || "").trim().slice(0, 300); report.handledBy = adminUid; report.updatedAt = now(); });
  }

  hideReview(reviewId, hidden, adminUid = this.state.currentUserId) {
    this.#requireAdmin(adminUid);
    this.#commit((state) => { const review = state.reviews.find((item) => item.id === reviewId); if (!review) throw new Error("找不到評價"); review.hidden = Boolean(hidden); });
  }

  #order(orderId) { const order = this.state.orders.find((item) => item.id === orderId); if (!order) throw new Error("找不到訂單"); return order; }
  #requireAdmin(uidValue) { if (!this.getUser(uidValue)?.isAdmin) throw new Error("只有管理者可以執行此操作"); }
  #move(order, next, actorUid, reason = "") {
    if (!canTransition(order.status, next)) throw new Error(`不允許由「${order.status}」轉為「${next}」`);
    const prev = order.status; order.status = next; order.updatedAt = now();
    order.events ||= []; order.events.push({ fromStatus: prev, toStatus: next, actorUid, reason, createdAt: order.updatedAt });
  }
}
