import { formatNtd, statusLabel, storeAreaLabel } from "./mock-data.js?v=student-verification-polish-20261216";
import { feeForDistance, isApprovedStudent, priceForCustomer } from "./domain.js?v=student-verification-polish-20261216";
import { isGoogleAuthConfigured, studentVerificationAdminEmail } from "./firebase-config.js?v=student-verification-polish-20261216";

const esc = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const initials = (name = "同學") => [...name].slice(0, 2).join("");
const time = (value) => new Intl.DateTimeFormat("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value));
const dateKey = (value) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
const icon = (name, size = 19) => {
  const paths = {
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/><path d="M9 21v-6h6v6"/>',
    bag: '<path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 8a3 3 0 0 1 6 0"/><path d="M9 12v1m6-1v1"/>',
    run: '<circle cx="14" cy="5" r="2"/><path d="m12 22 2-7-4-3-2 4-4 2m9-5 4 2 2 4m-9-8 2-4 4 1 2 3"/>',
    store: '<path d="M3 10h18l-2-7H5l-2 7Z"/><path d="M5 10v11h14V10M9 21v-6h6v6"/><path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    star: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    alert: '<path d="M10.3 3.8 2.5 17.3A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.7L13.7 3.8a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.home}</svg>`;
};

const button = (label, action, klass = "btn btn-secondary", attrs = "") => `<button class="${klass}" data-action="${action}" ${attrs}>${label}</button>`;
const pill = (text, klass = "") => `<span class="pill ${klass}">${text}</span>`;
const storeEmoji = (store) => ({ "手工水餃／麵食": "🥟", "炸蛋蔥油餅": "🥚", "飯麵食堂": "🍜", "餐酒館／輕食": "🍕" }[store.category]
  || (/咖啡/.test(store.category) ? "☕" : /飲|茶/.test(store.category) ? "🧋" : /鬆餅/.test(store.category) ? "🥞" : /水餃|湯包/.test(store.category) ? "🥟" : /咖哩|丼飯|飯麵|簡餐|便當/.test(store.category) ? "🍱" : /麵|腸粉/.test(store.category) ? "🍜" : /鍋/.test(store.category) ? "🍲" : /三明治/.test(store.category) ? "🥪" : /豆花/.test(store.category) ? "🍮" : /滷味|蔬果/.test(store.category) ? "🥬" : "🍴"));
const getStore = (state, id) => state.stores.find((store) => store.id === id);
const getUser = (state, id) => state.users.find((user) => user.uid === id);
const CAMPUS_ORIGIN = { latitude: 24.9684403, longitude: 121.1915503 };
const areaFilters = [["all", "全部店家"], ["night_market", "宵夜街"], ["back_gate", "後門商圈"], ["campus", "校園內"], ["drinks", "飲料咖啡"]];

export function distanceTo(origin, store) {
  if (!Number.isFinite(Number(store.latitude)) || !Number.isFinite(Number(store.longitude))) return null;
  const rad = (value) => value * Math.PI / 180;
  const lat1 = rad(origin.latitude); const lat2 = rad(Number(store.latitude));
  const dLat = lat2 - lat1; const dLon = rad(Number(store.longitude) - origin.longitude);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const customerOrigin = (ui) => ui.userLocation || CAMPUS_ORIGIN;

function storeFee(store, ui) {
  const distance = distanceTo(customerOrigin(ui), store);
  if (distance === null) return null;
  try { return feeForDistance(store.feeBands, distance); } catch { return null; }
}

function storeDistanceLabel(store, ui) {
  const distance = distanceTo(customerOrigin(ui), store);
  if (distance === null) return "距離待補";
  return `${ui.userLocation ? "離你" : "距中央大學"}約 ${distance.toFixed(1)} km · 直線距離`;
}

function sortByDistance(stores, ui) {
  const origin = customerOrigin(ui);
  return [...stores].sort((a, b) => (distanceTo(origin, a) ?? Infinity) - (distanceTo(origin, b) ?? Infinity));
}

function matchesArea(store, area) {
  if (area === "all") return true;
  if (area === "drinks") return store.categoryGroup === "drink";
  return store.area === area;
}

function visibleStores(stores, ui) {
  const query = (ui.query || "").trim().toLowerCase();
  return sortByDistance(stores.filter((store) => store.active && matchesArea(store, ui.area) && (!query || `${store.name} ${store.category} ${store.address} ${store.hours} ${store.items.map((item) => item.name).join(" ")}`.toLowerCase().includes(query))), ui);
}

function locationEstimate(stores, ui) {
  const nearest = sortByDistance(stores.filter((store) => store.active), ui).slice(0, 3);
  if (!nearest.length) return "選擇位置後，這裡會列出最近店家與預估跑腿費。";
  return nearest.map((store) => {
    const distance = distanceTo(customerOrigin(ui), store);
    const fee = storeFee(store, ui);
    return `<span><strong>${esc(store.name)}</strong> · ${distance === null ? "距離待補" : `${distance.toFixed(2)} km`} · ${fee === null ? "費率未設定" : `預估跑腿費 ${formatNtd(fee)}`}</span>`;
  }).join("");
}

function storeToolbar(ui, stores = []) {
  const mapPanel = ui.locationPickerOpen ? `<section class="location-picker card-panel" aria-labelledby="location-picker-title"><div class="location-picker-heading"><div><p class="eyebrow">DELIVERY LOCATION</p><h2 id="location-picker-title">選擇你的所在位置</h2><p>在地圖點一下放置圖釘，也可以拖曳圖釘微調；距離和預估跑腿費會立即更新。</p></div><div class="location-picker-actions"><button class="btn btn-secondary btn-small" data-action="locate-stores">${icon("pin", 14)} 使用目前定位</button><button class="btn btn-secondary btn-small" data-action="reset-user-location">以中央大學為基準</button></div></div><div id="consumer-location-map" class="consumer-location-map" role="application" aria-label="中央大學附近地圖，點擊設定消費者位置"></div><div class="location-map-legend"><span><i class="legend-customer"></i>你的取餐位置</span><span><i class="legend-store"></i>店家</span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap 貢獻者</a></div><div class="location-estimate" role="status">${locationEstimate(stores, ui)}</div><p class="location-privacy-note">位置只暫存在目前頁面，不會儲存或傳送。距離為直線估算，實際路程與費用以店家費率設定為準。</p><div class="location-map-error" id="location-map-error" role="status" hidden>地圖暫時載入失敗；請稍後再試，或使用瀏覽器定位。</div></section>` : "";
  const locationLabel = ui.userLocation ? `目前選定：${Number(ui.userLocation.latitude).toFixed(5)}, ${Number(ui.userLocation.longitude).toFixed(5)} · 僅暫存在此頁面` : "尚未選擇位置，以中央大學為基準估算";
  return `<div class="store-toolbar"><div class="filter-pills">${areaFilters.map(([key, label]) => `<button class="filter-pill ${ui.area === key ? "selected" : ""}" data-action="area-filter" data-area="${key}" aria-pressed="${ui.area === key}">${label}</button>`).join("")}</div><form class="search-box" data-form="store-search">${icon("search", 17)}<input name="query" value="${esc(ui.query || "")}" placeholder="搜尋店名、地址或餐點" aria-label="搜尋店名、地址或餐點" /><button aria-label="搜尋">${icon("arrow", 16)}</button></form><button class="btn btn-secondary btn-small location-button" data-action="toggle-location-map" aria-expanded="${Boolean(ui.locationPickerOpen)}">${icon("pin", 15)} ${ui.locationPickerOpen ? "收合位置地圖" : "在地圖選擇位置"}</button><button class="btn btn-secondary btn-small location-button" data-action="locate-stores">${icon("pin", 15)} 使用目前定位</button><span class="location-help" role="status">${esc(locationLabel)}</span></div>${mapPanel}`;
}

function pageHeading(eyebrow, title, text, trailing = "") {
  return `<div class="page-heading"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="page-lead">${text}</p></div>${trailing ? `<div class="heading-trailing">${trailing}</div>` : ""}</div>`;
}

function loginView() {
  return `<main class="login-screen">
    <section class="login-story">
      <div class="login-brand"><span class="brand-mark">${icon("bag", 21)}</span><span>巷口代買</span></div>
      <div class="login-story-copy"><span class="story-kicker">CAMPUS PICKUP · NCU</span><h1>晚一點也沒關係，<br />想吃的我們幫你帶。</h1><p>校園生活補給站，連結想好好吃一餐的你，和剛好有空的同學。</p><div class="login-stats"><div><strong>3</strong><span>店家區域</span></div><div><strong>1</strong><span>固定取餐點</span></div><div><strong>100%</strong><span>校園同學</span></div></div></div>
      <div class="campus-art" aria-hidden="true"><div class="art-moon"></div><div class="art-building building-one"></div><div class="art-building building-two"></div><div class="art-building building-three"></div><div class="art-path"></div><div class="art-plant plant-one">✳</div><div class="art-plant plant-two">✳</div></div>
      <div class="login-footnote">宵夜街 × 後門商圈　·　校內固定取餐</div>
    </section>
    <section class="login-side"><div class="login-card"><div class="login-card-icon">${icon("shield", 23)}</div><p class="eyebrow">開始使用</p><h2>歡迎回到校園</h2><p class="muted">使用 Google 帳號登入。一般價格不需學生核驗；通過學生證核驗可使用有提供優惠的店家學生價。</p><button class="btn btn-google" data-action="login-google"><span class="google-g">G</span>使用 Google 帳號登入${icon("arrow", 18)}</button>${isGoogleAuthConfigured() ? "" : `<p class="auth-setup-note" role="status">真實登入尚未啟用：管理者需完成 Firebase 設定。操作方式見 README。</p>`}<div class="experience-entry"><span class="experience-entry-label">快速體驗</span><p>可下單、接單及查看進度；不會付款，資料只存於目前瀏覽器。</p><button class="btn btn-secondary btn-block" data-action="experience-start">開始體驗下單與接單 ${icon("arrow", 16)}</button></div></div><p class="login-side-footer">登入後可在個人資料查看學生身分核驗狀態。</p></section>
  </main>`;
}

function shell(state, user, page, content, ui) {
  const nav = [
    ["discover", "周邊店家", "home"], ["orders", "我的訂單", "bag"], ["runner", "跑腿接單", "run"],
    ...(user.isAdmin ? [["admin", "管理控制台", "shield"]] : []), ["profile", "個人資料", "user"],
  ];
  const openCount = state.orders.filter((order) => order.status === "open" && order.customerUid !== user.uid).length;
  return `<div class="app-shell">
    <aside class="sidebar"><a class="brand" href="#" data-action="navigate" data-page="discover"><span class="brand-mark">${icon("bag", 21)}</span><span class="brand-text">巷口代買<small>校園生活補給站</small></span></a>
      <div class="sidebar-label">MENU</div><nav class="sidebar-nav">${nav.map(([key, label, glyph]) => `<button class="nav-link ${page === key ? "active" : ""}" data-action="navigate" data-page="${key}" aria-label="${label}" title="${label}">${icon(glyph)}<span>${label}</span>${key === "runner" && openCount ? `<i class="nav-count">${openCount}</i>` : ""}</button>`).join("")}</nav>
      <div class="sidebar-spacer"></div><div class="service-card"><span class="service-dot"></span><div><strong>下單與接單體驗</strong><small>不收款・本機資料</small></div></div><div class="sidebar-bottom"><p>體驗訂單不會送至店家<br />付款功能已停用</p></div>
    </aside>
    <main class="main-panel"><header class="topbar"><div class="mobile-brand"><span class="brand-mark">${icon("bag", 18)}</span><strong>巷口代買</strong></div><div class="topbar-context"><span class="context-dot"></span> 校園生活補給站 <span class="context-sep">/</span> ${page === "discover" || page === "store" || page === "checkout" ? "周邊店家資訊" : page === "orders" || page === "order" ? "展示訂單" : page === "runner" ? "展示跑腿流程" : page === "admin" ? "管理控制台" : "個人資料"}</div>
      <div class="topbar-actions">${user.isExperience ? `<button class="btn btn-secondary btn-small experience-switch" data-action="experience-switch-role">切換${user.experienceRole === "runner" ? "消費者" : "跑腿者"}體驗</button>` : `<span class="demo-mode">${icon("shield", 15)} Google 帳號</span>`}<div class="account-indicator"><span class="avatar avatar-small ${user.isAdmin ? "avatar-admin" : ""}">${user.isAdmin ? icon("shield", 15) : esc(initials(user.displayName))}</span><span>${esc(user.displayName)}${user.isAdmin ? " · 管理者" : ""}</span></div><button class="icon-button logout-button" aria-label="登出" title="登出" data-action="logout">↗</button></div>
    </header><div class="content-area">${content}</div></main>
  </div>${mobileNav(page, user)}${ui.modal ? modalView(ui.modal) : ""}`;
}

function mobileNav(page, user) {
  return `<nav class="mobile-nav">${[["discover", "找店", "home"], ["orders", "訂單", "bag"], ["runner", "跑腿", "run"], ...(user.isAdmin ? [["admin", "管理", "shield"]] : []), ["profile", "我的", "user"]].map(([key, label, glyph]) => `<button class="mobile-nav-link ${page === key ? "active" : ""}" data-action="navigate" data-page="${key}">${icon(glyph, 18)}<span>${label}</span></button>`).join("")}</nav>`;
}

function dashboardView(state, user, ui) {
  const activeStores = state.stores.filter((store) => store.active);
  const available = activeStores.filter((store) => store.acceptingOrders && store.isOpen).length;
  const myOrders = state.orders.filter((order) => order.customerUid === user.uid).length;
  return `${pageHeading("中央大學周邊店家", `晚上好，${esc(user.displayName)}`, "查找周邊餐飲、挑選菜單，並體驗下單與跑腿接單流程；不會付款。", `<span class="hours-chip">${icon("clock", 16)} 資訊更新：2026/12/16</span>`)}
    ${user.studentStatus !== "approved" ? verificationNotice(user) : ""}
    <section class="hero-card"><div class="hero-copy"><span class="hero-tag">中央大學 · 校園與周邊店家指南</span><h2>附近有什麼好吃？</h2><p>餐飲、咖啡與飲料店一次找，公開菜單、店址與距離都整理在這裡。</p><button class="btn btn-light" data-action="scroll-stores">瀏覽店家 ${icon("arrow", 17)}</button></div><div class="hero-visual" aria-hidden="true"><div class="hero-sun"></div><div class="hero-plate"><span></span><i></i><b></b></div><div class="hero-spark spark-one">✦</div><div class="hero-spark spark-two">✦</div><div class="hero-leaf">✽</div></div><div class="hero-bottom-note">地址與菜單資料附公開來源　·　品項及營業時間以店家公告為準</div></section>
    <div class="stat-grid"><div class="stat-card"><span class="stat-icon peach">${icon("store", 18)}</span><div><small>已整理店家</small><strong>${activeStores.length}<em> 間</em></strong></div></div><div class="stat-card"><span class="stat-icon mint">${icon("pin", 18)}</span><div><small>整理範圍</small><strong class="stat-text">宵夜街・後門・校園內</strong></div></div><div class="stat-card"><span class="stat-icon lavender">${icon("bag", 18)}</span><div><small>本機體驗下單</small><strong>${available ? "可體驗" : "暫不可體驗"}</strong></div></div></div>
    <section class="section-block" id="store-section"><div class="section-heading"><div><p class="eyebrow">NEAR CAMPUS</p><h2>附近店家・共 ${activeStores.length} 間</h2><p>可直接看已公開菜單；其他店提供菜單搜尋入口。距離為直線估算，路線請開地圖查看。</p></div><button class="text-button" data-action="navigate" data-page="stores">完整名錄 ${icon("arrow", 16)}</button></div>
      ${storeToolbar(ui, activeStores)}
      <div class="store-grid">${storeCards(visibleStores(activeStores, ui), ui)}</div>
    </section>
    <section class="pickup-strip"><span class="pickup-icon">${icon("alert", 18)}</span><div><strong>店家資訊與菜單可能變動</strong><p>網站列出的公開資料僅供參考，請以店家當日公告為準。</p></div></section>`;
}

function storeCards(stores, ui) {
  if (!stores.length) return `<div class="empty-state compact-empty"><span>⌕</span><strong>找不到符合條件的店家</strong><p>試試其他關鍵字或商圈。</p></div>`;
  return stores.map((store, index) => {
    const fee = storeFee(store, ui);
    const feeLabel = fee === null ? "跑腿費待確認" : `預估跑腿費 ${formatNtd(fee)}`;
    const photo = store.photoUrl ? `<img class="store-cover-photo" src="${esc(store.photoUrl)}" alt="${esc(store.name)} 店家照片" loading="lazy" />` : `<span class="store-emoji">${storeEmoji(store)}</span>`;
    return `<article class="store-card" data-action="open-store" data-store-id="${esc(store.id)}" role="button" tabindex="0" aria-label="查看${esc(store.name)}，${esc(storeAreaLabel(store.area))}，${storeDistanceLabel(store, ui)}，${feeLabel}"><div class="store-cover cover-${index % 4}">${photo}<span class="cover-label">${esc(store.category)}</span><span class="cover-orbit orbit-a"></span><span class="cover-orbit orbit-b"></span><span class="reference-overlay">店家照片</span></div><div class="store-card-body"><div class="store-card-meta"><span>${esc(storeAreaLabel(store.area))}</span><span class="meta-dot"></span><span>${store.categoryGroup === "drink" ? "飲料咖啡" : "餐飲"}</span></div><div class="store-title-line"><h3>${esc(store.name)}</h3><span class="closed-label">${store.items?.length ? `${store.items.length} 項可選` : "菜單待補"}</span></div><p class="store-description">${esc(store.description)}</p><div class="store-card-business"><span>${icon("pin", 13)} ${esc(store.address || "地址待補")}</span><span class="store-distance">${icon("pin", 13)} ${esc(storeDistanceLabel(store, ui))}</span><span class="store-fee">${icon("bag", 13)} ${esc(feeLabel)}</span><span>${icon("clock", 13)} ${esc(store.hours || "營業時間請洽店家")}</span></div><div class="store-card-bottom"><span>${esc(store.category)}</span><span>${store.items?.length ? "進店挑選餐點 →" : "查看店家資訊 →"}</span></div></div></article>`;
  }).join("");
}

function storeHeroPhoto(store) {
  return store.photoUrl
    ? `<img class="store-detail-photo" src="${esc(store.photoUrl)}" alt="${esc(store.name)} 店家照片" loading="lazy" />`
    : `<span class="store-detail-emoji">${storeEmoji(store)}</span>`;
}

function storeLinks(store) {
  return store.mapUrl ? `<div class="store-source-links"><a href="${esc(store.mapUrl)}" target="_blank" rel="noopener noreferrer">在 Google Maps 查看地址／路線 →</a></div>` : "";
}

function storeInfoPanel(store, ui) {
  const fee = storeFee(store, ui);
  return `<div class="store-info-panel"><div><strong>${icon("pin", 16)} 地址</strong><span>${esc(store.address || "請洽店家")}</span></div><div><strong>${icon("pin", 16)} 距離</strong><span>${esc(storeDistanceLabel(store, ui))}</span></div><div><strong>${icon("bag", 16)} 跑腿費估算</strong><span>${fee === null ? "目前無法估算，請洽服務人員" : `依此位置估算 ${formatNtd(fee)}；選擇地圖位置後會同步更新`}</span></div><button class="text-button location-edit-link" data-action="edit-user-location">在地圖修改我的位置 ${icon("arrow", 15)}</button><div><strong>${icon("clock", 16)} 公開營業時間</strong><span>${esc(store.hours || "請洽店家")}</span></div><p>${esc(store.priceNote || "店家資訊可能變動，請以店家公告為準。")}</p>${storeLinks(store)}</div>`;
}

function pricingPolicyNote() {
  return `<aside class="pricing-policy-note"><strong>一般消費者可依一般價消費，不需要學生證。</strong><span>學生證核驗只用來享有參與店家自行設定的學生價；優惠品項與價格會直接標示在菜單，未標示學生價時以一般價為準。下單與接單可用體驗流程；不會扣款，體驗訂單只保存在目前瀏覽器。</span></aside>`;
}

function menuItemPrice(item, user) {
  if (item.priceNtd == null) return `<strong>價格請洽店家</strong>`;
  const price = priceForCustomer(item, user);
  const hasStudentPrice = item.studentPriceNtd !== undefined && item.studentPriceNtd !== null && item.studentPriceNtd !== "" && Number(item.studentPriceNtd) < Number(item.priceNtd);
  if (hasStudentPrice) {
    return `<div class="menu-price-pair"><span class="regular-menu-price">一般價 ${formatNtd(item.priceNtd)}</span><strong>${isApprovedStudent(user) ? "學生價" : "學生優惠價"} ${formatNtd(item.studentPriceNtd)}</strong></div>`;
  }
  return `<div class="menu-price-pair"><strong>一般價 ${formatNtd(price.unitPriceNtd)}</strong><small>如有學生優惠，依店家公布價目為準</small></div>`;
}

function menuItemCard(store, item, ui, user) {
  const count = (ui.cart || []).find((row) => row.storeId === store.id && row.itemId === item.id)?.quantity || 0;
  const artIndex = Math.abs(item.id.split("").reduce((sum, character) => sum + character.charCodeAt(0), 0)) % 4;
  const action = !item.available
    ? `<span class="sold-out">暫停供應</span>`
    : count
      ? `<div class="quantity-control"><button type="button" data-action="cart-minus" data-item-id="${esc(item.id)}" aria-label="減少${esc(item.name)}">−</button><span>${count}</span><button type="button" data-action="cart-plus" data-item-id="${esc(item.id)}" aria-label="增加${esc(item.name)}">＋</button></div>`
      : `<button class="add-button menu-add-button" type="button" data-action="add-cart" data-store-id="${esc(store.id)}" data-item-id="${esc(item.id)}">＋<span>加入</span></button>`;
  const image = item.imageUrl ? `<img class="menu-item-photo" src="${esc(item.imageUrl)}" alt="${esc(item.name)} 餐點照片" loading="lazy" />` : storeEmoji(store);
  return `<article class="menu-item${item.available ? "" : " unavailable"}"><div class="menu-item-art art-${artIndex}">${image}<span>${item.tag ? esc(item.tag) : "菜單"}</span></div><div class="menu-item-copy"><div class="menu-item-title"><h3>${esc(item.name)}</h3></div>${item.description ? `<p>${esc(item.description)}</p>` : ""}${menuItemPrice(item, user)}</div><div class="menu-item-action">${action}</div></article>`;
}

function menuSection(store, ui, user) {
  const cartItems = (ui.cart || []).filter((item) => item.storeId === store.id);
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.priceNtd * item.quantity, 0);
  const categories = new Map();
  for (const item of store.items) {
    const category = item.category || "店內人氣品項";
    if (!categories.has(category)) categories.set(category, []);
    categories.get(category).push(item);
  }
  const menuSourceNote = "照片協助辨識餐點；品項、價格與當日供應請以店家公告為準。";
  const menuContents = store.items.length
    ? `<div class="menu-categories">${[...categories.entries()].map(([category, items], index) => `<details class="menu-category" ${index === 0 ? "open" : ""}><summary><strong>${esc(category)}</strong><span>${items.length} 項</span></summary><div class="menu-list">${items.map((item) => menuItemCard(store, item, ui, user)).join("")}</div></details>`).join("")}</div><p class="menu-source-note">${menuSourceNote}</p>`
    : `<div class="empty-state compact-empty menu-pending"><span>☷</span><strong>這家店的菜單正在整理中</strong><p>目前尚未整理好可確認的餐點與價格。</p></div>`;
  const cartContents = cartItems.length
    ? `<div class="cart-lines">${cartItems.map((item) => `<div class="cart-line"><div><strong>${esc(item.name)}</strong><small>${formatNtd(item.priceNtd)} × ${item.quantity}</small></div><div class="quantity-control"><button type="button" data-action="cart-minus" data-item-id="${esc(item.itemId)}" aria-label="減少${esc(item.name)}">−</button><span>${item.quantity}</span><button type="button" data-action="cart-plus" data-item-id="${esc(item.itemId)}" aria-label="增加${esc(item.name)}">＋</button></div></div>`).join("")}</div><div class="cart-subtotal"><span>選餐小計</span><strong>${formatNtd(subtotal)}</strong></div><button type="button" class="btn btn-primary btn-block" data-action="go-checkout">確認餐點與跑腿費</button><button type="button" class="text-button clear-selection" data-action="clear-cart">清空選餐</button>`
    : `<div class="cart-empty"><span class="empty-bowl">🥢</span><strong>還沒有選擇餐點</strong><p>點菜單品項旁的「加入」，挑好後會列在這裡。</p></div>`;
  return `<div class="menu-layout"><section><div class="section-heading menu-heading"><div><p class="eyebrow">選擇你想吃的</p><h2>店內菜單</h2><p>${store.items.length ? "點選品項旁的加入按鈕，再用 ＋／− 調整數量。" : "先在站內查看可核對的餐點；尚未取得可靠資料的品項會標示待補。"} 價格及供應請以店家公告為準。</p></div><span class="menu-count">${store.items.length ? `${store.items.length} 項可選` : "菜單待補"}</span></div>${menuContents}</section><aside class="cart-card"><div class="cart-card-heading"><div><p class="eyebrow">你的餐點</p><h2>選餐清單</h2></div><span class="cart-count">${itemCount}</span></div>${cartContents}<div class="selection-status"><strong>體驗下單不會付款</strong><p>完成後可在「我的訂單」追蹤，也可切換至體驗跑腿者測試接單。本機體驗資料不會通知店家。</p></div></aside></div>`;
}

function storeView(state, ui, user) {
  const store = getStore(state, ui.selectedStoreId);
  if (!store || !store.active) return `<div class="empty-state"><span>🍽</span><h2>找不到這間店</h2><button class="btn btn-primary" data-action="navigate" data-page="discover">回到店家列表</button></div>`;
  return `<div class="back-row"><button class="text-button" data-action="navigate" data-page="discover">← 返回店家</button><span class="breadcrumb-small">${esc(storeAreaLabel(store.area))}　/　${esc(store.category)}</span></div>
    <div class="store-detail-hero cover-${state.stores.indexOf(store) % 4}">${storeHeroPhoto(store)}<div><span class="hero-tag">${esc(storeAreaLabel(store.area))} · ${esc(store.category)}</span><h1>${esc(store.name)}</h1><p>${esc(store.description)}</p></div><div class="detail-state"><span class="reference-status">${store.items.length ? "可挑選餐點" : "菜單待補"}</span><small>${store.items.length ? "選好餐點後可以建立體驗訂單" : "目前無可選餐點"}</small></div></div>
    ${storeInfoPanel(store, ui)}
    ${pricingPolicyNote()}
    ${menuSection(store, ui, user)}`;
}

function checkoutView(state, ui, user) {
  const store = getStore(state, ui.selectedStoreId);
  const cartItems = (ui.cart || []).filter((item) => item.storeId === ui.selectedStoreId);
  if (!store || !cartItems.length) return `<div class="empty-state"><span>🛍</span><h2>選餐清單是空的</h2><p>先回到店家菜單加入餐點。</p><button class="btn btn-primary" data-action="navigate" data-page="discover">看看附近店家</button></div>`;
  const subtotal = cartItems.reduce((sum, item) => sum + item.priceNtd * item.quantity, 0);
  const distanceKm = Math.max(0, Number(ui.userLocation ? distanceTo(ui.userLocation, store) : store.distanceKm));
  const runnerFee = storeFee(store, ui);
  const total = subtotal + (runnerFee ?? 0);
  return `${pageHeading("ORDER EXPERIENCE", "確認體驗訂單", `${esc(store.name)} · 選擇付款方式並建立訂單。`)}
    <div class="checkout-layout"><section class="checkout-main"><form class="card-panel config-form" data-form="checkout"><div class="card-heading"><span class="step-index">01</span><div><h2>餐點與取餐資訊</h2><p>建立後會出現在體驗跑腿者的待接清單。</p></div></div><div class="checkout-items">${cartItems.map((item) => `<div class="checkout-row"><span class="checkout-qty">${item.quantity}×</span><div><strong>${esc(item.name)}</strong><small>${formatNtd(item.priceNtd)}／份</small></div><strong>${formatNtd(item.priceNtd * item.quantity)}</strong></div>`).join("")}</div><fieldset class="payment-method-fieldset"><legend>選擇付款方式</legend><div class="payment-method-grid"><label class="payment-choice"><input type="radio" name="paymentMethod" value="cash" checked required /><span class="payment-choice-icon cash-icon">$</span><span class="payment-choice-copy"><strong>現金付款</strong><small>面交付款畫面</small></span></label><label class="payment-choice"><input type="radio" name="paymentMethod" value="credit_card" /><span class="payment-choice-icon card-icon">▰</span><span class="payment-choice-copy"><strong>信用卡</strong><small>刷卡付款畫面</small></span></label><label class="payment-choice"><input type="radio" name="paymentMethod" value="line_pay" /><span class="payment-choice-icon line-icon">L</span><span class="payment-choice-copy"><strong>LINE Pay</strong><small>行動支付畫面</small></span></label></div><p class="payment-demo-caption">這是付款介面體驗，選擇方式會記錄在訂單中，不會實際收款。</p></fieldset><label class="field-label">給跑腿者的備註<textarea name="note" rows="3" maxlength="240" placeholder="例如：少冰、不要餐具（選填）"></textarea></label><div class="pickup-location">${icon("pin", 19)}<div><strong>${esc(state.config.pickupPointName)}</strong><p>${esc(state.config.pickupPointDescription)}</p></div></div><button class="btn btn-primary btn-block" type="submit">建立訂單 ${icon("arrow", 16)}</button></form></section><aside class="checkout-summary"><div class="summary-heading"><p class="eyebrow">ORDER TOTAL</p><h2>費用試算</h2></div><div class="summary-lines"><div><span>餐點小計</span><strong>${formatNtd(subtotal)}</strong></div><div><span>預估跑腿費 · ${distanceKm.toFixed(1)} km</span><strong>${runnerFee === null ? "待確認" : formatNtd(runnerFee)}</strong></div><div class="summary-total"><span>預估合計</span><strong>${formatNtd(total)}</strong></div></div><div class="experience-payment-note"><strong>付款方式畫面體驗</strong><p>訂單會記錄你選擇的方式；不會扣款，資料只保存在目前瀏覽器。</p></div><button type="button" class="btn btn-secondary btn-block" data-action="navigate" data-page="store">返回修改餐點</button></aside></div>`;
}

function orderSummary(order, state) {
  const store = getStore(state, order.storeId);
  const customer = getUser(state, order.customerUid);
  const runner = getUser(state, order.runnerUid);
  const storeName = order.storeSnapshot?.name || store?.name || "店家";
  const storeArea = order.storeSnapshot?.area || store?.area;
  return `<div class="order-topline"><span class="order-id">訂單 ${esc(order.id.slice(-6).toUpperCase())}</span>${pill(statusLabel(order.status), `status-${order.status}`)}</div><div class="order-storeline"><span class="mini-store-icon">${store ? storeEmoji(store) : "🍴"}</span><div><strong>${esc(storeName)}</strong><small>${time(order.createdAt)}　·　${esc(storeArea ? storeAreaLabel(storeArea) : "校園商圈")}</small></div></div><div class="order-items-brief">${order.items.map((item) => `<span>${esc(item.name)} <b>×${item.quantity}</b></span>`).join("")}</div><div class="order-card-footer"><span>${order.runnerUid ? `跑腿同學：${esc(runner?.displayName || "已接單")}` : order.customerUid === state.currentUserId ? "等待跑腿同學接單" : `消費者：${esc(customer?.displayName || "同學")}`}</span><strong>${formatNtd(order.totalNtd)}</strong></div>`;
}

function orderCard(order, state, actions = "") {
  return `<article class="order-card"><div class="order-card-body">${orderSummary(order, state)}</div>${actions ? `<div class="order-card-actions">${actions}</div>` : ""}</article>`;
}

function ordersView(state, user, ui) {
  const mine = state.orders.filter((order) => order.customerUid === user.uid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pendingReview = mine.filter((order) => order.status === "completed" && !order.reviewedBy.includes(user.uid)).length;
  const filtered = ui.orderFilter === "history" ? mine.filter((order) => ["completed", "cancelled", "disputed"].includes(order.status)) : mine.filter((order) => !["completed", "cancelled"].includes(order.status));
  return `${pageHeading("YOUR ORDERS", "我的訂單", "追蹤體驗訂單的餐點進度；流程不會扣款。", pendingReview ? pill(`${pendingReview} 筆待評價`, "pill-alert") : "")}
    <div class="tab-row"><button class="tab-button ${ui.orderFilter !== "history" ? "selected" : ""}" data-action="order-filter" data-filter="active">進行中</button><button class="tab-button ${ui.orderFilter === "history" ? "selected" : ""}" data-action="order-filter" data-filter="history">歷史訂單</button></div>
    ${filtered.length ? `<div class="order-list">${filtered.map((order) => orderCard(order, state, `<button class="btn btn-secondary btn-small" data-action="view-order" data-order-id="${esc(order.id)}">查看訂單 ${icon("arrow", 15)}</button>`)).join("")}</div>` : `<div class="empty-state"><span>🧾</span><h2>${ui.orderFilter === "history" ? "還沒有歷史訂單" : "目前沒有進行中的訂單"}</h2><p>選間店，開始安排今天的餐點吧。</p><button class="btn btn-primary" data-action="navigate" data-page="discover">去找店下單</button></div>`}`;
}

function orderDetailView(state, user, ui) {
  const order = state.orders.find((item) => item.id === ui.selectedOrderId);
  if (!order || ![order.customerUid, order.runnerUid].includes(user.uid) && !user.isAdmin) return `<div class="empty-state"><span>📦</span><h2>找不到這筆訂單</h2><button class="btn btn-primary" data-action="navigate" data-page="orders">回到我的訂單</button></div>`;
  const store = getStore(state, order.storeId);
  const customer = getUser(state, order.customerUid);
  const runner = getUser(state, order.runnerUid);
  const isBuyer = user.uid === order.customerUid;
  const storeName = order.storeSnapshot?.name || store?.name || "校園店家";
  const reviews = state.reviews.filter((review) => review.orderId === order.id && (!review.hidden || user.isAdmin));
  const canReviewThis = !user.isAdmin && [order.customerUid, order.runnerUid].includes(user.uid) && order.status === "completed" && !order.reviewedBy.includes(user.uid);
  const statusSteps = ["open", "accepted", "purchasing", "ready_for_pickup", "completed"];
  const stepAt = statusSteps.indexOf(order.status);
  const timeline = `<div class="status-timeline">${statusSteps.map((step, i) => `<div class="timeline-step ${i <= stepAt ? "done" : ""} ${i === stepAt ? "current" : ""}"><span>${i < stepAt ? icon("check", 13) : i + 1}</span><small>${statusLabel(step)}</small></div>`).join("")}</div>`;
  let actions = "";
  if (order.status === "open" && isBuyer) actions += `<button class="btn btn-danger-soft" data-action="cancel-order" data-order-id="${esc(order.id)}">取消訂單</button>`;
  if (["accepted", "purchasing", "awaiting_buyer_approval", "ready_for_pickup"].includes(order.status) && isBuyer) actions += `<form class="inline-action-form" data-form="cancel-request" data-order-id="${esc(order.id)}"><input name="reason" maxlength="240" placeholder="取消原因（選填）" /><button class="btn btn-secondary" type="submit">申請取消</button></form>`;
  if (order.status === "accepted" && order.runnerUid === user.uid) actions += `<button class="btn btn-primary" data-action="order-status" data-order-id="${esc(order.id)}" data-status="purchasing">開始採買 ${icon("arrow", 16)}</button>`;
   if (order.status === "purchasing" && order.runnerUid === user.uid) actions += `<button class="btn btn-primary" data-action="order-status" data-order-id="${esc(order.id)}" data-status="ready_for_pickup">餐點已到取餐點 ${icon("check", 16)}</button><details class="inline-details"><summary>回報缺貨或價格不同</summary><form class="stack-form" data-form="change-request" data-order-id="${esc(order.id)}"><label>變更品項<select name="itemId" data-control="change-item">${order.items.map((item) => `<option value="${esc(item.itemId)}" data-price="${item.unitPriceNtd}">${esc(item.name)} ×${item.quantity}</option>`).join("")}</select></label><label>變更原因<input name="reason" required placeholder="例如：原品項售完" /></label><label>替代品名稱<input name="replacementName" placeholder="留空則沿用原品項名稱" /></label><label>新單價（元）<input name="newPrice" type="number" min="0" step="1" value="${order.items[0]?.unitPriceNtd || 0}" required /></label><button class="btn btn-secondary" type="submit">送出變更請求</button></form></details>`;
  if (order.status === "awaiting_buyer_approval" && isBuyer && order.changeRequest) actions += `<div class="change-request-box"><strong>跑腿同學提出餐點變更</strong><p>${esc(order.changeRequest.reason)}；新總額 ${formatNtd(order.changeRequest.newTotalNtd)}</p><div>${button("接受變更", "respond-change", "btn btn-primary", `data-order-id="${esc(order.id)}" data-accept="true"`)} ${button("拒絕並取消", "respond-change", "btn btn-danger-soft", `data-order-id="${esc(order.id)}" data-accept="false"`)}</div></div>`;
  if (order.status === "ready_for_pickup" && isBuyer) actions += `<button class="btn btn-primary" data-action="order-status" data-order-id="${esc(order.id)}" data-status="completed">我已取餐，完成訂單 ${icon("check", 16)}</button>`;
  if (order.status === "cancellation_requested" && user.isAdmin) actions += `<div class="button-row">${button("核准取消", "resolve-cancel", "btn btn-danger-soft", `data-order-id="${esc(order.id)}" data-decision="approve"`)} ${button("駁回並恢復", "resolve-cancel", "btn btn-secondary", `data-order-id="${esc(order.id)}" data-decision="reject"`)}</div>`;
   if (user.isAdmin && ["ready_for_pickup", "disputed"].includes(order.status)) actions += `<form class="stack-form admin-dispute-form" data-form="admin-order-decision" data-order-id="${esc(order.id)}"><label>管理處理理由<textarea name="reason" rows="2" required maxlength="240" placeholder="記錄爭議或結案原因"></textarea></label><div class="button-row">${order.status === "ready_for_pickup" ? `<button class="btn btn-secondary" type="submit" name="status" value="disputed">標記爭議</button><button class="btn btn-primary" type="submit" name="status" value="completed">管理者結案</button>` : `<button class="btn btn-primary" type="submit" name="status" value="completed">結案完成</button><button class="btn btn-danger-soft" type="submit" name="status" value="cancelled">核准取消</button>`}</div></form>`;
  if (canReviewThis) actions += `<form class="review-form" data-form="review" data-order-id="${esc(order.id)}"><h3>為這次合作留下評價</h3><label class="field-label">星等</label><div class="star-picker">${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="rating" value="${n}" ${n === 5 ? "checked" : ""} /><span>★</span></label>`).join("")}</div><textarea name="comment" rows="2" maxlength="240" placeholder="分享這次取餐的感受（選填）"></textarea><small class="review-privacy-hint">請勿填寫電話、學號等個人資料。</small><button class="btn btn-secondary" type="submit">送出評價</button></form>`;
   if ([order.customerUid, order.runnerUid].includes(user.uid) && !user.isAdmin && !["cancelled", "open"].includes(order.status)) actions += `<details class="inline-details report-details"><summary>回報訂單問題</summary><form class="stack-form" data-form="report" data-order-id="${esc(order.id)}"><label>問題類型<select name="category"><option>餐點問題</option><option>付款或費用問題</option><option>取餐問題</option><option>不當行為</option><option>其他</option></select></label><label>說明<textarea name="description" rows="2" required maxlength="500" placeholder="請說明遇到的情況"></textarea></label><button class="btn btn-secondary" type="submit">提交檢舉</button></form></details>`;
  const events = order.events || [];
   const participant = user.isAdmin ? "管理者檢視" : isBuyer ? `跑腿同學 ${runner?.displayName || "等待接單"}` : `消費者 ${customer?.displayName || "同學"}`;
   const reviewBlock = reviews.length ? `<div class="detail-block"><h2>本單評價</h2>${reviews.map((review) => { const reviewer = getUser(state, review.reviewerUid); const reviewee = getUser(state, review.revieweeUid); const reportForm = !user.isAdmin && review.reviewerUid !== user.uid ? `<details class="inline-details report-details"><summary>檢舉此評價</summary><form class="stack-form" data-form="report" data-order-id="${esc(order.id)}" data-review-id="${esc(review.id)}"><label>問題類型<select name="category"><option>不當評價</option><option>揭露個人資料</option><option>其他</option></select></label><label>說明<textarea name="description" rows="2" required maxlength="500"></textarea></label><button class="btn btn-secondary" type="submit">提交評價檢舉</button></form></details>` : ""; return `<div class="review-admin-row"><div><strong>${esc(reviewer?.displayName || "同學")} → ${esc(reviewee?.displayName || "同學")}</strong><span class="review-stars">${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}</span><p>${esc(review.comment || "未填寫文字評價")}</p>${review.hidden ? `<small class="muted">此評價已隱藏</small>` : ""}</div>${reportForm}</div>`; }).join("")}</div>` : "";
   const backPage = user.isAdmin ? "admin" : isBuyer ? "orders" : "runner";
   const backLabel = user.isAdmin ? "管理控制台" : isBuyer ? "我的訂單" : "跑腿接單";
   const paymentMethodLabel = ({ cash: "現金付款", credit_card: "信用卡", line_pay: "LINE Pay" })[order.paymentMethod] || "尚未選擇";
   return `<div class="back-row"><button class="text-button" data-action="navigate" data-page="${backPage}">← 返回${backLabel}</button>${pill("訂單體驗資料", "pill-demo")}</div><div class="order-detail-layout"><section class="order-detail-main"><div class="card-panel detail-card"><div class="detail-top"><div><p class="eyebrow">ORDER ${esc(order.id.slice(-6).toUpperCase())}</p><h1>${esc(storeName)}</h1><p class="muted">${time(order.createdAt)} · ${esc(participant)}</p></div>${pill(statusLabel(order.status), `status-${order.status}`)}</div>${timeline}<div class="experience-payment-note"><strong>付款方式畫面體驗</strong><p>已選擇：${paymentMethodLabel}。金額僅供流程試算，不會實際收款。</p></div><div class="detail-block"><h2>餐點內容</h2>${order.items.map((item) => `<div class="checkout-row"><span class="checkout-qty">${item.quantity}×</span><strong>${esc(item.name)}</strong><strong>${formatNtd(item.unitPriceNtd * item.quantity)}</strong></div>`).join("")}</div><div class="detail-block"><h2>取餐資訊</h2><div class="pickup-location">${icon("pin", 19)}<div><strong>${esc(order.pickupPoint.name)}</strong><p>${esc(order.pickupPoint.description)}</p></div></div>${order.note ? `<p class="order-note"><strong>餐點備註</strong>　${esc(order.note)}</p>` : ""}</div><div class="detail-block"><h2>費用明細</h2><div class="summary-lines compact-summary"><div><span>餐點小計</span><strong>${formatNtd(order.foodSubtotalNtd)}</strong></div><div><span>跑腿費</span><strong>${formatNtd(order.runnerFeeNtd)}</strong></div><div><span>小費</span><strong>${formatNtd(order.tipNtd)}</strong></div><div class="summary-total"><span>訂單金額</span><strong>${formatNtd(order.totalNtd)}</strong></div></div></div>${events.length ? `<div class="detail-block"><h2>狀態紀錄</h2><div class="event-list">${events.slice().reverse().map((event) => `<div><span class="event-dot"></span><p><strong>${statusLabel(event.toStatus)}</strong><small>${time(event.createdAt)} · ${esc(event.reason || "狀態已更新")}</small></p></div>`).join("")}</div></div>` : ""}${reviewBlock}</div></section><aside class="detail-side"><div class="card-panel detail-actions"><p class="eyebrow">NEXT STEP</p><h2>${order.status === "open" ? "等待同學接單" : order.status === "ready_for_pickup" ? "餐點已到取餐點" : order.status === "completed" ? "這筆訂單已完成" : statusLabel(order.status)}</h2><p>${order.status === "open" ? "跑腿同學接單後，訂單狀態會在此更新。" : order.status === "ready_for_pickup" ? "請前往固定取餐點，報訂單末三碼取餐。" : order.status === "completed" ? "感謝使用校園代買，歡迎留下互評。" : "訂單最新進度會即時顯示在此。"}</p>${actions || (order.status === "cancelled" ? `<div class="muted">此訂單已取消。</div>` : "")}</div></aside></div>`;
}

function runnerView(state, user, ui) {
  const available = state.orders.filter((order) => order.status === "open" && order.customerUid !== user.uid);
  const mine = state.orders.filter((order) => order.runnerUid === user.uid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!user.isExperience && user.studentStatus !== "approved") return `${pageHeading("RUNNER BOARD", "跑腿接單", "學生核驗只限制正式校園跑腿接單；體驗模式可先試跑完整流程。")}${pill("跑腿接單仍須學生身分核驗", "pill-pending")}${verificationNotice(user)}<div class="card-panel experience-runner-entry"><strong>想先體驗接單流程？</strong><p>體驗帳號可以查看待接訂單並更新進度，不會付款或通知店家。</p><button class="btn btn-secondary" data-action="experience-runner-start">開始跑腿接單體驗</button></div>`;
  return `${pageHeading("RUNNER BOARD", "跑腿接單", "接下順路的體驗代買，更新採買進度，並完成取餐流程。", pill(`${available.length} 筆待接`, "pill-count"))}<div class="runner-note">${icon("shield", 17)} ${user.isExperience ? "體驗跑腿者可操作接單與進度；訂單只存在本機，不會通知店家或扣款。" : "學生身分已核驗，可以在本機體驗流程中使用消費者與跑腿者功能。"}</div>
    <div class="tab-row"><button class="tab-button ${ui.runnerFilter !== "mine" ? "selected" : ""}" data-action="runner-filter" data-filter="available">待接訂單 <span>${available.length}</span></button><button class="tab-button ${ui.runnerFilter === "mine" ? "selected" : ""}" data-action="runner-filter" data-filter="mine">我已接取 <span>${mine.length}</span></button></div>
    ${ui.runnerFilter === "mine" ? mine.length ? `<div class="order-list">${mine.map((order) => orderCard(order, state, `<button class="btn btn-secondary btn-small" data-action="view-order" data-order-id="${esc(order.id)}">查看訂單 ${icon("arrow", 15)}</button>`)).join("")}</div>` : emptyRunner() : available.length ? `<div class="runner-order-grid">${available.map((order) => { const store = getStore(state, order.storeId); return `<article class="runner-order-card"><div class="runner-order-top"><span class="order-number">#${esc(order.id.slice(-6).toUpperCase())}</span>${pill("等待接單", "status-open")}</div><div class="runner-store"><span class="mini-store-icon">${store ? storeEmoji(store) : "🍴"}</span><div><strong>${esc(store?.name || "店家")}</strong><small>${esc(store ? storeAreaLabel(store.area) : "商圈")} · ${store?.distanceKm?.toFixed(1) || "—"} km</small></div></div><div class="runner-order-items">${order.items.map((item) => `<span>${esc(item.name)} <b>×${item.quantity}</b></span>`).join("")}</div><div class="runner-meta-row"><span>${icon("pin", 15)} ${esc(order.pickupPoint.name)}</span><strong>跑腿費 ${formatNtd(order.runnerFeeNtd)}</strong></div><div class="runner-meta-row muted-row"><span>${icon("clock", 15)} ${time(order.createdAt)} 建立</span><span>總額 ${formatNtd(order.totalNtd)}</span></div><button class="btn btn-primary btn-block" data-action="claim-order" data-order-id="${esc(order.id)}" ${user.studentStatus !== "approved" ? "disabled" : ""}>查看並接單 ${icon("arrow", 16)}</button></article>`; }).join("")}</div>` : emptyRunner()}`;
}

function emptyRunner() { return `<div class="empty-state"><span>🏃</span><h2>現在沒有可接的訂單</h2><p>新訂單會出現在這裡。稍後再回來看看吧。</p><button class="btn btn-secondary" data-action="navigate" data-page="discover">先去看看店家</button></div>`; }

function verificationNotice(user) {
  const rejected = user.studentStatus === "rejected";
  return `<div class="verification-notice ${rejected ? "is-rejected" : ""}"><span class="verify-icon">${icon(rejected ? "alert" : "clock", 18)}</span><div><strong>${rejected ? "學生優惠資格尚未通過核驗" : "學生優惠資格核驗中"}</strong><p>${rejected ? esc(user.verificationNote || "請聯絡管理者確認核驗結果。") : "審核完成後可使用有提供優惠的學生價；核驗期間仍可依一般價格消費。"}</p></div><button class="verification-link" data-action="open-student-verification" aria-label="前往學生證驗證">${pill(rejected ? "未通過" : "待核驗", rejected ? "pill-rejected" : "pill-pending")}<span>前往驗證 →</span></button></div>`;
}

function studentIdCard(user, ui) {
  if (user.isAdmin) return `<div class="student-id-panel"><div class="student-id-heading"><span class="profile-help-icon">${icon("shield", 20)}</span><div><h3>管理者帳號</h3><p>此 Google 帳號可以檢視及處理學生證核驗申請。</p></div></div></div>`;
  if (user.authProvider !== "google") return `<div class="student-id-panel"><div class="student-id-heading"><span class="profile-help-icon">${icon("shield", 20)}</span><div><h3>學生證核驗</h3><p>請先使用自己的 Google 帳號登入，才能安全提交本人學生證。</p></div></div><p class="student-id-demo-note">展示帳號只供體驗畫面，不能提交照片或核驗真實帳號。</p></div>`;
  const record = ui.studentVerificationRecord;
  const statusText = record?.status === "approved" ? "已通過核驗" : record?.status === "rejected" ? "需要重新提交" : record?.status === "pending" ? "照片已送出，等待管理者核驗" : "尚未提交學生證照片";
  const statusClass = record?.status === "approved" ? "pill-success" : record?.status === "rejected" ? "pill-rejected" : "pill-pending";
  const showForm = !record || record.status === "rejected" || record.status === "pending";
  return `<div class="student-id-panel" id="student-id-verification" tabindex="-1"><div class="student-id-heading"><span class="profile-help-icon">${icon("shield", 20)}</span><div><h3>申請學生優惠</h3><p>學生證照片僅用來核驗學生價資格；一般價格不需要送驗。</p></div>${pill(statusText, statusClass)}</div>
    ${ui.studentVerificationError ? `<p class="student-id-error" role="status">${esc(ui.studentVerificationError)}</p>` : ""}
    ${record?.reviewNote ? `<p class="student-id-review-note">管理者回覆：${esc(record.reviewNote)}</p>` : ""}
    ${record?.status === "pending" ? `<p class="student-id-pending">已收到照片，請等待管理者審核。若照片不清楚，可重新選擇照片後再次送出。</p>` : ""}
    ${record?.status === "approved" ? `<div class="approved-message">${icon("check", 17)} 學生優惠資格已確認；學生證影像已從系統刪除。只有有標示學生價的品項才適用。</div>` : ""}
    ${showForm ? `<form class="student-id-form" data-form="student-id"><label class="field-label">拍攝或選擇學生證<input name="studentIdPhoto" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" required /><small>支援 JPG、PNG、WebP；單張照片原始檔最多 12 MB，送出前會在此裝置自動縮小。</small></label><label class="student-id-consent"><input type="checkbox" name="privacyConsent" required /><span>我同意將學生證照片安全傳送至 Firebase，僅供學生身分核驗。核驗完成後，系統會刪除照片，只保留核驗結果與必要備註。</span></label><button class="btn btn-primary" type="submit">申請學生價優惠 ${icon("arrow", 16)}</button></form>` : ""}
    <p class="student-id-privacy">照片僅本人與 <strong>${esc(studentVerificationAdminEmail)}</strong> 可讀取；其他學生與展示管理員無法查看。</p></div>`;
}

function profileView(user, ui) {
  return `${pageHeading("YOUR PROFILE", "個人資料", "帳號資料與學生身分核驗狀態。")}
    <div class="profile-layout"><section class="card-panel profile-card"><div class="profile-avatar ${user.isAdmin ? "avatar-admin" : ""}">${user.isAdmin ? icon("shield", 25) : esc(initials(user.displayName))}</div><p class="eyebrow">${user.isAdmin ? "ADMINISTRATOR" : "GOOGLE ACCOUNT"}</p><h2>${esc(user.displayName)}</h2><p class="muted">${esc(user.email)}</p><div class="profile-status-row"><span>學生優惠資格</span>${pill(user.isAdmin ? "管理者" : user.studentStatus === "approved" ? "已核驗" : user.studentStatus === "rejected" ? "未通過" : "待核驗", user.isAdmin || user.studentStatus === "approved" ? "pill-success" : user.studentStatus === "rejected" ? "pill-rejected" : "pill-pending")}</div>${user.verificationNote ? `<div class="profile-note">管理者備註：${esc(user.verificationNote)}</div>` : ""}<div class="profile-info"><span>${icon("shield", 17)} ${user.authProvider === "google" ? "已使用 Google 安全登入" : "展示模式帳號"}</span><span>${icon("bag", 17)} 同一帳號可使用消費者與跑腿者功能</span></div><button class="btn btn-secondary btn-block" data-action="logout">登出此帳號</button></section><aside class="card-panel profile-help"><span class="profile-help-icon">${icon("shield", 21)}</span><h3>學生優惠說明</h3><p>學生證核驗只用來取得有提供優惠店家的學生價，一般消費者可依一般價格選購。跑腿接單屬校園服務，仍限已核驗學生。</p><p>學生價只適用於店家已標示的品項；學生證影像由 Firebase 私有紀錄保護，核驗完成後自動刪除。</p>${user.studentStatus === "approved" ? `<div class="approved-message">${icon("check", 17)} 學生優惠資格已確認；若品項有標示學生價，才會套用。</div>` : ""}</aside>${studentIdCard(user, ui)}</div>`;
}

function adminView(state, ui) {
  const pending = state.users.filter((user) => !user.isAdmin && user.studentStatus === "pending");
  const activeOrders = state.orders.filter((order) => !["completed", "cancelled"].includes(order.status));
  const stores = state.stores;
  const tab = ui.adminTab || "verification";
  return `${pageHeading("ADMINISTRATION", "管理控制台", "核驗學生身分、維護店家菜單與費率，並處理訂單例外。", pill("管理者權限", "pill-admin"))}
    <div class="admin-stats"><div><small>待核驗學生</small><strong>${pending.length}</strong><span>需要管理者確認</span></div><div><small>進行中訂單</small><strong>${activeOrders.length}</strong><span>等待處理或履約</span></div><div><small>服務店家</small><strong>${stores.filter((store) => store.active).length}</strong><span>宵夜街與後門商圈</span></div></div>
    <div class="admin-tabs">${[["verification", "學生核驗"], ["stores", "店家與費率"], ["operations", "訂單與檢舉"]].map(([key, label]) => `<button class="admin-tab ${tab === key ? "selected" : ""}" data-action="admin-tab" data-tab="${key}">${label}</button>`).join("")}</div>
    ${tab === "verification" ? adminVerification(state, pending, ui) : tab === "stores" ? adminStores(state) : adminOperations(state, ui)}`;
}

function adminVerification(state, pending, ui) {
  const activeUser = state.users.find((user) => user.uid === state.currentUserId);
  const realAdmin = activeUser?.authProvider === "google";
  const cloudQueue = ui.studentVerifications || [];
  const cloudSection = realAdmin ? `<div class="section-heading verification-queue-heading"><div><p class="eyebrow">PRIVATE STUDENT ID REVIEW</p><h2>學生證照片申請 <span>${cloudQueue.length}</span></h2><p>只有指定 Google 管理者帳號能讀取照片。完成核驗時，證件影像會立即刪除。</p></div></div>${ui.studentVerificationsError ? `<p class="student-id-error" role="status">${esc(ui.studentVerificationsError)}</p>` : ui.studentVerificationsLoading ? `<div class="empty-state compact-empty"><span>◌</span><strong>正在載入私有核驗申請…</strong></div>` : cloudQueue.length ? `<div class="student-id-review-grid">${cloudQueue.map((item) => `<article class="student-id-review-card"><img src="data:${esc(item.photoMimeType || "image/jpeg")};base64,${esc(item.photoData || "")}" alt="${esc(item.displayName)} 的學生證照片" /><div class="student-id-review-copy"><strong>${esc(item.displayName)}</strong><small>${esc(item.email)} · ${item.submittedAt ? time(item.submittedAt) : "剛剛提交"}</small><form class="student-id-review-form" data-form="verify-user" data-cloud="true" data-uid="${esc(item.uid)}"><input name="note" placeholder="核驗備註（選填）" maxlength="200" /><div><button class="btn btn-primary btn-small" type="submit" data-status="approved">通過核驗</button><button class="btn btn-danger-soft btn-small" type="submit" data-status="rejected">退回重拍</button></div></form></div></article>`).join("")}</div>` : `<div class="empty-state compact-empty"><span>✓</span><strong>沒有待審學生證</strong><p>新照片送出後會出現在此處。</p></div>`}` : "";
  const demoSection = `<div class="section-heading verification-queue-heading"><div><p class="eyebrow">DEMO RECORDS</p><h2>${realAdmin ? "展示帳號（非真實照片申請）" : "展示核驗資料"}</h2><p>${realAdmin ? "此區只操作本機展示資料，不能核驗真實 Google 學生帳號。" : "展示帳號不會提交或檢視真實學生證照片。"}</p></div></div>${pending.length ? `<div class="admin-table">${pending.map((user) => `<div class="admin-user-row"><div class="avatar avatar-small">${esc(initials(user.displayName))}</div><div class="admin-user-main"><strong>${esc(user.displayName)}</strong><small>${esc(user.email)} · 加入於 ${time(user.createdAt)}</small></div><form class="admin-inline-note" data-form="verify-user" data-uid="${esc(user.uid)}"><input name="note" placeholder="核驗備註（選填）" maxlength="200" /><button class="btn btn-primary btn-small" type="submit" data-status="approved">通過核驗</button><button class="btn btn-danger-soft btn-small" type="submit" data-status="rejected">未通過</button></form></div>`).join("")}</div>` : `<div class="empty-state compact-empty"><span>✓</span><strong>目前沒有待核驗展示帳號</strong></div>`}
    <div class="verified-list"><h3>已處理展示帳號</h3>${state.users.filter((user) => !user.isAdmin && user.studentStatus !== "pending").map((user) => `<div class="verified-row"><span class="avatar avatar-small">${esc(initials(user.displayName))}</span><span><strong>${esc(user.displayName)}</strong><small>${esc(user.email)}</small></span>${pill(user.studentStatus === "approved" ? "已核驗" : "未通過", user.studentStatus === "approved" ? "pill-success" : "pill-rejected")}</div>`).join("")}</div></section>`;
  return `<section class="admin-section"><div class="section-heading"><div><p class="eyebrow">STUDENT ACCESS</p><h2>學生身分核驗</h2><p>真實 Google 帳號使用 Firebase 私有學生證申請；展示資料仍只存在本機。</p></div></div>${cloudSection}${demoSection}`;
}

function adminStores(state) {
  return `<section class="admin-section"><div class="admin-config-grid"><form class="card-panel config-form" data-form="admin-config"><div class="card-heading"><span class="step-index">01</span><div><h2>校園服務設定</h2><p>固定取餐點與開放時段</p></div></div><label class="field-label">取餐點名稱<input name="pickupPointName" value="${esc(state.config.pickupPointName)}" required /></label><label class="field-label">取餐點說明<textarea name="pickupPointDescription" rows="2">${esc(state.config.pickupPointDescription)}</textarea></label><label class="field-label">服務時段<input name="serviceHours" value="${esc(state.config.serviceHours)}" required /></label><label class="check-line"><input type="checkbox" name="serviceOpen" ${state.config.serviceOpen ? "checked" : ""} /> 開放服務下單</label><button class="btn btn-primary" type="submit">儲存服務設定</button></form>
      <form class="card-panel config-form" data-form="add-store"><div class="card-heading"><span class="step-index">02</span><div><h2>新增指定店家</h2><p>加入宵夜街或後門商圈店家</p></div></div><label class="field-label">店家名稱<input name="name" required placeholder="例如：轉角豆花" /></label><div class="form-row"><label class="field-label">商圈<select name="area"><option value="night_market">宵夜街</option><option value="back_gate">後門商圈</option></select></label><label class="field-label">類別<input name="category" required placeholder="飲品甜點" /></label></div><label class="field-label">店家說明<input name="description" maxlength="240" placeholder="簡短介紹" /></label><label class="field-label">距離（公里）<input name="distanceKm" type="number" min="0" step="0.1" value="0.5" required /></label><button class="btn btn-secondary" type="submit">新增店家</button></form></div>
      <div class="section-heading admin-store-heading"><div><p class="eyebrow">STORE MANAGEMENT</p><h2>店家、菜單與跑腿費</h2><p>管理者可為每個品項設定一般價和學生價；核驗學生自動套用學生價。</p></div></div>
      <div class="admin-store-list">${state.stores.map((store) => `<article class="admin-store-card"><div class="admin-store-head"><span class="mini-store-icon">${storeEmoji(store)}</span><div><strong>${esc(store.name)}</strong><small>${esc(storeAreaLabel(store.area))} · ${store.distanceKm.toFixed(1)} km · ${esc(store.category)}</small></div><label class="toggle-label"><input type="checkbox" data-control="store-open" data-store-id="${esc(store.id)}" ${store.isOpen ? "checked" : ""} /><span>${store.isOpen ? "營業中" : "休息中"}</span></label><label class="toggle-label"><input type="checkbox" data-control="store-active" data-store-id="${esc(store.id)}" ${store.active ? "checked" : ""} /><span>${store.active ? "已上架" : "已停用"}</span></label></div><div class="admin-store-body"><form class="store-edit-form" data-form="edit-store" data-store-id="${esc(store.id)}"><label>店家名稱<input name="name" value="${esc(store.name)}" required /></label><label>商圈<select name="area"><option value="night_market" ${store.area === "night_market" ? "selected" : ""}>宵夜街</option><option value="back_gate" ${store.area === "back_gate" ? "selected" : ""}>後門商圈</option><option value="campus" ${store.area === "campus" ? "selected" : ""}>校園內</option></select></label><label>類別<input name="category" value="${esc(store.category)}" required /></label><label>距離（公里）<input name="distanceKm" type="number" min="0" max="99" step="0.1" value="${store.distanceKm}" required /></label><label class="store-description-field">店家說明<textarea name="description" rows="2" maxlength="240">${esc(store.description)}</textarea></label><button class="btn btn-secondary btn-small" type="submit">儲存店家資料</button></form><form class="fee-editor" data-form="fee-bands" data-store-id="${esc(store.id)}"><label class="field-label">距離級距上限（km:NT$，逗號分隔）<input name="bands" value="${esc(store.feeBands.map((band) => `${band.maxKm}:${band.feeNtd}`).join(", "))}" required /><small>例如 0.5:20, 1:30, 1.5:40, 99:50</small></label><button class="btn btn-secondary btn-small" type="submit">儲存費率</button></form><form class="menu-add-form" data-form="add-menu" data-store-id="${esc(store.id)}"><label class="field-label">新增菜單品項<div class="inline-fields"><input name="name" required placeholder="品項名稱" /><input name="description" placeholder="品項說明" /><input name="priceNtd" required type="number" min="0" step="1" placeholder="一般價" /><input name="studentPriceNtd" type="number" min="0" step="1" placeholder="學生價（選填）" /><button class="btn btn-primary btn-small" type="submit">${icon("plus", 15)} 新增</button></div></label></form><div class="admin-menu-items">${store.items.map((item) => `<div class="admin-menu-row"><form class="menu-edit-form" data-form="edit-menu-item" data-store-id="${esc(store.id)}" data-item-id="${esc(item.id)}"><input name="name" value="${esc(item.name)}" required aria-label="品項名稱" /><input name="description" value="${esc(item.description)}" aria-label="品項說明" /><input name="priceNtd" value="${esc(item.priceNtd)}" type="number" min="0" step="1" required aria-label="一般價格" /><input name="studentPriceNtd" value="${esc(item.studentPriceNtd ?? "")}" type="number" min="0" step="1" aria-label="學生優惠價格，選填" placeholder="學生價（選填）" /><button class="text-button" type="submit">儲存</button></form><label class="toggle-label"><input type="checkbox" data-control="item-available" data-store-id="${esc(store.id)}" data-item-id="${esc(item.id)}" ${item.available ? "checked" : ""} /><span>${item.available ? "供應中" : "售完"}</span></label></div>`).join("")}</div></div></article>`).join("")}</div></section>`;
}

function adminOperations(state, ui) {
  const exceptions = state.orders.filter((order) => ["cancellation_requested", "disputed"].includes(order.status));
  const filter = ui.adminOrderFilter || { id: "", status: "all", date: "" };
  const statuses = ["open", "accepted", "purchasing", "awaiting_buyer_approval", "ready_for_pickup", "cancellation_requested", "completed", "cancelled", "disputed"];
  const matchingOrders = state.orders.filter((order) => (!filter.id || order.id.toLowerCase().includes(filter.id.toLowerCase()) || order.id.toLowerCase().endsWith(filter.id.toLowerCase())) && (filter.status === "all" || order.status === filter.status) && (!filter.date || dateKey(order.createdAt) === filter.date)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return `<section class="admin-section"><div class="section-heading"><div><p class="eyebrow">ORDER OPERATIONS</p><h2>訂單與檢舉</h2><p>管理者可依訂單編號、狀態及建立日期查詢，並保留例外處理紀錄。</p></div></div><form class="admin-order-search" data-form="admin-order-search"><label>訂單編號<input name="id" value="${esc(filter.id)}" placeholder="完整編號或末六碼" /></label><label>狀態<select name="status"><option value="all" ${filter.status === "all" ? "selected" : ""}>全部狀態</option>${statuses.map((status) => `<option value="${status}" ${filter.status === status ? "selected" : ""}>${statusLabel(status)}</option>`).join("")}</select></label><label>建立日期<input name="date" type="date" value="${esc(filter.date)}" /></label><button class="btn btn-secondary" type="submit">查詢訂單</button></form><div class="admin-search-results"><h3 class="admin-subheading">查詢結果 <span>${matchingOrders.length}</span></h3>${matchingOrders.length ? `<div class="order-list">${matchingOrders.map((order) => orderCard(order, state, `<button class="btn btn-secondary btn-small" data-action="view-order" data-order-id="${esc(order.id)}">查看訂單 ${icon("arrow", 15)}</button>`)).join("")}</div>` : `<div class="empty-state compact-empty"><span>⌕</span><strong>沒有符合條件的訂單</strong></div>`}</div><h3 class="admin-subheading">取消申請與爭議</h3>${exceptions.length ? `<div class="order-list">${exceptions.map((order) => orderCard(order, state, `<button class="btn btn-secondary btn-small" data-action="view-order" data-order-id="${esc(order.id)}">查看並處理</button>`)).join("")}</div>` : `<div class="empty-state compact-empty"><span>✓</span><strong>沒有待處理訂單例外</strong></div>`}<h3 class="admin-subheading">收到的檢舉</h3>${state.reports.length ? `<div class="report-list">${state.reports.map((report) => { const reporter = getUser(state, report.reporterUid); return `<div class="report-row"><div><span class="report-category">${report.reviewId ? "評價" : "訂單"} · ${esc(report.category)} · ${pill(report.status === "open" ? "待處理" : "已處理", report.status === "open" ? "pill-pending" : "pill-success")}</span><p>${esc(report.description)}</p><small>訂單 ${esc(report.orderId.slice(-6).toUpperCase())} · ${esc(reporter?.displayName || "同學")} · ${time(report.createdAt)}</small>${report.resolutionNote ? `<p class="resolution-note">處理結果：${esc(report.resolutionNote)}</p>` : ""}</div>${report.status === "open" ? `<form class="resolve-report-form" data-form="resolve-report" data-report-id="${esc(report.id)}"><input name="resolutionNote" placeholder="處理結果" required /><button class="btn btn-secondary btn-small" type="submit">標記已處理</button></form>` : ""}</div>`; }).join("")}</div>` : `<div class="empty-state compact-empty"><span>◌</span><strong>目前沒有檢舉</strong></div>`}<h3 class="admin-subheading">評價管理</h3>${state.reviews.length ? `<div class="review-admin-list">${state.reviews.map((review) => { const from = getUser(state, review.reviewerUid); const to = getUser(state, review.revieweeUid); return `<div class="review-admin-row"><div><strong>${esc(from?.displayName || "同學")} → ${esc(to?.displayName || "同學")}</strong><span class="review-stars">${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}</span><p>${esc(review.comment || "未填寫文字評價")}</p></div><button class="btn btn-secondary btn-small" data-action="toggle-review" data-review-id="${esc(review.id)}" data-hidden="${review.hidden}">${review.hidden ? "重新顯示" : "隱藏評價"}</button></div>`; }).join("")}</div>` : `<div class="empty-state compact-empty"><span>★</span><strong>尚未收到評價</strong></div>`}</section>`;
}

function storesPage(state, ui) {
  const stores = visibleStores(state.stores, ui);
  return `${pageHeading("CAMPUS STORES", "中央大學周邊店家", `目前整理 ${state.stores.filter((store) => store.active).length} 間餐飲、飲料與咖啡店；可查看地址、公開菜單與距離。`)}${storeToolbar(ui, stores)}<div class="store-grid">${storeCards(stores, ui)}</div>`;
}

function modalView(modal) {
  return `<div class="modal-backdrop" data-action="close-modal"><div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title" data-modal-card><button class="modal-close" data-action="close-modal" aria-label="關閉">×</button><div class="modal-icon">${icon("alert", 22)}</div><p class="eyebrow">請確認</p><h2 id="modal-title">${esc(modal.title)}</h2><p>${esc(modal.message)}</p><div class="modal-actions"><button class="btn btn-secondary" data-action="close-modal">返回</button><button class="btn ${modal.danger ? "btn-danger" : "btn-primary"}" data-action="confirm-modal">${esc(modal.confirmText || "確認")}</button></div></div></div>`;
}

export function renderApp(state, page, ui) {
  const user = state.users.find((item) => item.uid === state.currentUserId);
  if (!user) return ui.guest ? guestBrowseView(state, page, ui) : loginView();
  const content = page === "discover" ? dashboardView(state, user, ui)
    : page === "stores" ? storesPage(state, ui)
    : page === "store" ? storeView(state, ui, user)
    : page === "checkout" ? checkoutView(state, ui, user)
          : page === "orders" ? ordersView(state, user, ui)
            : page === "order" ? orderDetailView(state, user, ui)
              : page === "runner" ? runnerView(state, user, ui)
                : page === "admin" ? user.isAdmin ? adminView(state, ui) : `<div class="empty-state"><span>🔒</span><h2>只有管理者可以使用此頁面</h2></div>`
                  : page === "profile" ? profileView(user, ui)
                    : dashboardView(state, user, ui);
  return shell(state, user, page, content, ui);
}

function guestBrowseView(state, page, ui) {
  if (page === "store") {
    const store = getStore(state, ui.selectedStoreId);
    if (store?.active) return `<main class="guest-shell"><header class="guest-header"><a class="brand" href="#" data-action="navigate" data-page="discover"><span class="brand-mark">${icon("bag", 21)}</span><span class="brand-text">巷口代買<small>校園生活補給站</small></span></a><button class="btn btn-primary btn-small" data-action="login-google">Google 登入</button></header><div class="guest-content"><div class="back-row"><button class="text-button" data-action="navigate" data-page="discover">← 返回店家</button></div><div class="store-detail-hero cover-${state.stores.indexOf(store) % 4}"><span class="store-detail-emoji">${storeEmoji(store)}</span><div><span class="hero-tag">${esc(storeAreaLabel(store.area))} · ${esc(store.category)}</span><h1>${esc(store.name)}</h1><p>${esc(store.description)}</p></div><div class="detail-state"><span class="reference-status">店家資訊參考</span><small>選好餐點後仍需向店家確認</small></div></div>${storeInfoPanel(store, ui)}${pricingPolicyNote()}${menuSection(store, ui, null)}</div></main>`;
  }
  const stores = visibleStores(state.stores, ui);
  return `<main class="guest-shell"><header class="guest-header"><a class="brand" href="#"><span class="brand-mark">${icon("bag", 21)}</span><span class="brand-text">巷口代買<small>校園生活補給站</small></span></a><button class="btn btn-primary btn-small" data-action="login-google">Google 登入</button></header><div class="guest-content"><section class="guest-welcome"><span class="hero-tag">中央大學 · 校園與周邊店家</span><h1>附近有什麼好吃？</h1><p>瀏覽中央大學周邊 ${state.stores.filter((store) => store.active).length} 間店家的地址、距離與店內可選餐點。訪客可先看菜單；登入 Google 或開始體驗後可建立不付款訂單。</p></section>${pricingPolicyNote()}<section class="section-block"><div class="section-heading"><div><p class="eyebrow">CAMPUS STORES</p><h2>中央大學周邊店家</h2><p>有核實菜單的店家可直接選餐，其他店家會標示菜單待補。</p></div></div>${storeToolbar(ui, stores)}<div class="store-grid">${storeCards(stores, ui)}</div></section></div></main>`;
}
