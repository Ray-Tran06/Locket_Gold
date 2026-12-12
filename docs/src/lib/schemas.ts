/** Ghi chú tệp: mã nguồn cho src/lib/schemas.ts; mô tả trách nhiệm chính của module. */
import { z } from "zod";

const ddmmyyyyRegex = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/(19[7-9]\d|20\d\d|2100)$/;

export const optionalDateSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || ddmmyyyyRegex.test(val), {
    message: "Ngày phải đúng định dạng DD/MM/YYYY (năm 1970–2100)",
  })
  .optional();/** Ghi chú: hàm countEmojis thực thi một nhiệm vụ logic riêng biệt trong module. */


function countEmojis(str: string): number {
  const segmenter = new Intl.Segmenter("vi", { granularity: "grapheme" });
  const tokens = str.trim().split(/\s+/).filter(Boolean);
  if (tokens.length > 1) return tokens.length;
  return Array.from(segmenter.segment(str.trim())).length;
}

export const topupSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: "Vui lòng nhập số tiền hợp lệ" })
    .min(10000, "Số tiền nạp tối thiểu là 10.000 ₫")
    .max(50000000, "Số tiền nạp tối đa 50.000.000 ₫"),
});

export const orderSchema = z.object({
  username: z.string().trim().min(2, "Vui lòng nhập username Locket hợp lệ"),
  plan_id: z.string().min(1, "Vui lòng chọn gói cước"),
});

export const noteSchema = z.object({
  text: z.string().trim().min(1, "Nội dung ghi chú không được để trống").max(120, "Tối đa 120 ký tự"),
  theme: z.string().min(1, "Chọn màu nền"),
  snow: z.boolean().default(false),
});

export const aiKeySchema = z
  .object({
    mode: z.enum(["pair", "raw"]),
    account_id: z.string().trim().optional(),
    token: z.string().trim().optional(),
    raw: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.mode === "pair") {
      if (!data.account_id) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Nhập Account ID", path: ["account_id"] });
      }
      if (!data.token) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Nhập API Token", path: ["token"] });
      }
    } else if (!data.raw) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Nhập chuỗi id token", path: ["raw"] });
    }
  });

const BUILTIN_REACTIONS = ["default", "love", "genz", "cute", "vip", "tet"];

export const preferencesSchema = z.object({
  gold_since: optionalDateSchema,
  birthday: optionalDateSchema,
  birthday_name: z.string().max(50, "Tối đa 50 ký tự").optional(),
  love_date: optionalDateSchema,
  love_partner: z.string().max(50, "Tối đa 50 ký tự").optional(),
  custom_event_date: optionalDateSchema,
  custom_event_title: z.string().max(60, "Tối đa 60 ký tự").optional(),
  tet_countdown: z.boolean().default(false),
  widget_mode: z.enum(["auto", "love", "birthday", "tet", "custom", "holiday"]).default("auto"),
  widget_theme: z.enum(["auto", "rose", "dark", "neon", "royal", "ocean"]).default("auto"),
  reaction_preset: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val || BUILTIN_REACTIONS.includes(val)) return true;
        const count = countEmojis(val);
        return count >= 4 && count <= 6;
      },
      { message: "Chọn preset có sẵn hoặc nhập từ 4 đến 6 emoji riêng" }
    )
    .optional(),
  count_preset: z.enum(["default", "fast", "royal", "love", "cute"]).default("default"),
  streak_style: z.enum(["hourglass_spinning", "hourglass", "flame"]).default("hourglass_spinning"),
});
