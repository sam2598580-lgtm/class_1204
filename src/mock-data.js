import { NIDIN_MENUS } from "./nidin-menu-data.js";
import { STORE_PHOTOS } from "./store-photo-data.js";
import { MENU_PHOTOS } from "./menu-photo-data.js";
import { NEARBY_MENU_DATA } from "./nearby-menu-data.js";

export const STORAGE_KEY = "campus-runner-demo-v2";

const directorySource = {
  night_market: "https://sites.google.com/view/ncufood/%E6%A0%A1%E5%A4%96/%E5%AE%B5%E5%A4%9C%E8%A1%97",
  back_gate: "https://sites.google.com/view/ncufood/%E6%A0%A1%E5%A4%96/%E5%BE%8C%E9%96%80",
  drinks: "https://sites.google.com/view/ncufood/%E9%A3%B2%E6%96%99%E5%BA%97",
};

const storeDefaults = {
  active: true,
  acceptingOrders: false,
  isOpen: false,
  distanceKm: 0,
  feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
  items: [],
  priceNote: "目前尚未核對完整電子菜單，因此暫不列未確認的品項與價格；請以店家公告為準。",
};

const directoryStore = ({ id, name, area, category, categoryGroup, address, latitude, longitude, mapUrl, hours = "營業時間請以店家當日公告為準", menuSourceUrl, menuUpdatedAt, sourceUrl: sourceOverride, menuSearchName = name, menuVerified = false, items = [], description }) => ({
  ...storeDefaults,
  acceptingOrders: false,
  isOpen: false,
  feeBands: storeDefaults.feeBands.map((band) => ({ ...band })),
  items: items.map((item) => ({ ...item })),
  id, name, area, category, categoryGroup, address, latitude, longitude, mapUrl, hours,
  sourceUrl: sourceOverride || directorySource[area === "back_gate" ? "back_gate" : area === "campus" || categoryGroup === "drink" ? "drinks" : "night_market"],
  menuSourceUrl, menuUpdatedAt,
  menuSearchUrl: `https://www.google.com/search?q=${encodeURIComponent(`${menuSearchName} 中央大學 菜單`)}`,
  priceNote: menuVerified
    ? "已找到分店公開菜單來源；實際供應、客製選項與店內價格以店家公告為準。"
    : storeDefaults.priceNote,
  description: description || `${area === "night_market" ? "中央大學宵夜街" : area === "back_gate" ? "中央大學後門商圈" : "中央大學校園"}店家；店名、地址及地圖連結取自公開目錄。`,
});

const createNearbyStores = () => [
  directoryStore({ id: "curry-teacher", name: "咖哩老師中央店", area: "night_market", category: "咖哩飯", address: "桃園市中壢區五興路331巷36號", latitude: 24.9646355, longitude: 121.193111, mapUrl: "https://maps.app.goo.gl/UUBwxiSsxYGyoLap8", hours: "11:30–14:00、16:00–19:30", menuSourceUrl: "https://www.ubereats.com/tw/store/%E5%92%96%E5%93%A9%E8%80%81%E5%B8%AB-%E4%B8%AD%E5%A4%AE%E5%BA%97/kEH6Oj1BU4yyXazj2OxseQ", description: "中央大學宵夜街咖哩店；時段取自公開目錄。" }),
  directoryStore({ id: "manny-kitchen", name: "曼尼食坊", area: "night_market", category: "便當／飯食", address: "桃園市中壢區五興路331巷32號", latitude: 24.9647147, longitude: 121.1931736, mapUrl: "https://maps.app.goo.gl/utJtkLGX2VsSokur5", hours: "11:30–14:00、17:00–20:00" }),
  directoryStore({ id: "manshiki", name: "滿食記燒肉丼飯", area: "night_market", category: "燒肉丼飯", address: "桃園市中壢區五興路附近（門牌請以地圖店家標記為準）", latitude: 24.9647147, longitude: 121.1931736, mapUrl: "https://maps.app.goo.gl/N9g2MEjZF3NbJG9y5", hours: "12:00–14:00、17:00–20:00", menuSourceUrl: "https://www.ubereats.com/tw/store/%E6%BB%BF%E9%A3%9F%E8%A8%98%E7%87%92%E8%82%89%E4%B8%BC%E9%A3%AF/ptr5VX_vRL2h1AsLIkg9qg", menuVerified: true, items: [
    { id: "manshiki-01", name: "炙燒牛丼", description: "Uber Eats 公開菜單參考價；店內售價可能不同。", priceNtd: 150, available: true, tag: "平台參考價" },
    { id: "manshiki-02", name: "四種起司牛丼", description: "Uber Eats 公開菜單參考價；店內售價可能不同。", priceNtd: 150, available: true, tag: "平台參考價" },
    { id: "manshiki-03", name: "青蔥溫玉牛丼", description: "Uber Eats 公開菜單參考價；店內售價可能不同。", priceNtd: 150, available: true, tag: "平台參考價" },
    { id: "manshiki-04", name: "炙燒鯖魚飯", description: "Uber Eats 公開菜單參考價；店內售價可能不同。", priceNtd: 135, available: true, tag: "平台參考價" },
    { id: "manshiki-05", name: "韓式泡菜牛丼", description: "Uber Eats 公開菜單參考價；店內售價可能不同。", priceNtd: 150, available: true, tag: "平台參考價" },
  ] }),
  directoryStore({ id: "one-pot", name: "一品鍋", area: "night_market", category: "鍋物", address: "桃園市中壢區五興路416號", latitude: 24.9654664, longitude: 121.1937286, mapUrl: "https://maps.app.goo.gl/kAh3NXu25Ds5NgPN8", hours: "12:00–14:00、17:00–22:00" }),
  directoryStore({ id: "cantonese-rice-roll", name: "廣東腸粉", area: "night_market", category: "腸粉／小吃", address: "桃園市中壢區五興路390號", latitude: 24.965003, longitude: 121.1936768, mapUrl: "https://maps.app.goo.gl/WeNCdnaEuJ1vNxMJ7", hours: "週一至週五 11:30–13:30、17:00–20:00；週六公休；週日 17:00–20:00" }),
  directoryStore({ id: "tianjia-beef", name: "田家牛肉麵", area: "night_market", category: "牛肉麵", address: "桃園市中壢區五興路408號", latitude: 24.9653165, longitude: 121.1937207, mapUrl: "https://maps.app.goo.gl/r8MteDR8sGfGbNGk6", hours: "週一至週五 11:00–14:00、17:00–20:00" }),
  directoryStore({ id: "yuanxing", name: "緣杏廣東粥飯麵館", area: "night_market", category: "廣東粥／飯麵", address: "桃園市中壢區五興路331巷1號", latitude: 24.9646851, longitude: 121.1934759, mapUrl: "https://maps.app.goo.gl/HuXRL3xC8mSvmM388" }),
  directoryStore({ id: "laodie-tofu", name: "立欣影印＆老爹豆花", area: "night_market", category: "豆花／影印", address: "桃園市中壢區五興路331巷6號", latitude: 24.9649216, longitude: 121.1934159, mapUrl: "https://maps.app.goo.gl/WrMQvqn6PpDLhfN68", hours: "週一至週五 12:00–01:00" }),
  directoryStore({ id: "bi-daye", name: "比大爺健康蔬果滷味中央店", area: "night_market", category: "蔬果滷味", address: "桃園市中壢區五興路329號", latitude: 24.9647129, longitude: 121.1936176, mapUrl: "https://maps.app.goo.gl/NjG2g9Ge4aoutz7fA" }),
  directoryStore({ id: "sha-shifu", name: "傻師傅湯包", area: "night_market", category: "湯包", address: "桃園市中壢區五興路331巷28號", latitude: 24.9644891, longitude: 121.1932749, mapUrl: "https://maps.app.goo.gl/85r499Thcw4ptqry5" }),
  directoryStore({ id: "lost-italian", name: "迷路義麵屋", area: "back_gate", category: "義大利麵", address: "桃園市平鎮區中央路151號", latitude: 24.9646433, longitude: 121.190609, mapUrl: "https://maps.app.goo.gl/zTXxGFtqWXsJojNMA", hours: "11:30–14:00" }),
  directoryStore({ id: "amiling", name: "阿米玲食堂", area: "back_gate", category: "日式豬排／定食", address: "桃園市中壢區中央路212號", latitude: 24.9644555, longitude: 121.1908401, mapUrl: "https://maps.app.goo.gl/1r2xg2x9pvkW7xCq9", hours: "11:30–13:30", menuSourceUrl: "https://www.ubereats.com/tw/store/%E9%98%BF%E7%B1%B3%E7%8E%B2%E9%A3%9F%E5%A0%82/bwH9bAucTR2DeXYiegX9Gw", menuVerified: true, items: [
    { id: "amiling-01", name: "人生勝利煮", description: "附白飯、高麗菜絲、大碗湯品及三種小菜；公開外送菜單參考。", priceNtd: 280, available: true, tag: "平台參考價" },
  ] }),
  directoryStore({ id: "mido", name: "米豆簡餐", area: "back_gate", category: "簡餐／涼麵", address: "桃園市平鎮區中央路161號", latitude: 24.9648997, longitude: 121.1905978, mapUrl: "https://maps.app.goo.gl/3aokpAKP4bjkgUZP8" }),
  directoryStore({ id: "shipang", name: "食胖炭烤三明治", area: "back_gate", category: "炭烤三明治", address: "桃園市中壢區中央路208號", latitude: 24.9644555, longitude: 121.1908401, mapUrl: "https://maps.app.goo.gl/rZc4PfurZsj9Xj9J9" }),
  directoryStore({ id: "shijian", name: "食間", area: "back_gate", category: "平價簡餐", address: "桃園市中壢區中央路236號", latitude: 24.9644555, longitude: 121.1908401, mapUrl: "https://maps.app.goo.gl/kYUCvWZGpzZR7UiZ9" }),
  directoryStore({ id: "daddys", name: "Daddy's美式餐廳", area: "back_gate", category: "美式餐廳", address: "桃園市中壢區中央路170號", latitude: 24.9647, longitude: 121.1907, mapUrl: "https://maps.app.goo.gl/RbCyVSFUsZnzfRBL9", hours: "週一至週五（時段請洽店家）" }),
  directoryStore({ id: "bafang-central", name: "八方雲集中壢中央店", area: "back_gate", category: "鍋貼／水餃", address: "桃園市中壢區中央路226-1號", latitude: 24.9646, longitude: 121.1909, mapUrl: "https://maps.app.goo.gl/LbWqBANXZV5JN6cj6", hours: "11:00–20:00" }),
  directoryStore({ id: "shuangxiang-don", name: "雙饗丼桃園中央店", area: "back_gate", category: "日式丼飯", address: "桃園市平鎮區中央路169號", latitude: 24.9648997, longitude: 121.1905978, mapUrl: "https://maps.app.goo.gl/oA3vA2UsJiyaPaXL7", hours: "11:00–14:00、16:30–20:00", menuSourceUrl: "https://www.ubereats.com/tw/store/%E5%8F%8C%E9%A5%97%E4%B8%BC-%E6%A1%83%E5%9C%92%E4%B8%AD%E5%A4%AE%E5%BA%97/uN50Vmw_Um6wnu9Q5JB0HA", menuVerified: true, items: [
    { id: "shuangxiang-01", name: "炙燒雞腿排丼", description: "Uber Eats 公開菜單參考價；店內售價可能不同。", priceNtd: 168, available: true, tag: "平台參考價" },
    { id: "shuangxiang-02", name: "咖哩裙擺厚切豬排丼", description: "Uber Eats 公開菜單參考價；店內售價可能不同。", priceNtd: 190, available: true, tag: "平台參考價" },
    { id: "shuangxiang-03", name: "厚切勝丼 Katsudon", description: "Uber Eats 公開菜單參考價；店內售價可能不同。", priceNtd: 170, available: true, tag: "平台參考價" },
    { id: "shuangxiang-04", name: "海老丼", description: "Uber Eats 公開菜單參考價；店內售價可能不同。", priceNtd: 185, available: true, tag: "平台參考價" },
  ] }),
  directoryStore({ id: "wangzhexiang", name: "王者香蘭花繡茶中央店", area: "campus", category: "手搖飲", categoryGroup: "drink", address: "桃園市中壢區中大路300號（中央大學校內）", latitude: 24.9688, longitude: 121.1922, mapUrl: "https://maps.app.goo.gl/1RytoUrfif66WDn49", hours: "週六、週日 11:00–18:00；平日時間請洽店家" }),
  directoryStore({ id: "tea-painting", name: "茶繪", area: "night_market", category: "手搖飲", categoryGroup: "drink", address: "桃園市中壢區五興路331巷28-2號", latitude: 24.9644891, longitude: 121.1932749, mapUrl: "https://maps.app.goo.gl/1HGdomK3Aa4VYQsD8", hours: "每日 12:00–00:00" }),
  directoryStore({ id: "licheng-drink", name: "立橙茶飲", area: "night_market", category: "手搖飲", categoryGroup: "drink", address: "桃園市中壢區五興路390號", latitude: 24.965003, longitude: 121.1936768, mapUrl: "https://maps.app.goo.gl/w6i5pzgcTYK1MGRTA", hours: "每日 11:30–00:00" }),
  directoryStore({ id: "shack-tea", name: "夏克堤 SHAKE TEA", area: "night_market", category: "手搖飲", categoryGroup: "drink", address: "桃園市中壢區五興路附近（門牌以地圖店家標記為準）", latitude: 24.965, longitude: 121.1934, mapUrl: "https://maps.app.goo.gl/Q6bhLAvGwujbdL7q6", hours: "週一至週四、週六 12:00–23:00；其餘時段請洽店家" }),
  directoryStore({ id: "wooden-house-waffle", name: "小木屋鬆餅中央店", area: "campus", category: "鬆餅／飲品", categoryGroup: "drink", address: "桃園市中壢區中大路300號志希館", latitude: 24.9700042, longitude: 121.1933799, mapUrl: "https://maps.app.goo.gl/j54uGi1WNYandeTR7", menuSourceUrl: NIDIN_MENUS["wooden-house-waffle"].source, menuUpdatedAt: NIDIN_MENUS["wooden-house-waffle"].updatedAt, menuVerified: true, items: NIDIN_MENUS["wooden-house-waffle"].items, hours: "營業時間請以分店菜單頁公告為準" }),
  directoryStore({ id: "comebuy-ncu", name: "COMEBUY中央大學店", area: "campus", category: "手搖飲", categoryGroup: "drink", address: "桃園市中壢區中大路300號松果餐廳前", latitude: 24.9681, longitude: 121.1927, mapUrl: "https://www.google.com/maps/search/?api=1&query=COMEBUY%20%E4%B8%AD%E5%A4%AE%E5%A4%A7%E5%AD%B8%E5%BA%97%20%E4%B8%AD%E5%A4%A7%E8%B7%AF300%E8%99%9F", sourceUrl: NIDIN_MENUS["comebuy-ncu"].source, menuSourceUrl: NIDIN_MENUS["comebuy-ncu"].source, menuUpdatedAt: NIDIN_MENUS["comebuy-ncu"].updatedAt, menuVerified: true, items: NIDIN_MENUS["comebuy-ncu"].items, description: "中央大學松果餐廳前分店；地址與分店菜單連結取自公開店別點餐頁及地圖搜尋。" }),
  directoryStore({ id: "louisa-ncu", name: "路易莎咖啡中央大學門市", area: "campus", category: "咖啡／輕食", categoryGroup: "drink", address: "桃園市中壢區中大路300號人文社會科學大樓一樓113室", latitude: 24.968, longitude: 121.1906, mapUrl: "https://www.google.com/maps/search/?api=1&query=%E8%B7%AF%E6%98%93%E8%8E%8E%E4%B8%AD%E5%A4%AE%E5%A4%A7%E5%AD%B8%E9%96%80%E5%B8%82%20%E4%B8%AD%E5%A4%A7%E8%B7%AF300%E8%99%9F", sourceUrl: NIDIN_MENUS["louisa-ncu"].source, menuSourceUrl: NIDIN_MENUS["louisa-ncu"].source, menuUpdatedAt: NIDIN_MENUS["louisa-ncu"].updatedAt, menuVerified: true, items: NIDIN_MENUS["louisa-ncu"].items, description: "中央大學人文社會科學大樓門市；地址與分店菜單連結取自公開店別點餐頁及地圖搜尋。" }),
];

function cleanStoreText(value) {
  return String(value || "")
    .replace(/；?店名、地址(?:及|與)地圖連結取自公開(?:店別點餐頁及地圖搜尋|目錄)。?/g, "")
    .replace(/店家與菜單資訊取自公開來源。?/g, "")
    .replace(/公開外送菜單提供品項參考。?/g, "菜單品項供選餐參考。")
    .replace(/公開來源未提供可確認的現行品項價格。?/g, "菜單品項尚待整理。")
    .replace(/不同公開來源所列時段略有差異。?/g, "營業時間請以店家公告為準。")
    .replace(/時段取自公開目錄。?/g, "營業時間請以店家公告為準。")
    .replace(/Uber Eats 公開菜單參考價/g, "菜單價格參考")
    .replace(/Uber Eats 公開外送價參考/g, "菜單價格參考")
    .replace(/Uber Eats 公開外送價/g, "菜單價格參考")
    .replace(/平台參考價/g, "價格參考")
    .trim();
}

export const createSeedState = () => {
  const seed = ({
  currentUserId: null,
  config: {
    pickupPointName: "綜合大樓一樓服務台",
    pickupPointDescription: "靠近大門的服務台旁，取餐時請報訂單末三碼。",
    serviceHours: "每日 18:00–23:00",
    serviceOpen: true,
  },
  users: [
    { uid: "stu-001", displayName: "林同學", email: "lin.student@demo.edu.tw", studentStatus: "approved", verificationNote: "", verifiedBy: "admin-001", verifiedAt: "2026-11-28T09:00:00.000Z", createdAt: "2026-11-20T02:00:00.000Z" },
    { uid: "stu-002", displayName: "陳同學", email: "chen.student@demo.edu.tw", studentStatus: "approved", verificationNote: "", verifiedBy: "admin-001", verifiedAt: "2026-11-28T09:05:00.000Z", createdAt: "2026-11-22T04:00:00.000Z" },
    { uid: "stu-pending", displayName: "王同學", email: "wang.student@demo.edu.tw", studentStatus: "pending", verificationNote: "", verifiedBy: null, verifiedAt: null, createdAt: "2026-12-03T08:10:00.000Z" },
    { uid: "experience-buyer", displayName: "體驗消費者", email: "", studentStatus: "approved", isExperience: true, experienceRole: "buyer", createdAt: "2026-12-16T00:00:00.000Z" },
    { uid: "experience-runner", displayName: "體驗跑腿者", email: "", studentStatus: "approved", isExperience: true, experienceRole: "runner", createdAt: "2026-12-16T00:00:00.000Z" },
    { uid: "admin-001", displayName: "校園管理員", email: "admin@demo.edu.tw", studentStatus: "approved", verificationNote: "", verifiedBy: "admin-001", verifiedAt: "2026-11-01T08:00:00.000Z", createdAt: "2026-10-01T08:00:00.000Z", isAdmin: true },
  ],
  stores: [
    {
      id: "moon-kitchen", name: "東東生鮮手工大水餃", area: "night_market", category: "手工水餃／麵食", description: "中央大學宵夜街手工水餃店。店家與菜單資訊取自公開來源。", address: "桃園市中壢區五興路 333 號", latitude: 24.9650776, longitude: 121.1934445, hours: "每日 11:30–14:00、17:00–19:30", mapUrl: "https://maps.app.goo.gl/VGCKj1Kp4Ds6gHAn8", sourceUrl: "https://sites.google.com/view/ncufood/%E6%A0%A1%E5%A4%96/%E5%AE%B5%E5%A4%9C%E8%A1%97", menuSourceUrl: "https://www.ubereats.com/tw/store/%E6%9D%B1%E6%9D%B1%E7%94%9F%E9%AE%AE%E6%89%8B%E5%B7%A5%E5%A4%A7%E6%B0%B4%E9%A4%83/TV21WLKRR_WfUTjDRVMS3A", priceNote: "菜單價格為 Uber Eats 公開外送價參考，店內價格與供應狀況可能不同。", acceptingOrders: false, distanceKm: 0.4, isOpen: false, active: true,
      feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
      items: [
        { id: "dong-01", name: "韭菜水餃 10 顆", description: "Uber Eats 公開菜單參考價。", priceNtd: 85, available: true, tag: "平台參考價" },
        { id: "dong-02", name: "高麗菜水餃 10 顆", description: "Uber Eats 公開菜單參考價。", priceNtd: 85, available: true, tag: "平台參考價" },
        { id: "dong-03", name: "韭菜水餃 20 顆", description: "Uber Eats 公開菜單參考價。", priceNtd: 170, available: true, tag: "平台參考價" },
        { id: "dong-04", name: "炸醬麵（大碗）", description: "Uber Eats 公開菜單參考價。", priceNtd: 80, available: true, tag: "平台參考價" },
      ],
    },
    {
      id: "backgate-stew", name: "惡魔爆漿炸彈", area: "night_market", category: "炸蛋蔥油餅", description: "中央大學宵夜街小吃店；公開外送菜單提供品項參考。", address: "桃園市中壢區五興路 398 號", latitude: 24.9651356, longitude: 121.1936978, hours: "週一至週六 17:45–01:00（以店家公告為準）", mapUrl: "https://maps.app.goo.gl/weBbeshKURF4HrBC6", sourceUrl: "https://sites.google.com/view/ncufood/%E6%A0%A1%E5%A4%96/%E5%AE%B5%E5%A4%9C%E8%A1%97", menuSourceUrl: "https://www.ubereats.com/tw/store/%E6%83%A1%E9%AD%94%E7%82%B8%E8%9B%8B%E8%94%A5%E6%B2%B9%E9%A4%85/gLTTxPNSXcaj1VZ6xNaE2g", priceNote: "菜單價格為 Uber Eats 公開外送價參考，店內價格可能不同。", acceptingOrders: false, distanceKm: 0.8, isOpen: false, active: true,
      feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
      items: [
        { id: "devil-01", name: "原味炸蛋蔥油餅", description: "Uber Eats 公開菜單參考價。", priceNtd: 69, available: true, tag: "平台參考價" },
        { id: "devil-02", name: "起司煉乳炸蛋", description: "Uber Eats 公開菜單參考價。", priceNtd: 95, available: true, tag: "平台參考價" },
        { id: "devil-03", name: "豬排炸蛋", description: "Uber Eats 公開菜單參考價。", priceNtd: 119, available: true, tag: "平台參考價" },
        { id: "devil-04", name: "卡拉雞腿堡炸蛋", description: "Uber Eats 公開菜單參考價。", priceNtd: 140, available: true, tag: "平台參考價" },
      ],
    },
    {
      id: "alley-noodle", name: "388 飯麵食堂", area: "night_market", category: "飯麵食堂", description: "中央大學宵夜街飯麵店；公開來源未提供可確認的現行品項價格。", address: "桃園市中壢區五興路 345 號", latitude: 24.9653439, longitude: 121.1934318, hours: "每日 11:00–14:00、16:30–20:00", mapUrl: "https://maps.app.goo.gl/LS4LMium93UbqcQ88", sourceUrl: "https://sites.google.com/view/ncufood/%E6%A0%A1%E5%A4%96/%E5%AE%B5%E5%A4%9C%E8%A1%97", menuSearchUrl: "https://www.google.com/search?q=388%20%E9%A3%AF%E9%BA%B5%E9%A3%9F%E5%A0%82%20%E4%B8%AD%E5%A4%AE%E5%A4%A7%E5%AD%B8%20%E8%8F%9C%E5%96%AE", priceNote: "目前只列店家資訊，未列未能核實的菜單品項與價格。", acceptingOrders: false, distanceKm: 1.2, isOpen: false, active: true,
      feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
      items: [],
    },
    {
      id: "corner-tea", name: "Main 蛋（披薩、桌遊、餐酒館）", area: "night_market", category: "餐酒館／輕食", description: "中央大學宵夜街複合式餐廳；不同公開來源所列時段略有差異。", address: "桃園市中壢區五興路 416 號 2 樓", latitude: 24.9654664, longitude: 121.1937286, hours: "餐酒館資料列週一至週五 20:00–02:00；外帶時間請先向店家確認。", mapUrl: "https://maps.app.goo.gl/1QxLP5N3rBJVYDTWA", sourceUrl: "https://sites.google.com/view/ncufood/%E6%A0%A1%E5%A4%96/%E5%AE%B5%E5%A4%9C%E8%A1%97", menuSourceUrl: "https://www.instagram.com/main.egggg/", priceNote: "目前只列店家資訊，未列未能核實的菜單品項與價格。", acceptingOrders: false, distanceKm: 0.6, isOpen: false, active: true,
      feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
      items: [],
    },
    ...createNearbyStores(),
  ],
  orders: [
    {
      id: "order-demo-open", customerUid: "stu-002", runnerUid: null, storeId: "backgate-stew", status: "open",
      items: [{ itemId: "devil-03", name: "豬排炸蛋", unitPriceNtd: 119, quantity: 1 }],
      foodSubtotalNtd: 119, runnerFeeNtd: 30, tipNtd: 0, totalNtd: 149, paymentMode: "none", paymentStatus: "not_collected", experienceOnly: true,
      pickupPoint: { name: "綜合大樓一樓服務台", description: "靠近大門的服務台旁，取餐時請報訂單末三碼。" },
      note: "少辣，謝謝。", createdAt: "2026-12-04T10:20:00.000Z", updatedAt: "2026-12-04T10:20:00.000Z", events: [], reviewedBy: [], changeRequest: null,
    },
    {
      id: "order-demo-complete", customerUid: "stu-001", runnerUid: "stu-002", storeId: "moon-kitchen", status: "completed",
      items: [{ itemId: "dong-01", name: "韭菜水餃 10 顆", unitPriceNtd: 85, quantity: 1 }],
      foodSubtotalNtd: 85, runnerFeeNtd: 20, tipNtd: 10, totalNtd: 115, paymentMode: "none", paymentStatus: "not_collected", experienceOnly: true,
      pickupPoint: { name: "綜合大樓一樓服務台", description: "靠近大門的服務台旁，取餐時請報訂單末三碼。" },
      note: "不加辣。", createdAt: "2026-12-02T11:15:00.000Z", updatedAt: "2026-12-02T11:52:00.000Z", events: [], reviewedBy: [], changeRequest: null,
    },
  ],
  reviews: [],
  reports: [],
  });
  seed.stores = seed.stores.map((store) => ({
    ...store,
    ...(STORE_PHOTOS[store.id] || {}),
    description: cleanStoreText(store.description),
    priceNote: NEARBY_MENU_DATA[store.id]
      ? "網站整理的選餐參考價；實際供應與價格請以店家公告為準。"
      : store.menuVerified ? "菜單價格與供應請以店家公告為準。" : cleanStoreText(store.priceNote),
    items: ((store.items?.length ? store.items : NEARBY_MENU_DATA[store.id]) || []).map((item) => ({
      ...item,
      description: cleanStoreText(item.description),
      tag: cleanStoreText(item.tag),
      imageUrl: MENU_PHOTOS[item.id] || item.imageUrl || "",
    })),
  }));
  for (const store of seed.stores) {
    delete store.sourceUrl;
    delete store.menuSourceUrl;
    delete store.menuSearchUrl;
    delete store.menuUpdatedAt;
  }
  return seed;
};

export const formatNtd = (amount) => new Intl.NumberFormat("zh-TW", { style: "currency", currency: "TWD", maximumFractionDigits: 0 }).format(Number(amount || 0));
export const storeAreaLabel = (area) => ({ night_market: "宵夜街", back_gate: "後門商圈", campus: "校園內" }[area] || "中央大學周邊");
export const statusLabel = (status) => ({
  open: "待接單", accepted: "已接單", purchasing: "採買中", awaiting_buyer_approval: "待你確認變更",
  ready_for_pickup: "待取餐", completed: "已完成", cancellation_requested: "取消申請中", cancelled: "已取消", disputed: "處理中",
}[status] || status);
