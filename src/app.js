import { MockRepository } from "./repository.js?v=experience-login-fallback-20261216";
import { formatNtd } from "./mock-data.js?v=experience-login-fallback-20261216";
import { renderApp } from "./views.js?v=experience-login-fallback-20261216";
import { isGoogleAuthConfigured, signInWithGoogle, signOutGoogle, watchGoogleAuth } from "./firebase-auth.js?v=experience-login-fallback-20261216";
import { friendlyVerificationError, getStudentVerification, listPendingStudentVerifications, reviewStudentVerification, submitStudentId } from "./firebase-verification.js?v=experience-login-fallback-20261216";
import { isStudentVerificationAdmin } from "./firebase-config.js?v=experience-login-fallback-20261216";
import { feeForDistance, priceForCustomer } from "./domain.js?v=experience-login-fallback-20261216";

const CAMPUS_ORIGIN = { latitude: 24.9684403, longitude: 121.1915503 };
let activeLocationMap = null;
let leafletLoadPromise = null;

const repo = new MockRepository();
const root = document.querySelector("#app");
const toastRegion = document.querySelector("#toast-region");
const ui = {
  page: "discover", area: "all", query: "", allStores: false, selectedStoreId: null, cart: [],
  selectedOrderId: null, orderFilter: "active", runnerFilter: "available", adminTab: "verification",
  adminOrderFilter: { id: "", status: "all", date: "" }, modal: null, pendingAction: null,
  studentVerificationRecord: null, studentVerificationError: "", studentVerifications: null,
  studentVerificationsLoading: false, studentVerificationsError: "", studentVerificationsLoadedAt: 0,
};
let firebaseGoogleUser = null;

function state() { return repo.getState(); }
function currentUser() { return repo.getCurrentUser(); }
function render() {
  activeLocationMap?.remove();
  activeLocationMap = null;
  root.innerHTML = renderApp(state(), ui.page, ui);
  if (ui.locationPickerOpen) requestAnimationFrame(initializeLocationMap);
  const user = currentUser();
  if (ui.page === "admin" && ui.adminTab === "verification" && user?.authProvider === "google" && isStudentVerificationAdmin(user.email)) {
    refreshCloudVerifications(user);
  }
}

function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletLoadPromise) return leafletLoadPromise;
  leafletLoadPromise = new Promise((resolve, reject) => {
    if (!document.querySelector("link[data-leaflet-css]")) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      link.dataset.leafletCss = "true";
      document.head.append(link);
    }
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () => window.L ? resolve(window.L) : reject(new Error("地圖套件未載入"));
    script.onerror = () => reject(new Error("地圖套件載入失敗"));
    document.head.append(script);
  });
  return leafletLoadPromise;
}

function mapDistanceKm(origin, destination) {
  const radians = (value) => value * Math.PI / 180;
  const dLat = radians(destination.latitude - origin.latitude);
  const dLon = radians(destination.longitude - origin.longitude);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(origin.latitude)) * Math.cos(radians(destination.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function initializeLocationMap() {
  const element = document.getElementById("consumer-location-map");
  if (!element) return;
  loadLeaflet().then((L) => {
    if (!element.isConnected) return;
    const stores = state().stores.filter((store) => store.active && Number.isFinite(Number(store.latitude)) && Number.isFinite(Number(store.longitude)));
    const origin = ui.userLocation || CAMPUS_ORIGIN;
    const map = L.map(element, { scrollWheelZoom: false }).setView([origin.latitude, origin.longitude], 15);
    activeLocationMap = map;
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
    }).addTo(map);

    const nearest = stores.slice().sort((a, b) => mapDistanceKm(origin, a) - mapDistanceKm(origin, b))[0];
    if (nearest) L.polyline([[origin.latitude, origin.longitude], [nearest.latitude, nearest.longitude]], {
      color: "#df8057", weight: 3, opacity: 0.82, dashArray: "7 7",
    }).addTo(map);

    for (const store of stores) {
      const distance = mapDistanceKm(origin, store);
      let fee = null;
      try { fee = feeForDistance(store.feeBands, distance); } catch { /* 店家尚未設定此距離費率 */ }
      const marker = L.circleMarker([store.latitude, store.longitude], {
        radius: 7, color: "#fff", weight: 2, fillColor: "#1e8278", fillOpacity: 0.92,
      }).addTo(map);
      const popup = document.createElement("div");
      popup.className = "map-store-popup";
      const name = document.createElement("strong"); name.textContent = store.name;
      const distanceLine = document.createElement("span"); distanceLine.textContent = `${distance.toFixed(2)} km 直線距離`;
      const feeLine = document.createElement("span"); feeLine.textContent = fee === null ? "跑腿費待確認" : `預估跑腿費 ${formatNtd(fee)}`;
      popup.append(name, distanceLine, feeLine);
      marker.bindPopup(popup);
    }

    const customerMarker = L.marker([origin.latitude, origin.longitude], {
      draggable: true,
      icon: L.divIcon({ className: "consumer-map-icon", html: '<span class="consumer-map-pin" aria-hidden="true"></span>', iconSize: [30, 38], iconAnchor: [15, 35] }),
      title: "拖曳圖釘選擇你的所在位置",
    }).addTo(map);
    customerMarker.bindTooltip("你的所在位置 · 拖曳或點地圖調整", { direction: "top", offset: [0, -27] });
    const selectLocation = (point) => {
      ui.userLocation = { latitude: point.lat, longitude: point.lng };
      ui.locationPickerOpen = true;
      render();
    };
    map.on("click", (event) => selectLocation(event.latlng));
    customerMarker.on("dragend", (event) => selectLocation(event.target.getLatLng()));
    window.setTimeout(() => { if (element.isConnected) map.invalidateSize(); }, 80);
  }).catch(() => {
    if (!element.isConnected) return;
    const error = document.getElementById("location-map-error");
    if (error) error.hidden = false;
  });
}

function refreshCloudVerifications(user) {
  if (ui.studentVerificationsLoading || Date.now() - ui.studentVerificationsLoadedAt < 30000) return;
  ui.studentVerificationsLoading = true;
  ui.studentVerificationsError = "";
  listPendingStudentVerifications().then((items) => {
    ui.studentVerifications = items;
    ui.studentVerificationsLoadedAt = Date.now();
    ui.studentVerificationsLoading = false;
    if (currentUser()?.uid === user.uid && ui.page === "admin" && ui.adminTab === "verification") render();
  }).catch((error) => {
    ui.studentVerificationsError = friendlyVerificationError(error);
    ui.studentVerificationsLoading = false;
    ui.studentVerificationsLoadedAt = Date.now();
    if (currentUser()?.uid === user.uid && ui.page === "admin") render();
  });
}

function syncStudentVerification(googleUser) {
  if (!googleUser?.uid || isStudentVerificationAdmin(googleUser.email)) {
    ui.studentVerificationRecord = null;
    ui.studentVerificationError = "";
    return;
  }
  getStudentVerification(googleUser.uid).then((record) => {
    if (firebaseGoogleUser?.uid !== googleUser.uid) return;
    ui.studentVerificationRecord = record;
    ui.studentVerificationError = "";
    repo.setGoogleStudentVerification(googleUser.uid, record);
    render();
  }).catch((error) => {
    if (firebaseGoogleUser?.uid !== googleUser.uid) return;
    ui.studentVerificationError = friendlyVerificationError(error);
    render();
  });
}

function applyGoogleAuthUser(googleUser) {
  if (!googleUser?.email) {
    firebaseGoogleUser = null;
    if (currentUser()?.authProvider === "google") repo.signOut();
    ui.studentVerificationRecord = null;
    ui.studentVerificationError = "";
    return null;
  }
  const changedAccount = firebaseGoogleUser?.uid !== googleUser.uid;
  firebaseGoogleUser = googleUser;
  if (changedAccount) {
    ui.studentVerificationRecord = null;
    ui.studentVerificationError = "";
    ui.studentVerifications = null;
    ui.studentVerificationsLoadedAt = 0;
  }
  const appUser = repo.signInGoogle({ uid: googleUser.uid, email: googleUser.email, displayName: googleUser.displayName });
  if (appUser.isAdmin) {
    ui.page = "admin";
    ui.studentVerificationRecord = null;
  } else {
    syncStudentVerification(googleUser);
  }
  return appUser;
}

function toast(message, type = "success") {
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  const symbol = document.createElement("span"); symbol.textContent = type === "error" ? "!" : "✓";
  const copy = document.createElement("span"); copy.textContent = message;
  el.append(symbol, copy); toastRegion.append(el);
  window.setTimeout(() => { el.classList.add("toast-out"); window.setTimeout(() => el.remove(), 220); }, 3200);
}

function reportError(error) { toast(error?.message || "操作未完成，請稍後再試。", "error"); }
function navigate(page) {
  if (page === "admin" && !currentUser()?.isAdmin) { toast("只有管理者可以使用管理控制台。", "error"); return; }
  ui.page = page; render(); window.scrollTo({ top: 0, behavior: "smooth" });
}
function openStudentVerification() {
  ui.page = "profile";
  render();
  requestAnimationFrame(() => {
    const section = document.querySelector("#student-id-verification");
    section?.scrollIntoView({ behavior: "smooth", block: "center" });
    section?.focus({ preventScroll: true });
  });
}
function openModal({ title, message, confirmText = "確認", danger = false, action }) {
  ui.modal = { title, message, confirmText, danger }; ui.pendingAction = action; render();
}
function closeModal() { ui.modal = null; ui.pendingAction = null; render(); }

function clearCart() { ui.cart = []; }
function enterExperience(uid = "experience-buyer") {
  repo.ensureExperienceAccount(uid);
  repo.enableExperienceMode();
  repo.signIn(uid);
  ui.guest = false;
  ui.cart = [];
  ui.selectedStoreId = null;
  ui.selectedOrderId = null;
  ui.page = uid === "experience-runner" ? "runner" : "discover";
  ui.runnerFilter = "available";
  render();
  toast(uid === "experience-runner" ? "已進入跑腿接單體驗。" : "已進入下單體驗。", "info");
}
function addCart(storeId, itemId) {
  const itemStore = state().stores.find((store) => store.id === storeId);
  const item = itemStore?.items.find((entry) => entry.id === itemId);
  if (!itemStore?.active || !item || !item.available) { toast("這個品項目前無法加入選餐清單。", "error"); return; }
  const user = currentUser();
  const otherStoreInCart = ui.cart.find((row) => row.storeId !== storeId);
  if (otherStoreInCart) {
    openModal({ title: "選餐清單一次挑一家店", message: "目前的選餐清單屬於其他店家。清空清單並改選這間店嗎？", confirmText: "清空並切換", danger: false, action: { type: "switch-store", storeId, itemId } });
    return;
  }
  const price = priceForCustomer(item, user);
  const existing = ui.cart.find((row) => row.itemId === itemId);
  if (existing) existing.quantity = Math.min(20, existing.quantity + 1);
  else ui.cart.push({ storeId, itemId, name: item.name, priceNtd: price.unitPriceNtd, regularPriceNtd: price.regularPriceNtd, quantity: 1 });
  toast(price.studentDiscountNtd ? `${item.name} 已加入選餐清單，已套用學生價` : `${item.name} 已加入選餐清單`); render();
}

function updateCart(itemId, delta) {
  const item = ui.cart.find((row) => row.itemId === itemId);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) ui.cart = ui.cart.filter((row) => row.itemId !== itemId);
  else if (item.quantity > 20) item.quantity = 20;
  render();
}

function handleAction(target) {
  const action = target.dataset.action;
  const orderId = target.dataset.orderId;
  try {
    switch (action) {
      case "navigate": navigate(target.dataset.page); break;
      case "open-student-verification": openStudentVerification(); break;
      case "scroll-stores": document.querySelector("#store-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); break;
      case "toggle-location-map": ui.locationPickerOpen = !ui.locationPickerOpen; render(); break;
      case "reset-user-location": ui.userLocation = null; ui.locationPickerOpen = true; render(); toast("已改以中央大學為基準估算距離與跑腿費。", "info"); break;
      case "edit-user-location":
        ui.page = "discover"; ui.locationPickerOpen = true; render();
        requestAnimationFrame(() => document.querySelector(".location-picker")?.scrollIntoView({ behavior: "smooth", block: "center" }));
        break;
      case "locate-stores": {
        if (!navigator.geolocation) { toast("這個瀏覽器不支援位置定位。", "error"); break; }
        target.disabled = true;
        target.textContent = "正在取得位置…";
        navigator.geolocation.getCurrentPosition(({ coords }) => {
          ui.userLocation = { latitude: coords.latitude, longitude: coords.longitude };
          render();
          toast("已依目前位置更新距離與預估跑腿費；位置只暫存在此頁面。", "info");
        }, (error) => {
          render();
          const message = error.code === error.PERMISSION_DENIED
            ? "未取得位置授權；可在地圖上直接點選位置。"
            : "暫時無法取得位置；請稍後重試或檢查瀏覽器定位設定。";
          toast(message, "error");
        }, { enableHighAccuracy: false, maximumAge: 60000, timeout: 12000 });
        break;
      }
      case "login-google":
        signInWithGoogle().then((googleUser) => {
          const appUser = applyGoogleAuthUser(googleUser);
          ui.guest = false;
          toast(appUser?.isAdmin ? "管理者已登入；可審核學生證照片。" : "Google 帳號登入成功。請在個人資料提交學生證照片。");
          render();
        }).catch((error) => reportError(error));
        break;
      case "experience-start": enterExperience("experience-buyer"); break;
      case "experience-runner-start": enterExperience("experience-runner"); break;
      case "experience-switch-role": {
        const nextUid = currentUser()?.experienceRole === "runner" ? "experience-buyer" : "experience-runner";
        enterExperience(nextUid);
        break;
      }
      case "login-demo":
        if (currentUser()?.authProvider === "google") {
          signOutGoogle().then(() => { firebaseGoogleUser = null; repo.signIn(target.dataset.uid); ui.studentVerificationRecord = null; ui.guest = false; ui.page = "discover"; toast(`已切換為展示帳號：${currentUser().displayName}`); render(); })
            .catch((error) => reportError(error));
        } else { repo.signIn(target.dataset.uid); firebaseGoogleUser = null; ui.studentVerificationRecord = null; ui.guest = false; ui.page = "discover"; toast(`已切換為展示帳號：${currentUser().displayName}`); render(); }
        break;
      case "guest-browse": ui.guest = true; ui.page = "discover"; render(); break;
      case "logout":
        if (currentUser()?.authProvider === "google") {
          signOutGoogle().then(() => { firebaseGoogleUser = null; repo.signOut(); ui.studentVerificationRecord = null; clearCart(); ui.guest = false; ui.page = "discover"; render(); })
            .catch((error) => reportError(error));
        } else { repo.signOut(); firebaseGoogleUser = null; ui.studentVerificationRecord = null; clearCart(); ui.guest = false; ui.page = "discover"; render(); }
        break;
      case "reset-demo": openModal({ title: "重設體驗資料？", message: "訂單、評價、核驗和管理修改會還原為初始資料。", confirmText: "重設資料", danger: true, action: { type: "reset" } }); break;
      case "area-filter": ui.area = target.dataset.area; render(); break;
      case "open-store": {
        const storeId = target.dataset.storeId;
        if (ui.cart.length && ui.cart.some((row) => row.storeId !== storeId)) {
          openModal({ title: "選餐清單一次挑一家店", message: "先清空目前的選餐清單，再查看另一間店嗎？", confirmText: "清空並查看", action: { type: "switch-store", storeId } });
        } else { ui.selectedStoreId = storeId; ui.page = "store"; render(); window.scrollTo(0, 0); }
        break;
      }
      case "add-cart": addCart(target.dataset.storeId, target.dataset.itemId); break;
      case "cart-plus": updateCart(target.dataset.itemId, 1); break;
      case "cart-minus": updateCart(target.dataset.itemId, -1); break;
      case "clear-cart": clearCart(); render(); toast("已清空選餐清單"); break;
      case "go-checkout":
        if (!currentUser()) { toast("請先使用 Google 帳號登入。", "error"); break; }
        if (!state().config.serviceOpen || !repo.getStore(ui.selectedStoreId)?.active || !repo.getStore(ui.selectedStoreId)?.isOpen || repo.getStore(ui.selectedStoreId)?.acceptingOrders === false) { toast("此店目前沒有可體驗下單的餐點。", "error"); break; }
        {
          const store = repo.getStore(ui.selectedStoreId);
          const user = currentUser();
          const refreshedCart = ui.cart.map((row) => {
            const item = store.items.find((entry) => entry.id === row.itemId);
            if (!item?.available) return null;
            const price = priceForCustomer(item, user);
            return { ...row, name: item.name, priceNtd: price.unitPriceNtd, regularPriceNtd: price.regularPriceNtd };
          });
          if (refreshedCart.some((row) => !row)) { toast("部分餐點已售完或下架，請返回調整餐點。", "error"); break; }
          const priceChanged = refreshedCart.some((row, index) => row.priceNtd !== ui.cart[index].priceNtd || row.regularPriceNtd !== ui.cart[index].regularPriceNtd || row.name !== ui.cart[index].name);
          ui.cart = refreshedCart;
          if (priceChanged) toast("菜單已更新，請確認最新品項與金額。", "info");
        }
        ui.page = "checkout"; render(); window.scrollTo(0, 0); break;
      case "claim-order": {
        const order = repo.claimOrder(orderId);
        ui.selectedOrderId = order.id; ui.page = "order"; render(); toast("接單成功，現在只有你可以更新這筆訂單。");
        break;
      }
      case "view-order": ui.selectedOrderId = orderId; ui.page = "order"; render(); break;
      case "order-status": {
        repo.updateOrderStatus(orderId, target.dataset.status);
        render(); toast(target.dataset.status === "completed" ? "訂單已完成，可以留下雙向評價。" : "訂單狀態已更新。");
        break;
      }
      case "cancel-order": openModal({ title: "取消這筆訂單？", message: "這筆體驗訂單尚未被接取；取消後會保留處理紀錄，不會產生實際退款。", confirmText: "確認取消", danger: true, action: { type: "cancel-order", orderId } }); break;
      case "respond-change": {
        const accept = target.dataset.accept === "true";
        const result = repo.respondToChange(orderId, accept);
        render(); toast(accept ? `已接受變更，訂單總額更新為 ${formatNtd(result.totalNtd)}。` : "已拒絕變更，訂單進入管理者取消處理。", accept ? "success" : "info");
        break;
      }
      case "resolve-cancel": openModal({ title: target.dataset.decision === "approve" ? "核准取消訂單？" : "駁回取消申請？", message: "此筆體驗資料不會產生實際退款；系統會保留管理處理紀錄。", confirmText: target.dataset.decision === "approve" ? "核准取消" : "駁回申請", danger: target.dataset.decision === "approve", action: { type: "resolve-cancel", orderId, decision: target.dataset.decision } }); break;
      case "order-filter": ui.orderFilter = target.dataset.filter; render(); break;
      case "runner-filter": ui.runnerFilter = target.dataset.filter; render(); break;
      case "admin-tab": ui.adminTab = target.dataset.tab; render(); break;
      case "toggle-review": repo.hideReview(target.dataset.reviewId, target.dataset.hidden !== "true"); render(); toast(target.dataset.hidden === "true" ? "評價已重新顯示。" : "評價已隱藏。", "info"); break;
      case "close-modal": closeModal(); break;
      case "confirm-modal": {
        const pending = ui.pendingAction; ui.modal = null; ui.pendingAction = null;
        if (pending?.type === "reset") { repo.resetDemo(); ui.cart = []; ui.page = "discover"; ui.selectedOrderId = null; ui.selectedStoreId = null; ui.orderFilter = "active"; ui.runnerFilter = "available"; ui.adminTab = "verification"; render(); toast("展示資料已重設。", "info"); }
        else if (pending?.type === "cancel-order") { repo.cancelOrder(pending.orderId); render(); toast("訂單已取消，處理紀錄已保留。", "info"); }
        else if (pending?.type === "resolve-cancel") { repo.resolveCancellation(pending.orderId, pending.decision); render(); toast(pending.decision === "approve" ? "取消已核准。" : "取消申請已駁回，訂單恢復原狀態。", "info"); }
        else if (pending?.type === "switch-store") { clearCart(); ui.selectedStoreId = pending.storeId; if (pending.itemId) { ui.page = "store"; addCart(pending.storeId, pending.itemId); } else { ui.page = "store"; render(); } }
        break;
      }
      default: break;
    }
  } catch (error) { reportError(error); }
}

function parseFeeBands(value) {
  const bands = String(value).split(",").map((part) => {
    const [distance, fee] = part.trim().split(":").map(Number);
    if (!Number.isFinite(distance) || distance <= 0 || !Number.isFinite(fee) || fee < 0) throw new Error("格式錯誤，請使用距離:費用，例如 0.5:20, 1:30");
    return { maxKm: distance, feeNtd: Math.round(fee) };
  }).sort((a, b) => a.maxKm - b.maxKm);
  if (!bands.length || bands.at(-1).maxKm < 99) throw new Error("請為最遠距離提供級距，建議最後一級設為 99 km");
  if (bands.some((band, index) => index > 0 && band.maxKm === bands[index - 1].maxKm)) throw new Error("距離級距不可重複");
  return bands;
}

function formData(form) { return Object.fromEntries(new FormData(form).entries()); }
function handleSubmit(form, event) {
  event.preventDefault();
  const data = formData(form);
  try {
    switch (form.dataset.form) {
      case "store-search": ui.query = String(data.query || "").trim(); ui.allStores = true; render(); break;
      case "checkout": {
        const store = repo.getStore(ui.selectedStoreId);
        if (!store || !ui.cart.length || ui.cart.some((row) => row.storeId !== store.id)) throw new Error("請先選擇同一家店的餐點。");
        const origin = ui.userLocation || CAMPUS_ORIGIN;
        const distanceKm = mapDistanceKm(origin, store);
        const runnerFeeNtd = feeForDistance(store.feeBands, distanceKm);
        const order = repo.createOrder({
          storeId: store.id,
          items: ui.cart.map(({ itemId, quantity }) => ({ itemId, quantity })),
          tipNtd: data.tipNtd || 0,
          note: data.note || "",
          paymentMethod: data.paymentMethod || "cash",
          distanceKm,
          runnerFeeNtd,
        });
        ui.cart = [];
        ui.selectedOrderId = order.id;
        ui.page = "order";
        render();
        toast("體驗訂單已建立；本流程不會扣款。", "info");
        break;
      }
      case "cancel-request": repo.requestCancellation(form.dataset.orderId, currentUser().uid, data.reason || ""); render(); toast("取消申請已送交管理者。", "info"); break;
      case "change-request": {
        const order = state().orders.find((item) => item.id === form.dataset.orderId);
        if (!order) throw new Error("找不到訂單");
        const replacementName = String(data.replacementName || "").trim();
        const price = Number(data.newPrice);
        const items = order.items.map((item) => item.itemId === data.itemId ? { ...item, name: replacementName || item.name, unitPriceNtd: price } : item);
        if (!items.some((item) => item.itemId === data.itemId)) throw new Error("請選擇要變更的品項");
        repo.requestChange(order.id, { reason: data.reason, items }); render(); toast("變更請求已送出，等待消費者確認。", "info"); break;
      }
      case "review": repo.addReview(form.dataset.orderId, { rating: data.rating, comment: data.comment }); render(); toast("謝謝你留下評價！"); break;
      case "report": repo.addReport(form.dataset.orderId, { category: data.category, description: data.description, reviewId: form.dataset.reviewId || null }); render(); toast("檢舉已送交管理者。", "info"); break;
      case "verify-user": {
        const status = event.submitter?.dataset.status;
        if (!status) throw new Error("請選擇核驗結果");
        if (form.dataset.cloud === "true") {
          if (!firebaseGoogleUser || !isStudentVerificationAdmin(firebaseGoogleUser.email)) throw new Error("請以指定的 Google 管理者帳號登入。");
          const uid = form.dataset.uid;
          event.submitter.disabled = true;
          reviewStudentVerification(uid, status, data.note || "", firebaseGoogleUser.email).then(() => {
            ui.studentVerificationsLoadedAt = 0;
            ui.studentVerifications = null;
            render();
            toast(status === "approved" ? "學生證核驗通過，照片已刪除。" : "已退回重拍，舊照片已刪除。", "info");
          }).catch((error) => { event.submitter.disabled = false; reportError(friendlyVerificationError(error)); });
          break;
        }
        repo.setStudentStatus(form.dataset.uid, status, data.note || ""); render(); toast(status === "approved" ? "學生身分已核驗。" : "已記錄核驗結果。", "info"); break;
      }
      case "student-id": {
        if (!firebaseGoogleUser || currentUser()?.authProvider !== "google" || currentUser()?.isAdmin) throw new Error("請先使用自己的 Google 學生帳號登入。");
        if (!form.elements.privacyConsent.checked) throw new Error("請先同意學生證照片的使用方式。");
        const file = form.elements.studentIdPhoto.files?.[0];
        if (!file) throw new Error("請先拍攝或選擇學生證照片。");
        const submitButton = event.submitter;
        if (submitButton) { submitButton.disabled = true; submitButton.textContent = "照片縮小與安全傳送中…"; }
        submitStudentId(firebaseGoogleUser, file).then((record) => {
          ui.studentVerificationRecord = record;
          ui.studentVerificationError = "";
          ui.studentVerificationsLoadedAt = 0;
          repo.setGoogleStudentVerification(firebaseGoogleUser.uid, record);
          render();
          toast("學生證照片已送出，等待管理者核驗。", "info");
        }).catch((error) => {
          ui.studentVerificationError = friendlyVerificationError(error);
          render();
          reportError(friendlyVerificationError(error));
        });
        break;
      }
      case "fee-bands": repo.updateStore(form.dataset.storeId, { feeBands: parseFeeBands(data.bands) }); render(); toast("店家距離費率已更新，套用於新訂單。"); break;
      case "add-menu": repo.addMenuItem(form.dataset.storeId, { name: data.name, description: data.description, priceNtd: data.priceNtd, studentPriceNtd: data.studentPriceNtd }); render(); toast("菜單的一般價與學生價已儲存。"); break;
      case "edit-menu-item": repo.updateMenuItem(form.dataset.storeId, form.dataset.itemId, { name: data.name, description: data.description, priceNtd: data.priceNtd, studentPriceNtd: data.studentPriceNtd }); render(); toast("菜單價格已更新；既有訂單保留原快照。"); break;
      case "edit-store": repo.updateStore(form.dataset.storeId, data); render(); toast("店家資料已更新；既有訂單保留原快照。"); break;
      case "add-store": repo.addStore(data); render(); toast("指定店家已新增，預設為休息狀態。"); break;
      case "admin-order-search": ui.adminOrderFilter = { id: String(data.id || "").trim(), status: data.status || "all", date: data.date || "" }; render(); break;
      case "admin-order-decision": {
        const nextStatus = event.submitter?.value;
        if (!nextStatus) throw new Error("請選擇管理處理結果");
        repo.updateOrderStatus(form.dataset.orderId, nextStatus, currentUser().uid, data.reason);
        render(); toast("訂單處理結果與理由已記錄。", "info"); break;
      }
      case "admin-config": repo.updateConfig({ pickupPointName: data.pickupPointName, pickupPointDescription: data.pickupPointDescription, serviceHours: data.serviceHours, serviceOpen: form.elements.serviceOpen.checked }); render(); toast("校園服務設定已儲存。"); break;
      case "resolve-report": repo.resolveReport(form.dataset.reportId, { status: "resolved", resolutionNote: data.resolutionNote }); render(); toast("檢舉處理結果已記錄。"); break;
      default: break;
    }
  } catch (error) { reportError(error); }
}

root.addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");
  if (!target) return;
  if (target.matches("[data-action='open-store']") && event.target.closest("button")) return;
  event.preventDefault(); handleAction(target);
});
root.addEventListener("keydown", (event) => {
  const target = event.target.closest("[data-action='open-store'][role='button']");
  if (!target || event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault(); handleAction(target);
});
root.addEventListener("submit", (event) => {
  const form = event.target.closest("form[data-form]");
  if (form) handleSubmit(form, event);
});
root.addEventListener("change", (event) => {
  const target = event.target;
  try {
    if (target.dataset.control === "store-open") { repo.updateStore(target.dataset.storeId, { isOpen: target.checked }); render(); toast(target.checked ? "店家已設為營業中。" : "店家已設為休息中。", "info"); }
    else if (target.dataset.control === "store-active") { repo.updateStore(target.dataset.storeId, { active: target.checked }); render(); toast(target.checked ? "店家已上架。" : "店家已停用。", "info"); }
    else if (target.dataset.control === "item-available") { repo.updateMenuItem(target.dataset.storeId, target.dataset.itemId, { available: target.checked }); render(); toast(target.checked ? "品項已設為供應中。" : "品項已標記售完。", "info"); }
    else if (target.dataset.control === "change-item") { const priceInput = target.closest("form")?.elements.newPrice; if (priceInput) priceInput.value = target.selectedOptions[0]?.dataset.price || "0"; }
  } catch (error) { reportError(error); render(); }
});
root.addEventListener("input", (event) => {
  if (event.target.id !== "tip-amount") return;
  const store = repo.getStore(ui.selectedStoreId);
  const subtotal = ui.cart.filter((item) => item.storeId === ui.selectedStoreId).reduce((sum, item) => sum + item.priceNtd * item.quantity, 0);
  const fee = store?.feeBands?.slice().sort((a, b) => a.maxKm - b.maxKm).find((band) => store.distanceKm <= band.maxKm)?.feeNtd || 0;
  const tip = Math.max(0, Math.round(Number(event.target.value || 0)));
  const tipPreview = document.querySelector("#tip-preview"); const totalPreview = document.querySelector("#total-preview");
  if (tipPreview) tipPreview.textContent = formatNtd(tip);
  if (totalPreview) totalPreview.textContent = formatNtd(subtotal + fee + tip);
});
window.addEventListener("keydown", (event) => { if (event.key === "Escape" && ui.modal) closeModal(); });

render();

if (isGoogleAuthConfigured()) {
  watchGoogleAuth((googleUser) => {
    applyGoogleAuthUser(googleUser);
    render();
  }, reportError).catch(reportError);
}
