/** Ghi chú tệp: mã nguồn cho src/lib/types.ts; mô tả trách nhiệm chính của module. */
// ==================== COMMON ====================
export interface ApiResponse<T = unknown> {
  success?: boolean;
  message?: string;
  data?: T;
  error?: string;
}

// ==================== 1. WALLET, PLANS & TOPUPS ====================
export interface UserProfile {
  id?: string;
  username?: string;
  email?: string;
  balance: number;
  daily_limit?: number;
  used_today?: number;
  api_status: "active" | "suspended" | "limited" | string;
  role?: string;
}

export interface Plan {
  id: string;
  name: string;
  description?: string;
  price: number;
  duration_days?: number;
  bonus?: string;
  is_active?: boolean;
}

export interface WalletTransaction {
  id: string;
  code?: string;
  type: "topup" | "order" | "refund" | "adjust" | string;
  amount: number;
  balance_after?: number;
  description: string;
  status?: "paid" | "pending" | "cancelled" | "completed" | string;
  created_at: string;
}

export interface TopupRequest {
  amount: number;
}

export interface TopupInfo {
  code: string;
  amount: number;
  status: "pending" | "paid" | "cancelled" | "expired";
  bank_name?: string;
  account_number: string;
  account_name?: string;
  transfer_content: string;
  qr_png_base64: string;
  created_at?: string;
  expires_at?: string;
}

// ==================== 2. LOOKUP, ORDERS, TRIALS & DNS ====================
export interface LookupResult {
  username: string;
  uid?: string;
  display_name?: string;
  avatar_url?: string;
  current_plan?: string;
  is_gold?: boolean;
  expires_at?: string | null;
  managed_by_me?: boolean;
}

export interface CreateOrderRequest {
  username: string;
  plan_id: string;
}

export interface Order {
  code: string;
  username: string;
  plan_id: string;
  plan_name?: string;
  amount: number;
  status: "completed" | "activating" | "pending" | "failed" | "refunded" | string;
  message?: string;
  created_at: string;
  updated_at?: string;
}

export interface TrialRequest {
  username: string;
}

export interface DnsInfo {
  username: string;
  dns_url: string;
  mobileconfig_base64?: string;
  rotated_at?: string;
}

// ==================== 3. PINNED NOTE & NOTES ====================
export interface PinnedNote {
  text: string;
  theme: string;
  snow: boolean;
  updated_at?: string;
}

export interface PinnedNoteRequest {
  text: string;
  theme: string;
  snow: boolean;
}

export interface NoteItem {
  id: string;
  text: string;
  theme: string;
  snow: boolean;
  created_at?: string;
}

export interface NoteRequest {
  text: string;
  theme: string;
  snow: boolean;
}

// ==================== 4. PHOTOBOOTH FRAMES ====================
export interface PhotoboothFrame {
  id: string;
  name: string;
  shots: 1 | 2 | 3 | 4;
  image_url?: string;
  preview_url?: string;
  created_at?: string;
}

// ==================== 5. CLOUDFLARE AI KEY ====================
export interface AiKeyInfo {
  has_key: boolean;
  account_id_masked?: string;
  token_masked?: string;
  is_alive?: boolean;
  daily_used?: number;
  daily_limit?: number;
  last_checked_at?: string;
}

export interface AiKeyRequest {
  account_id?: string;
  token?: string;
  raw?: string;
}

export interface AiKeyTestResult {
  alive: boolean;
  used_today: number;
  limit_today?: number;
  message?: string;
}

// ==================== 6. PREFERENCES & GOLD-SINCE ====================
export type WidgetMode = "auto" | "love" | "birthday" | "tet" | "custom" | "holiday";
export type WidgetTheme = "auto" | "rose" | "dark" | "neon" | "royal" | "ocean";
export type StreakStyle = "hourglass_spinning" | "hourglass" | "flame";

export interface UserPreferences {
  gold_since?: string;
  birthday?: string;
  birthday_name?: string;
  love_date?: string;
  love_partner?: string;
  custom_event_date?: string;
  custom_event_title?: string;
  tet_countdown?: boolean;
  widget_mode?: WidgetMode;
  widget_theme?: WidgetTheme;
  reaction_preset?: string;
  count_preset?: "default" | "fast" | "royal" | "love" | "cute";
  streak_style?: StreakStyle;
}

export interface AccountDetail {
  username: string;
  display_name?: string;
  avatar_url?: string;
  plan_name?: string;
  is_active: boolean;
  expires_at?: string | null;
  dns?: DnsInfo;
  pinned_note?: PinnedNote | null;
  notes?: NoteItem[];
  frames?: PhotoboothFrame[];
  ai_key?: AiKeyInfo | null;
  preferences?: UserPreferences;
}

export interface AccountsListResponse {
  items: AccountDetail[];
  total: number;
  page: number;
  limit: number;
}

// ==================== 7. FUN & XP ====================
export interface FunStats {
  xp: number;
  streak: number;
  checked_in_today: boolean;
  can_restore_streak?: boolean;
  redeem_cost?: number;
}

export interface FunQuiz {
  id: string;
  question: string;
  options: string[];
  answered?: boolean;
}

export interface FunQuizAnswerResponse {
  correct: boolean;
  xp_earned: number;
  total_xp: number;
  message?: string;
}
