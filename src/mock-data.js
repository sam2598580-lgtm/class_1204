export const STORAGE_KEY = "campus-runner-demo-v2";

export const createSeedState = () => ({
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
    { uid: "admin-001", displayName: "校園管理員", email: "admin@demo.edu.tw", studentStatus: "approved", verificationNote: "", verifiedBy: "admin-001", verifiedAt: "2026-11-01T08:00:00.000Z", createdAt: "2026-10-01T08:00:00.000Z", isAdmin: true },
  ],
  stores: [
    {
      id: "moon-kitchen", name: "東東生鮮手工大水餃", area: "night_market", category: "手工水餃／麵食", description: "中央大學宵夜街手工水餃店。店家與菜單資訊取自公開來源。", address: "桃園市中壢區五興路 333 號", hours: "每日 11:30–14:00、17:00–19:30", mapUrl: "https://maps.app.goo.gl/VGCKj1Kp4Ds6gHAn8", sourceUrl: "https://sites.google.com/view/ncufood/%E6%A0%A1%E5%A4%96/%E5%AE%B5%E5%A4%9C%E8%A1%97", menuSourceUrl: "https://www.ubereats.com/tw/store/%E6%9D%B1%E6%9D%B1%E7%94%9F%E9%AE%AE%E6%89%8B%E5%B7%A5%E5%A4%A7%E6%B0%B4%E9%A4%83/TV21WLKRR_WfUTjDRVMS3A", priceNote: "菜單價格為 Uber Eats 公開外送價參考，店內價格與供應狀況可能不同。", acceptingOrders: false, distanceKm: 0.4, isOpen: false, active: true,
      feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
      items: [
        { id: "dong-01", name: "韭菜水餃 10 顆", description: "Uber Eats 公開菜單參考價。", priceNtd: 85, available: true, tag: "平台參考價" },
        { id: "dong-02", name: "高麗菜水餃 10 顆", description: "Uber Eats 公開菜單參考價。", priceNtd: 85, available: true, tag: "平台參考價" },
        { id: "dong-03", name: "韭菜水餃 20 顆", description: "Uber Eats 公開菜單參考價。", priceNtd: 170, available: true, tag: "平台參考價" },
        { id: "dong-04", name: "炸醬麵（大碗）", description: "Uber Eats 公開菜單參考價。", priceNtd: 80, available: true, tag: "平台參考價" },
      ],
    },
    {
      id: "backgate-stew", name: "惡魔爆漿炸彈", area: "night_market", category: "炸蛋蔥油餅", description: "中央大學宵夜街小吃店；公開外送菜單提供品項參考。", address: "桃園市中壢區五興路 398 號", hours: "週一至週六 17:45–01:00（以店家公告為準）", mapUrl: "https://maps.app.goo.gl/weBbeshKURF4HrBC6", sourceUrl: "https://sites.google.com/view/ncufood/%E6%A0%A1%E5%A4%96/%E5%AE%B5%E5%A4%9C%E8%A1%97", menuSourceUrl: "https://www.ubereats.com/tw/store/%E6%83%A1%E9%AD%94%E7%82%B8%E8%9B%8B%E8%94%A5%E6%B2%B9%E9%A4%85/gLTTxPNSXcaj1VZ6xNaE2g", priceNote: "菜單價格為 Uber Eats 公開外送價參考，店內價格可能不同。", acceptingOrders: false, distanceKm: 0.8, isOpen: false, active: true,
      feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
      items: [
        { id: "devil-01", name: "原味炸蛋蔥油餅", description: "Uber Eats 公開菜單參考價。", priceNtd: 69, available: true, tag: "平台參考價" },
        { id: "devil-02", name: "起司煉乳炸蛋", description: "Uber Eats 公開菜單參考價。", priceNtd: 95, available: true, tag: "平台參考價" },
        { id: "devil-03", name: "豬排炸蛋", description: "Uber Eats 公開菜單參考價。", priceNtd: 119, available: true, tag: "平台參考價" },
        { id: "devil-04", name: "卡拉雞腿堡炸蛋", description: "Uber Eats 公開菜單參考價。", priceNtd: 140, available: true, tag: "平台參考價" },
      ],
    },
    {
      id: "alley-noodle", name: "388 飯麵食堂", area: "night_market", category: "飯麵食堂", description: "中央大學宵夜街飯麵店；公開來源未提供可確認的現行品項價格。", address: "桃園市中壢區五興路 345 號", hours: "每日 11:00–14:00、16:30–20:00", mapUrl: "https://maps.app.goo.gl/LS4LMium93UbqcQ88", sourceUrl: "https://sites.google.com/view/ncufood/%E6%A0%A1%E5%A4%96/%E5%AE%B5%E5%A4%9C%E8%A1%97", priceNote: "目前只列店家資訊，未列未能核實的菜單品項與價格。", acceptingOrders: false, distanceKm: 1.2, isOpen: false, active: true,
      feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
      items: [],
    },
    {
      id: "corner-tea", name: "Main 蛋（披薩、桌遊、餐酒館）", area: "night_market", category: "餐酒館／輕食", description: "中央大學宵夜街複合式餐廳；不同公開來源所列時段略有差異。", address: "桃園市中壢區五興路 416 號 2 樓", hours: "餐酒館資料列週一至週五 20:00–02:00；外帶時間請先向店家確認。", mapUrl: "https://maps.app.goo.gl/1QxLP5N3rBJVYDTWA", sourceUrl: "https://sites.google.com/view/ncufood/%E6%A0%A1%E5%A4%96/%E5%AE%B5%E5%A4%9C%E8%A1%97", menuSourceUrl: "https://www.instagram.com/main.egggg/", priceNote: "目前只列店家資訊，未列未能核實的菜單品項與價格。", acceptingOrders: false, distanceKm: 0.6, isOpen: false, active: true,
      feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
      items: [],
    },
  ],
  orders: [
    {
      id: "order-demo-open", customerUid: "stu-002", runnerUid: null, storeId: "backgate-stew", status: "open",
      items: [{ itemId: "devil-03", name: "豬排炸蛋", unitPriceNtd: 119, quantity: 1 }],
      foodSubtotalNtd: 85, runnerFeeNtd: 30, tipNtd: 0, totalNtd: 115, paymentMode: "demo", paymentStatus: "simulated_success",
      pickupPoint: { name: "綜合大樓一樓服務台", description: "靠近大門的服務台旁，取餐時請報訂單末三碼。" },
      note: "少辣，謝謝。", createdAt: "2026-12-04T10:20:00.000Z", updatedAt: "2026-12-04T10:20:00.000Z", events: [], reviewedBy: [], changeRequest: null,
    },
    {
      id: "order-demo-complete", customerUid: "stu-001", runnerUid: "stu-002", storeId: "moon-kitchen", status: "completed",
      items: [{ itemId: "dong-01", name: "韭菜水餃 10 顆", unitPriceNtd: 85, quantity: 1 }],
      foodSubtotalNtd: 115, runnerFeeNtd: 20, tipNtd: 10, totalNtd: 145, paymentMode: "demo", paymentStatus: "simulated_success",
      pickupPoint: { name: "綜合大樓一樓服務台", description: "靠近大門的服務台旁，取餐時請報訂單末三碼。" },
      note: "不加辣。", createdAt: "2026-12-02T11:15:00.000Z", updatedAt: "2026-12-02T11:52:00.000Z", events: [], reviewedBy: [], changeRequest: null,
    },
  ],
  reviews: [],
  reports: [],
});

export const formatNtd = (amount) => new Intl.NumberFormat("zh-TW", { style: "currency", currency: "TWD", maximumFractionDigits: 0 }).format(Number(amount || 0));
export const storeAreaLabel = (area) => area === "night_market" ? "宵夜街" : "後門商圈";
export const statusLabel = (status) => ({
  open: "待接單", accepted: "已接單", purchasing: "採買中", awaiting_buyer_approval: "待你確認變更",
  ready_for_pickup: "待取餐", completed: "已完成", cancellation_requested: "取消申請中", cancelled: "已取消", disputed: "處理中",
}[status] || status);
