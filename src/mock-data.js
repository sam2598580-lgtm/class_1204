export const STORAGE_KEY = "campus-runner-demo-v1";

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
      id: "moon-kitchen", name: "月亮食堂", area: "night_market", category: "熱食便當", description: "現炒主食與暖胃湯品，晚間營業。", distanceKm: 0.4, isOpen: true, active: true,
      feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
      items: [
        { id: "moon-01", name: "香煎雞腿飯", description: "炙煎雞腿、季節時蔬與白飯。", priceNtd: 115, available: true, tag: "人氣" },
        { id: "moon-02", name: "番茄牛肉燴飯", description: "微酸番茄醬汁，份量剛好。", priceNtd: 125, available: true, tag: "暖心" },
        { id: "moon-03", name: "蒜香時蔬", description: "每日新鮮蔬菜，清爽不膩。", priceNtd: 55, available: true, tag: "蔬食" },
        { id: "moon-04", name: "紫菜蛋花湯", description: "清爽熱湯一碗。", priceNtd: 35, available: true, tag: "" },
      ],
    },
    {
      id: "backgate-stew", name: "後門滷味研究所", area: "back_gate", category: "滷味小食", description: "自選滷味、當日熬煮湯底。", distanceKm: 0.8, isOpen: true, active: true,
      feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
      items: [
        { id: "stew-01", name: "招牌綜合滷味", description: "豆干、甜不辣、米血與青菜。", priceNtd: 85, available: true, tag: "招牌" },
        { id: "stew-02", name: "麻辣鴨血", description: "香麻微辣，可選辣度。", priceNtd: 65, available: true, tag: "微辣" },
        { id: "stew-03", name: "手作米血糕", description: "軟糯入味，單點一份。", priceNtd: 30, available: true, tag: "" },
        { id: "stew-04", name: "冬瓜檸檬", description: "清爽解膩，固定甜度。", priceNtd: 40, available: true, tag: "冷飲" },
      ],
    },
    {
      id: "alley-noodle", name: "巷口一碗麵", area: "night_market", category: "麵食湯品", description: "簡單一碗熱麵，夜晚也能好好吃飯。", distanceKm: 1.2, isOpen: true, active: true,
      feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
      items: [
        { id: "noodle-01", name: "紅燒牛肉麵", description: "慢燉牛腱與清燉湯頭。", priceNtd: 150, available: true, tag: "人氣" },
        { id: "noodle-02", name: "麻醬乾麵", description: "手調麻醬，香濃順口。", priceNtd: 75, available: true, tag: "" },
        { id: "noodle-03", name: "燙青菜", description: "當季時蔬。", priceNtd: 45, available: true, tag: "蔬食" },
      ],
    },
    {
      id: "corner-tea", name: "晚風茶屋", area: "back_gate", category: "飲品甜點", description: "茶香與微甜點心，回宿舍前剛剛好。", distanceKm: 0.6, isOpen: false, active: true,
      feeBands: [{ maxKm: 0.5, feeNtd: 20 }, { maxKm: 1, feeNtd: 30 }, { maxKm: 1.5, feeNtd: 40 }, { maxKm: 99, feeNtd: 50 }],
      items: [
        { id: "tea-01", name: "桂花烏龍", description: "淡雅桂花香，無糖也順口。", priceNtd: 55, available: true, tag: "" },
        { id: "tea-02", name: "黑糖粉粿鮮奶", description: "每日熬煮黑糖與粉粿。", priceNtd: 70, available: true, tag: "人氣" },
      ],
    },
  ],
  orders: [
    {
      id: "order-demo-open", customerUid: "stu-002", runnerUid: null, storeId: "backgate-stew", status: "open",
      items: [{ itemId: "stew-01", name: "招牌綜合滷味", unitPriceNtd: 85, quantity: 1 }],
      foodSubtotalNtd: 85, runnerFeeNtd: 30, tipNtd: 0, totalNtd: 115, paymentMode: "demo", paymentStatus: "simulated_success",
      pickupPoint: { name: "綜合大樓一樓服務台", description: "靠近大門的服務台旁，取餐時請報訂單末三碼。" },
      note: "少辣，謝謝。", createdAt: "2026-12-04T10:20:00.000Z", updatedAt: "2026-12-04T10:20:00.000Z", events: [], reviewedBy: [], changeRequest: null,
    },
    {
      id: "order-demo-complete", customerUid: "stu-001", runnerUid: "stu-002", storeId: "moon-kitchen", status: "completed",
      items: [{ itemId: "moon-01", name: "香煎雞腿飯", unitPriceNtd: 115, quantity: 1 }],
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
