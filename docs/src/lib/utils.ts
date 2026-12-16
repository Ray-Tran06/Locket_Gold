/** Ghi chú tệp: mã nguồn cho src/lib/utils.ts; mô tả trách nhiệm chính của module. */
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";/** Ghi chú: hàm cn thực thi một nhiệm vụ logic riêng biệt trong module. */


export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}/** Ghi chú: xử lý và chuẩn hóa dữ liệu trong formatVND. */


export function formatVND(amount?: number | null): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return "0 ₫";
  return `${new Intl.NumberFormat("vi-VN").format(amount)} ₫`;
}/** Ghi chú: xử lý và chuẩn hóa dữ liệu trong formatDateVN. */


export function formatDateVN(dateStr?: string | null): string {
  if (!dateStr) return "—";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) return dateStr;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function getLookupPlanStatus(account: {
  is_gold?: boolean;
  current_plan?: string;
  expires_at?: string | null;
}) {
  const plan = account.current_plan?.trim();
  const meaningfulPlan = plan && !["free", "none", "null"].includes(plan.toLowerCase());
  const expiry = account.expires_at ? new Date(account.expires_at) : null;
  const isExpired = Boolean(expiry && !Number.isNaN(expiry.getTime()) && expiry.getTime() < Date.now());

  if (account.is_gold === true) {
    return {
      kind: "active" as const,
      label: meaningfulPlan ? `Đã đăng ký: ${plan}` : "Đã đăng ký gói Gold",
      detail: account.expires_at ? `Đang hoạt động · HSD ${formatDateVN(account.expires_at)}` : "Gói Gold đang hoạt động.",
    };
  }
  if (account.is_gold === false && isExpired) {
    return {
      kind: "expired" as const,
      label: "Gói đã hết hạn",
      detail: `${meaningfulPlan ? `Gói gần nhất: ${plan} · ` : ""}Hết hạn ${formatDateVN(account.expires_at)}`,
    };
  }
  if (account.is_gold === false) {
    return {
      kind: "inactive" as const,
      label: "Chưa có gói Gold đang hoạt động",
      detail: meaningfulPlan ? `Gói gần nhất: ${plan}. Hiện không có gói Gold hiệu lực.` : "Tài khoản hiện chưa có gói Gold hiệu lực.",
    };
  }
  return {
    kind: "unknown" as const,
    label: "Chưa xác định trạng thái gói",
    detail: "",
  };
}

export const NOTE_GRADIENTS: { id: string; label: string; css: string }[] = [
  { id: "random", label: "Ngẫu nhiên (Random)", css: "linear-gradient(135deg, #f59e0b, #ec4899, #8b5cf6)" },
  { id: "sunset", label: "Hoàng hôn", css: "linear-gradient(135deg, #ff512f, #dd2476)" },
  { id: "ocean", label: "Đại dương", css: "linear-gradient(135deg, #2193b0, #6dd5ed)" },
  { id: "forest", label: "Rừng xanh", css: "linear-gradient(135deg, #11998e, #38ef7d)" },
  { id: "royal", label: "Hoàng gia", css: "linear-gradient(135deg, #141e30, #243b55)" },
  { id: "rose", label: "Hồng phấn", css: "linear-gradient(135deg, #ee9ca7, #ffdde1)" },
  { id: "midnight", label: "Nửa đêm", css: "linear-gradient(135deg, #232526, #414345)" },
  { id: "gold", label: "Locket Gold", css: "linear-gradient(135deg, #f7971e, #ffd200)" },
  { id: "lavender", label: "Oải hương", css: "linear-gradient(135deg, #834d9b, #d04ed6)" },
  { id: "mint", label: "Bạc hà", css: "linear-gradient(135deg, #00b09b, #96c93d)" },
  { id: "peach", label: "Trái đào", css: "linear-gradient(135deg, #ed4264, #ffedbc)" },
  { id: "cherry", label: "Anh đào", css: "linear-gradient(135deg, #eb3349, #f45c43)" },
  { id: "sky", label: "Bầu trời", css: "linear-gradient(135deg, #56ccf2, #2f80ed)" },
  { id: "aurora", label: "Cực quang", css: "linear-gradient(135deg, #00c6ff, #0072ff)" },
  { id: "ember", label: "Than hồng", css: "linear-gradient(135deg, #f12711, #f5af19)" },
  { id: "coffee", label: "Cà phê", css: "linear-gradient(135deg, #603813, #b29f94)" },
  { id: "neon", label: "Neon", css: "linear-gradient(135deg, #b721ff, #21d4fd)" },
  { id: "pastel", label: "Pastel", css: "linear-gradient(135deg, #a18cd1, #fbc2eb)" },
  { id: "berry", label: "Quả mọng", css: "linear-gradient(135deg, #8e2de2, #4a00e0)" },
  { id: "cyber", label: "Cyberpunk", css: "linear-gradient(135deg, #ff0099, #493240)" },
  { id: "autumn", label: "Mùa thu", css: "linear-gradient(135deg, #dad299, #b0dab9)" },
  { id: "winter", label: "Mùa đông", css: "linear-gradient(135deg, #e6dada, #274046)" },
  { id: "spring", label: "Mùa xuân", css: "linear-gradient(135deg, #ff9a9e, #fecfef)" },
  { id: "summer", label: "Mùa hè", css: "linear-gradient(135deg, #f6d365, #fda085)" },
];/** Ghi chú: tải hoặc truy vấn dữ liệu cho getGradientCss. */


export function getGradientCss(themeId?: string): string {
  return NOTE_GRADIENTS.find((g) => g.id === themeId)?.css || NOTE_GRADIENTS[0].css;
}
