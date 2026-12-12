/** Ghi chú tệp: mã nguồn cho src/lib/storefront-plans.ts; mô tả trách nhiệm chính của module. */
import type { Plan } from "@/lib/types";

export interface StorefrontPlan {
  id: string;
  apiPlanId?: string;
  duration: string;
  durationDays?: number;
  title: string;
  price: number;
  priceLabel?: string;
  featured?: boolean;
  isTrial?: boolean;
  features: string[];
}

export const STOREFRONT_PLANS: StorefrontPlan[] = [
  {
    id: "trial",
    duration: "1 ngày",
    title: "Gói trải nghiệm",
    price: 0,
    priceLabel: "Miễn phí",
    isTrial: true,
    features: [
      "Mở khóa toàn bộ tính năng Gold 24 giờ",
      "Quay video dài và đăng ảnh từ thư viện",
      "Khung Photobooth miễn phí",
      "Nhận link DNS ngay khi gói được kích hoạt",
    ],
  },
  {
    id: "pro-ios",
    apiPlanId: "year",
    duration: "1 năm",
    durationDays: 365,
    title: "Locket Gold Pro iOS",
    price: 59_000,
    featured: true,
    features: [
      "Mở khóa Locket Gold",
      "Không quảng cáo",
      "Tải ảnh từ thư viện",
      "Quay video Lockets 30 giây",
      "Mở khóa Photobooth",
      "Xem người đã xem Lockets",
      "Thay đổi biểu tượng Locket",
      "Bảo hành 1 năm",
      "YouTube Premium: không quảng cáo và phát nền",
    ],
  },
  {
    id: "forever-ios",
    apiPlanId: "vv",
    duration: "Vĩnh viễn",
    title: "Locket Gold Forever iOS",
    price: 150_000,
    features: [
      "Mở khóa Locket Gold",
      "Không quảng cáo",
      "Tải ảnh từ thư viện",
      "Quay video Lockets 30 giây",
      "Mở khóa Photobooth",
      "Xem người đã xem Lockets",
      "Thay đổi biểu tượng Locket",
      "Mở rộng giới hạn bạn bè",
      "Huy hiệu Locket Gold",
      "YouTube Premium: không quảng cáo và phát nền",
    ],
  },
];/** Ghi chú: tải hoặc truy vấn dữ liệu cho getMatchingApiPlan. */


export function getMatchingApiPlan(
  storefrontPlan: StorefrontPlan,
  apiPlans?: Plan[]
): Plan | undefined {
  if (storefrontPlan.isTrial) return undefined;

  if (storefrontPlan.apiPlanId) {
    return apiPlans?.find((plan) => plan.id === storefrontPlan.apiPlanId);
  }

  return apiPlans?.find(
    (plan) =>
      plan.price === storefrontPlan.price &&
      (storefrontPlan.durationDays === undefined ||
        plan.duration_days === storefrontPlan.durationDays)
  );
}/** Ghi chú: hàm isStorefrontCatalogSynced thực thi một nhiệm vụ logic riêng biệt trong module. */


export function isStorefrontCatalogSynced(apiPlans?: Plan[]): boolean {
  const paidPlans = STOREFRONT_PLANS.filter((plan) => !plan.isTrial);

  return Boolean(
    apiPlans?.length &&
      paidPlans.every((plan) => getMatchingApiPlan(plan, apiPlans))
  );
}
