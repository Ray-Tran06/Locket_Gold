/** Ghi chú tệp: mã nguồn cho src/lib/server/payment-plan-config.ts; mô tả trách nhiệm chính của module. */
export const WEBSITE_PAYMENT_PLANS = {
  year: { amount: 59_000 },
  vv: { amount: 150_000 },
} as const;

export type WebsitePlanId = keyof typeof WEBSITE_PAYMENT_PLANS;/** Ghi chú: hàm isWebsitePlanId thực thi một nhiệm vụ logic riêng biệt trong module. */


export function isWebsitePlanId(value: unknown): value is WebsitePlanId {
  return typeof value === "string" && value in WEBSITE_PAYMENT_PLANS;
}
