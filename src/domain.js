export const ORDER_TRANSITIONS = {
  open: ["accepted", "cancelled"],
  accepted: ["purchasing", "cancellation_requested"],
  purchasing: ["ready_for_pickup", "awaiting_buyer_approval", "cancellation_requested"],
  awaiting_buyer_approval: ["purchasing", "cancellation_requested"],
  ready_for_pickup: ["completed", "disputed"],
  cancellation_requested: ["cancelled", "accepted", "purchasing", "ready_for_pickup"],
  disputed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export function calculateFoodSubtotal(items) {
  return (items || []).reduce((sum, item) => {
    const price = Number(item.unitPriceNtd);
    const quantity = Number(item.quantity);
    if (!Number.isFinite(price) || price < 0 || !Number.isInteger(quantity) || quantity < 1) {
      throw new Error("餐點價格或數量無效");
    }
    return sum + price * quantity;
  }, 0);
}

export function calculateTotal({ foodSubtotalNtd = 0, runnerFeeNtd = 0, tipNtd = 0 }) {
  const parts = [foodSubtotalNtd, runnerFeeNtd, tipNtd].map(Number);
  if (parts.some((value) => !Number.isFinite(value) || value < 0)) throw new Error("金額不可小於 0");
  return parts.reduce((sum, value) => sum + Math.round(value), 0);
}

export function feeForDistance(feeBands, distanceKm) {
  const distance = Number(distanceKm);
  if (!Number.isFinite(distance) || distance < 0) throw new Error("距離設定無效");
  const band = [...(feeBands || [])].sort((a, b) => Number(a.maxKm) - Number(b.maxKm)).find((item) => distance <= Number(item.maxKm));
  if (!band) throw new Error("店家尚未設定此距離的跑腿費");
  const fee = Number(band.feeNtd);
  if (!Number.isInteger(fee) || fee < 0) throw new Error("跑腿費設定無效");
  return fee;
}

export function canTransition(from, to) {
  return (ORDER_TRANSITIONS[from] || []).includes(to);
}

export function canReview(order, reviewerUid) {
  return order?.status === "completed"
    && [order.customerUid, order.runnerUid].includes(reviewerUid)
    && !(order.reviewedBy || []).includes(reviewerUid);
}

export function isApprovedStudent(user) {
  return Boolean(user && !user.isAdmin && user.studentStatus === "approved");
}

export function priceForCustomer(item, user) {
  const regularPriceNtd = Number(item?.priceNtd);
  if (!Number.isInteger(regularPriceNtd) || regularPriceNtd < 0) throw new Error("一般價格無效");
  const rawStudentPrice = item?.studentPriceNtd;
  const studentPriceNtd = rawStudentPrice === undefined || rawStudentPrice === null || rawStudentPrice === "" ? null : Number(rawStudentPrice);
  const hasStudentPrice = isApprovedStudent(user)
    && Number.isInteger(studentPriceNtd)
    && studentPriceNtd >= 0
    && studentPriceNtd < regularPriceNtd;
  const unitPriceNtd = hasStudentPrice ? studentPriceNtd : regularPriceNtd;
  return { unitPriceNtd, regularPriceNtd, studentDiscountNtd: regularPriceNtd - unitPriceNtd };
}
