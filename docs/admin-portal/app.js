const loginView = document.querySelector("#login-view");
const adminView = document.querySelector("#admin-view");
const notice = document.querySelector("#notice");
const paymentList = document.querySelector("#payments");
const paymentCount = document.querySelector("#payment-count");
const filter = document.querySelector("#status-filter");
const logoutButton = document.querySelector("#logout");
const loginButton = document.querySelector("#login-button");
const rejectDialog = document.querySelector("#reject-dialog");
const rejectForm = document.querySelector("#reject-form");
const rejectReason = document.querySelector("#reject-reason");
const rejectError = document.querySelector("#reject-error");
const rejectConfirmButton = document.querySelector(".reject-confirm");
const sectionElements = {
  dashboard: document.querySelector("#dashboard-view"),
  wallet: document.querySelector("#wallet-view"),
  payments: document.querySelector("#payments-view"),
  accounts: document.querySelector("#accounts-view"),
  detail: document.querySelector("#account-detail-view"),
  settings: document.querySelector("#settings-view"),
};
const accountList = document.querySelector("#accounts-list");
const accountPagination = document.querySelector("#accounts-pagination");
let refreshTimer;
let accountsPage = 1;
let accountsTotal = 0;
let walletPage = 1;
let activeTopup = null;
let selectedAccount = null;
let selectedUsername = "";
let selectedAccountTab = "dns";
let eventTargetId = "";
let eventTargetName = "";

const statusLabels = {
  pending: "Chờ xác nhận",
  approved: "Đã duyệt",
  processing: "Đang kích hoạt",
  completed: "Hoàn tất",
  failed: "Thất bại",
  rejected: "Đã từ chối",
  refunded: "Đã hoàn tiền",
};

const historyActionLabels = {
  created: "Tạo giao dịch",
  approved: "Admin duyệt",
  rejected: "Admin từ chối",
  retry_requested: "Admin yêu cầu thử lại",
  processing: "Bắt đầu xử lý",
  completed: "Hoàn tất",
  failed: "Xử lý thất bại",
  archived: "Đưa vào mục Đã xóa",
  deleted: "Admin xóa",
};

/** Hiển thị hoặc ẩn thông báo trạng thái trên giao diện. */
function showNotice(message, type) {
  notice.textContent = message;
  notice.className = `notice ${type}`;
  notice.hidden = !message;
}

/** Chuyển portal về trạng thái chưa đăng nhập và dừng các lần làm mới. */
function showLogin() {
  clearInterval(refreshTimer);
  loginView.hidden = false;
  adminView.hidden = true;
  logoutButton.hidden = true;
}

/** Chuyển giao diện sang khu vực quản trị sau khi xác thực thành công. */
function showDashboard() {
  loginView.hidden = true;
  adminView.hidden = false;
  logoutButton.hidden = false;
}

/** Gửi yêu cầu JSON tới máy chủ nội bộ và ném lỗi kèm mã HTTP nếu thất bại. */
async function requestJson(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    cache: "no-store",
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...options.headers,
    },
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Máy chủ trả về dữ liệu không hợp lệ.");
  }
  if (!response.ok) {
    const error = new Error(payload.message || "Yêu cầu không thành công.");
    error.status = response.status;
    throw error;
  }
  return payload;
}

/** Lấy dữ liệu thực tế khi phản hồi API được bọc trong thuộc tính data. */
function unwrapApiPayload(payload) {
  return payload && typeof payload === "object" && "data" in payload && payload.data !== undefined
    ? payload.data
    : payload;
}

/** Gửi yêu cầu proxy tới API đại lý với API Key lưu trong phiên trình duyệt. */
async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData) && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const response = await fetch(`/api/admin/proxy${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });
  if (response.status === 204) return undefined;
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();
  if (!response.ok) {
    const message = payload && typeof payload === "object"
      ? payload.message || payload.error || payload.detail
      : payload;
    throw new Error(message || `Yêu cầu thất bại (HTTP ${response.status}).`);
  }
  return unwrapApiPayload(payload);
}

/** Phân tích URL hiện tại để xác định khu vực quản trị đang hiển thị. */
function currentRoute() {
  const segments = window.location.pathname.split("/").filter(Boolean);
  if (segments[0] === "accounts" && segments[1]) {
    try {
      return { section: "detail", username: decodeURIComponent(segments[1]) };
    } catch {
      return { section: "accounts", username: "" };
    }
  }
  if (segments[0] === "dashboard") return { section: "dashboard", username: "" };
  if (segments[0] === "wallet") return { section: "wallet", username: "" };
  if (segments[0] === "accounts") return { section: "accounts", username: "" };
  if (segments[0] === "settings") return { section: "settings", username: "" };
  return { section: "payments", username: "" };
}

/** Cập nhật tab/section hiển thị và tải dữ liệu tương ứng với route hiện tại. */
function openRoute() {
  clearInterval(refreshTimer);
  const current = currentRoute();
  for (const [name, element] of Object.entries(sectionElements)) {
    element.hidden = name !== current.section;
  }
  for (const link of document.querySelectorAll("#admin-nav a")) {
    link.toggleAttribute("aria-current", link.dataset.view === current.section ||
      (current.section === "detail" && link.dataset.view === "accounts"));
    if (link.hasAttribute("aria-current")) link.setAttribute("aria-current", "page");
  }
  if (current.section === "payments") loadPayments();
  if (current.section === "dashboard") loadDashboard();
  if (current.section === "wallet") loadWallet();
  if (current.section === "accounts") loadAccounts();
  if (current.section === "detail") loadAccountDetail(current.username);
  if (current.section === "settings") showApiKeySettings();
}

/** Mã hóa dữ liệu trước khi đưa vào chuỗi HTML để ngăn chèn thẻ không mong muốn. */
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

/** Chuẩn hóa lỗi API thành chuỗi thông báo an toàn để hiển thị cho người dùng. */
function formatApiError(error) {
  return error instanceof Error ? error.message : "Không thể kết nối API.";
}

/** Tải số dư, gói cước và lịch sử ví để dựng các thẻ tổng quan và biểu đồ. */
async function loadDashboard() {
  const cards = document.querySelector("#dashboard-cards");
  cards.innerHTML = '<p class="muted">Đang tải dữ liệu tổng quan...</p>';
  try {
    const [profile, planPayload, historyPayload] = await Promise.all([
      apiRequest("/me"),
      apiRequest("/plans"),
      apiRequest("/wallet/history?limit=50"),
    ]);
    const plans = Array.isArray(planPayload)
      ? planPayload
      : planPayload.plans || planPayload.items || [];
    const history = Array.isArray(historyPayload)
      ? historyPayload
      : historyPayload.items || [];
    if (currentRoute().section !== "dashboard") return;

    cards.innerHTML = [
      ["Số dư ví", formatMoney(profile.balance)],
      ["Hạn mức hôm nay", profile.daily_limit
        ? `${formatMoney(profile.used_today || 0)} / ${formatMoney(profile.daily_limit)}`
        : "Không giới hạn"],
      ["Trạng thái API", profile.api_status || "Chưa kết nối"],
    ].map(([label, value]) => (
      `<article class="card"><p class="muted">${label}</p><p class="summary-value">${escapeHtml(value)}</p></article>`
    )).join("");

    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const prefix = date.toISOString().slice(0, 10);
      const total = history
        .filter((item) => item.created_at?.startsWith(prefix))
        .reduce((sum, item) => sum + Math.abs(Number(item.amount) || 0), 0);
      return {
        label: date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }),
        total,
      };
    });
    const maxTotal = Math.max(...days.map((day) => day.total), 1);
    document.querySelector("#dashboard-chart").innerHTML = days.map((day) => (
      `<div class="chart-column" title="${escapeHtml(formatMoney(day.total))}"><span>${escapeHtml(day.label)}</span><div class="chart-bar" style="height:${Math.max(3, day.total / maxTotal * 135)}px"></div></div>`
    )).join("");

    document.querySelector("#dashboard-plans").innerHTML = plans.length
      ? plans.map((plan) => `<div class="data-row"><strong>${escapeHtml(plan.name || plan.id)}</strong><p class="muted">${escapeHtml(plan.description || plan.bonus || "")}</p><p class="summary-value">${escapeHtml(formatMoney(plan.price ?? plan.amount))}</p></div>`).join("")
      : '<p class="muted">Không có gói dịch vụ.</p>';
    document.querySelector("#dashboard-history").innerHTML = history.length
      ? history.slice(0, 8).map((item) => `<div class="data-row"><strong>${escapeHtml(item.description || item.type || "Giao dịch")}</strong><p class="muted">${escapeHtml(formatDate(item.created_at))}</p><p>${escapeHtml(formatMoney(item.amount))}</p></div>`).join("")
      : '<p class="muted">Chưa có giao dịch.</p>';
  } catch (error) {
    cards.innerHTML = `<p class="error-text">${escapeHtml(formatApiError(error))}</p>`;
  }
}

/** Tải số dư và lịch sử nạp tiền trong portal quản trị. */
async function loadWallet() {
  const balance = document.querySelector("#wallet-balance");
  const history = document.querySelector("#wallet-history");
  balance.textContent = "Đang tải...";
  history.innerHTML = '<p class="muted">Đang tải lịch sử...</p>';

  try {
    const profile = await apiRequest("/me");
    if (currentRoute().section !== "wallet") return;
    balance.textContent = formatMoney(profile.balance);
  } catch (error) {
    balance.innerHTML = `<span class="error-text">${escapeHtml(formatApiError(error))}</span>`;
  }

  try {
    const payload = await apiRequest(`/wallet/history?limit=20&page=${walletPage}`);
    if (currentRoute().section !== "wallet") return;
    const items = Array.isArray(payload) ? payload : payload.items || [];
    history.innerHTML = items.length
      ? `<div class="table-wrap"><table><thead><tr><th>Mã GD</th><th>Nội dung</th><th>Số tiền</th><th>Trạng thái</th><th>Thời gian</th></tr></thead><tbody>${items.map((item) => {
        const amount = Number(item.amount) || 0;
        const status = item.status || "pending";
        const statusLabel = status === "paid" || status === "completed"
          ? "Đã thanh toán"
          : status === "cancelled" || status === "expired"
            ? "Đã hủy / Hết hạn"
            : "Chờ thanh toán";
        return `<tr><td>${escapeHtml(item.code || item.id || "")}</td><td>${escapeHtml(item.description || item.type || "Giao dịch")}</td><td>${amount >= 0 ? "+" : ""}${escapeHtml(formatMoney(amount))}</td><td>${escapeHtml(statusLabel)}</td><td>${escapeHtml(formatDate(item.created_at))}</td></tr>`;
      }).join("")}</tbody></table></div>`
      : '<p class="empty">Chưa có lịch sử giao dịch nào.</p>';
    document.querySelector("[data-action='wallet-prev']").disabled = walletPage <= 1;
    document.querySelector("[data-action='wallet-next']").disabled = items.length < 20;
  } catch (error) {
    history.innerHTML = `<p class="error-text">${escapeHtml(formatApiError(error))}</p>`;
  }

  renderTopupDetails(activeTopup);
}

/** Hiển thị QR và hướng dẫn chuyển khoản cho lệnh nạp đang được chọn. */
function renderTopupDetails(topup) {
  const details = document.querySelector("#topup-details");
  if (!topup) {
    details.className = "empty";
    details.textContent = "Tạo lệnh nạp hoặc nhập mã để xem hướng dẫn chuyển khoản.";
    return;
  }

  const code = String(topup.code || "");
  const statusLabel = topup.status === "paid" || topup.status === "completed"
    ? "Đã thanh toán"
    : topup.status === "cancelled" || topup.status === "expired"
      ? "Đã hủy / Hết hạn"
      : "Chờ thanh toán";
  const qrValue = typeof topup.qr_png_base64 === "string" ? topup.qr_png_base64 : "";
  const normalizedQr = qrValue.replace(/\s+/g, "");
  const qrSource = /^data:image\/png;base64,[A-Za-z0-9+/]*={0,2}$/i.test(normalizedQr)
    ? normalizedQr
    : /^[A-Za-z0-9+/]*={0,2}$/.test(normalizedQr) && normalizedQr
      ? `data:image/png;base64,${normalizedQr}`
      : "";
  details.className = "topup-detail";
  details.innerHTML = `
    <p><span class="badge">${escapeHtml(statusLabel)}</span></p>
    ${qrSource ? `<img class="topup-qr" src="${escapeHtml(qrSource)}" alt="Mã VietQR">` : ""}
    <div class="data-row"><strong>Số tiền</strong><span>${escapeHtml(formatMoney(topup.amount))}</span></div>
    ${topup.bank_name ? `<div class="data-row"><strong>Ngân hàng</strong><span>${escapeHtml(topup.bank_name)}</span></div>` : ""}
    ${topup.account_name ? `<div class="data-row"><strong>Chủ tài khoản</strong><span>${escapeHtml(topup.account_name)}</span></div>` : ""}
    <div class="data-row"><strong>Số tài khoản</strong><span>${escapeHtml(topup.account_number || "")}</span></div>
    <div class="data-row"><strong>Nội dung chuyển khoản</strong><strong>${escapeHtml(topup.transfer_content || code)}</strong></div>
    <div class="data-row"><strong>Mã nạp</strong><strong>${escapeHtml(code)}</strong></div>
    ${topup.expires_at ? `<p class="muted">Hết hạn: ${escapeHtml(formatDate(topup.expires_at))}</p>` : ""}
    <div class="actions">
      <button type="button" data-action="refresh-topup" data-code="${escapeHtml(code)}">Làm mới trạng thái</button>
      ${topup.status === "pending" ? `<button type="button" data-action="cancel-topup" data-code="${escapeHtml(code)}">Hủy mã nạp</button>` : ""}
    </div>`;
}

/** Tra cứu trạng thái của một mã nạp hiện có. */
async function checkTopup(code) {
  try {
    const topup = await apiRequest(`/wallet/topups/${encodeURIComponent(code)}`);
    activeTopup = topup;
    renderTopupDetails(topup);
    await loadWallet();
    showNotice(`Trạng thái mã ${topup.code}: ${topup.status}`, "success");
  } catch (error) {
    showNotice(formatApiError(error), "error");
  }
}

/** Tìm kiếm, phân trang và hiển thị danh sách tài khoản đại lý. */
async function loadAccounts() {
  const list = document.querySelector("#accounts-list");
  list.innerHTML = '<p class="muted">Đang tải danh sách tài khoản...</p>';
  const params = new URLSearchParams({
    q: document.querySelector("#account-query").value.trim(),
    active_only: document.querySelector("#account-active-only").checked ? "1" : "0",
    page: String(accountsPage),
    limit: "20",
  });
  try {
    const result = await apiRequest(`/accounts?${params}`);
    const items = Array.isArray(result) ? result : result.items || [];
    accountsTotal = Number(result.total) || items.length;
    if (currentRoute().section !== "accounts") return;
    list.innerHTML = items.length
      ? items.map((account) => {
        const username = String(account.username || "");
        const image = `/api/locket-avatar/${encodeURIComponent(username)}`;
        const initials = escapeHtml(username.slice(0, 2).toUpperCase() || "LG");
        return `<div class="account-row"><div class="account-summary"><span class="account-avatar"><img src="${image}" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="account-avatar-fallback" hidden>${initials}</span></span><div><strong>@${escapeHtml(username)}</strong><p class="muted">${escapeHtml(account.display_name || account.plan_name || "Locket Gold")}</p></div><span class="badge">${account.is_active ? "Active" : "Expired"}</span><span class="muted">Hạn: ${escapeHtml(formatDate(account.expires_at))}</span></div><a class="button-link" href="/accounts/${encodeURIComponent(username)}" data-account="${escapeHtml(username)}">Quản lý</a></div>`;
      }).join("")
      : '<div class="empty">Không tìm thấy tài khoản nào thuộc đại lý.</div>';
    accountPagination.innerHTML = `<span class="muted">Tổng cộng: ${accountsTotal} tài khoản · Trang ${accountsPage}</span><div class="actions"><button type="button" data-action="accounts-prev" ${accountsPage <= 1 ? "disabled" : ""}>Trước</button><button type="button" data-action="accounts-next" ${items.length < 20 ? "disabled" : ""}>Sau</button></div>`;
  } catch (error) {
    list.innerHTML = `<p class="error-text">${escapeHtml(formatApiError(error))}</p>`;
  }
}

/** Kiểm tra URL ảnh chỉ cho phép giao thức HTTP/HTTPS và mã hóa giá trị đầu ra. */
function safeImageUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value, window.location.origin);
    return url.protocol === "https:" || url.protocol === "http:" ? escapeHtml(url.href) : "";
  } catch {
    return "";
  }
}

/** Tạo đường dẫn API của tài khoản đang được chọn. */
function accountApiPath(suffix = "") {
  return `/accounts/${encodeURIComponent(selectedUsername)}${suffix}`;
}

/** Tải hồ sơ tài khoản và khởi tạo giao diện chi tiết theo username. */
async function loadAccountDetail(username) {
  selectedUsername = username;
  selectedAccount = null;
  const container = document.querySelector("#account-detail");
  container.innerHTML = '<p class="muted">Đang tải tài khoản...</p>';
  try {
    const account = await apiRequest(accountApiPath());
    if (selectedUsername !== username || currentRoute().section !== "detail") return;
    selectedAccount = account;
    renderAccountDetailShell();
    await loadAccountTab(selectedAccountTab);
  } catch (error) {
    container.innerHTML = `<a href="/accounts">← Danh sách tài khoản</a><p class="error-text">${escapeHtml(formatApiError(error))}</p>`;
  }
}

/** Dựng khung tiêu đề, thanh tab và vùng nội dung của trang chi tiết tài khoản. */
function renderAccountDetailShell() {
  const account = selectedAccount || {};
  const container = document.querySelector("#account-detail");
  const tabs = [
    ["dns", "DNS & Profile"],
    ["pinned", "Ghi chú ghim"],
    ["notes", "Ghi chú riêng"],
    ["frames", "Khung Photobooth"],
    ["ai-key", "AI Key HD"],
    ["preferences", "Cá nhân hóa"],
  ];
  container.innerHTML = `
    <div class="account-title"><div><a href="/accounts">← Danh sách tài khoản</a><h2>@${escapeHtml(selectedUsername)}</h2><p class="muted">${escapeHtml(account.plan_name || "Locket Gold")} · ${account.is_active ? "Active" : "Expired"}</p></div><button type="button" data-action="refresh-account">Tải lại</button></div>
    <nav class="tabs" aria-label="Công cụ tài khoản">${tabs.map(([id, label]) => `<button type="button" data-tab="${id}" aria-pressed="${selectedAccountTab === id}">${label}</button>`).join("")}</nav>
    <div id="account-tab-content" class="card"><p class="muted">Đang tải...</p></div>`;
}

/** Trả về CSS gradient tương ứng với mã chủ đề đã chọn. */
function gradientCss(id) {
  const gradients = {
    random: "linear-gradient(135deg,#f59e0b,#ec4899,#8b5cf6)", sunset: "linear-gradient(135deg,#ff512f,#dd2476)",
    ocean: "linear-gradient(135deg,#2193b0,#6dd5ed)", forest: "linear-gradient(135deg,#11998e,#38ef7d)",
    royal: "linear-gradient(135deg,#141e30,#243b55)", rose: "linear-gradient(135deg,#ee9ca7,#ffdde1)",
    midnight: "linear-gradient(135deg,#232526,#414345)", gold: "linear-gradient(135deg,#f7971e,#ffd200)",
    lavender: "linear-gradient(135deg,#834d9b,#d04ed6)", mint: "linear-gradient(135deg,#00b09b,#96c93d)",
    peach: "linear-gradient(135deg,#ed4264,#ffedbc)", cherry: "linear-gradient(135deg,#eb3349,#f45c43)",
    sky: "linear-gradient(135deg,#56ccf2,#2f80ed)", aurora: "linear-gradient(135deg,#00c6ff,#0072ff)",
    ember: "linear-gradient(135deg,#f12711,#f5af19)", coffee: "linear-gradient(135deg,#603813,#b29f94)",
    neon: "linear-gradient(135deg,#b721ff,#21d4fd)", pastel: "linear-gradient(135deg,#a18cd1,#fbc2eb)",
    berry: "linear-gradient(135deg,#8e2de2,#4a00e0)", cyber: "linear-gradient(135deg,#ff0099,#493240)",
    autumn: "linear-gradient(135deg,#dad299,#b0dab9)", winter: "linear-gradient(135deg,#e6dada,#274046)",
    spring: "linear-gradient(135deg,#ff9a9e,#fecfef)", summer: "linear-gradient(135deg,#f6d365,#fda085)",
  };
  return gradients[id] || gradients.random;
}

const gradientOptions = [
  ["random", "Ngẫu nhiên"], ["sunset", "Hoàng hôn"], ["ocean", "Đại dương"], ["forest", "Rừng xanh"],
  ["royal", "Hoàng gia"], ["rose", "Hồng phấn"], ["midnight", "Nửa đêm"], ["gold", "Locket Gold"],
  ["lavender", "Oải hương"], ["mint", "Bạc hà"], ["peach", "Trái đào"], ["cherry", "Anh đào"],
  ["sky", "Bầu trời"], ["aurora", "Cực quang"], ["ember", "Than hồng"], ["coffee", "Cà phê"],
  ["neon", "Neon"], ["pastel", "Pastel"], ["berry", "Quả mọng"], ["cyber", "Cyberpunk"],
  ["autumn", "Mùa thu"], ["winter", "Mùa đông"], ["spring", "Mùa xuân"], ["summer", "Mùa hè"],
];

/** Tạo phần tử select cho danh sách gradient có sẵn. */
function renderGradientSelect(id, value) {
  return `<label>Nền Gradient<select name="${id}">${gradientOptions.map(([key, label]) => `<option value="${key}" ${value === key ? "selected" : ""}>${label}</option>`).join("")}</select></label>`;
}

/** Tải dữ liệu của tab tài khoản và render giao diện tương ứng. */
async function loadAccountTab(tab) {
  selectedAccountTab = tab;
  const content = document.querySelector("#account-tab-content");
  if (!selectedAccount || !content) return;
  content.innerHTML = '<p class="muted">Đang tải công cụ tài khoản...</p>';
  try {
    let data;
    if (tab === "dns") data = await apiRequest(`${accountApiPath()}/dns?include_mobileconfig=1`);
    else if (tab === "notes") data = await apiRequest(`${accountApiPath()}/notes`);
    else if (tab === "frames") data = await apiRequest(`${accountApiPath()}/frames`);
    else if (tab === "ai-key") data = await apiRequest(`${accountApiPath()}/ai-key`);
    else if (tab === "preferences") data = await apiRequest(`${accountApiPath()}/preferences`);
    else data = selectedAccount.pinned_note || null;
    if (currentRoute().section !== "detail" || selectedUsername !== selectedAccount.username) return;
    content.innerHTML = renderAccountTab(tab, data);
  } catch (error) {
    content.innerHTML = `<p class="error-text">${escapeHtml(formatApiError(error))}</p>`;
  }
}

/** Dựng nội dung HTML cho từng tab quản lý tài khoản. */
function renderAccountTab(tab, data) {
  if (tab === "dns") {
    const url = data?.dns_url || "";
    return `<h3>DNS & Hồ sơ iOS (.mobileconfig)</h3><p class="muted">Cài đặt DNS để duy trì trạng thái Locket Gold ổn định trên iPhone/iPad.</p><label>DNS URL<input id="dns-url" readonly value="${escapeHtml(url)}" placeholder="Chưa có DNS URL"></label><div class="actions"><button type="button" data-action="copy-dns" ${url ? "" : "disabled"}>Copy DNS</button><button type="button" data-action="download-mobileconfig">Tải .mobileconfig</button><button type="button" data-action="rotate-dns">Rotate DNS</button></div><p class="muted">Rotate DNS sẽ vô hiệu hóa link và hồ sơ cũ ngay lập tức.</p>`;
  }
  if (tab === "pinned") {
    const note = data || {};
    const theme = note.theme || "random";
    return `<h3>Ghi chú ghim đầu General</h3><form data-form="pinned-note"><label>Nội dung ghi chú<input name="text" maxlength="120" required value="${escapeHtml(note.text || "☕ Cà phê")}"></label>${renderGradientSelect("theme", theme)}<p class="muted">Đang chọn: <strong id="gradient-label">${escapeHtml(theme)}</strong></p><label class="inline-check"><input name="snow" type="checkbox" ${note.snow === false ? "" : "checked"}> Hiệu ứng tuyết rơi ❄️</label><div class="note-preview" style="background:${gradientCss(theme)}"><span id="pinned-preview-text">${escapeHtml(note.text || "☕ Cà phê")}</span><span id="pinned-preview-snow">${note.snow === false ? "" : "❄️"}</span></div><div class="actions"><button class="primary compact" type="submit">Ghim Note</button><button type="button" data-action="toggle-pinned-snow">Bật/tắt tuyết nhanh</button><button type="button" data-action="delete-pinned-note">Gỡ Note</button></div></form>`;
  }
  if (tab === "notes") {
    const notes = Array.isArray(data) ? data : data?.items || [];
    return `<div class="section-heading"><div><h3>Danh sách Ghi chú riêng (${notes.length}/20)</h3><p class="muted">Tối đa 20 câu xoay vòng kèm nền gradient và tuyết rơi.</p></div><div class="actions"><button type="button" data-action="notes-snow-on">Bật tuyết tất cả</button><button type="button" data-action="notes-snow-off">Tắt tuyết tất cả</button>${notes.length ? '<button type="button" data-action="delete-all-notes">Xóa sạch</button>' : ""}</div></div><form class="form-row" data-form="new-note"><label>Nội dung ghi chú<input name="text" maxlength="120" required placeholder="Nhập câu ghi chú mới..." ${notes.length >= 20 ? "disabled" : ""}></label>${renderGradientSelect("theme", "random")}<label class="inline-check"><input name="snow" type="checkbox" checked> Tuyết ❄️</label><button class="primary compact" type="submit" ${notes.length >= 20 ? "disabled" : ""}>Thêm</button></form><div class="note-grid">${notes.map((note) => `<form class="note-card" data-form="edit-note" data-id="${escapeHtml(note.id)}"><label>Nội dung<input name="text" maxlength="120" required value="${escapeHtml(note.text)}"></label>${renderGradientSelect("theme", note.theme || "random")}<label class="inline-check"><input name="snow" type="checkbox" ${note.snow ? "checked" : ""}> Tuyết ❄️</label><div class="actions"><button type="submit">Lưu</button><button type="button" data-action="delete-note" data-id="${escapeHtml(note.id)}">Xóa</button></div></form>`).join("")}</div>`;
  }
  if (tab === "frames") {
    const frames = Array.isArray(data) ? data : data?.items || [];
    return `<h3>Khung Photobooth</h3><p class="muted">Hỗ trợ khung 1, 2, 3 hoặc 4 ảnh.</p><form class="form-row" data-form="upload-frame"><label>Tên khung<input name="name" placeholder="vd: Khung Vintage 4 ô"></label><label>Số lượng ảnh<select name="shots"><option>1</option><option>2</option><option>3</option><option selected>4</option></select></label><label>File khung PNG/WebP<input class="file-input" name="file" type="file" accept="image/png,image/webp" required></label><label>Ảnh xem trước (tùy chọn)<input class="file-input" name="preview_file" type="file" accept="image/*"></label><button class="primary compact" type="submit">Tải khung lên</button></form><div class="frame-grid">${frames.map((frame) => `<div class="frame-card"><img src="${safeImageUrl(frame.preview_url || frame.image_url) || "https://placehold.co/300x400?text=Frame"}" alt="${escapeHtml(frame.name)}"><p><strong>${escapeHtml(frame.name)}</strong> · ${Number(frame.shots) || 0} ảnh</p><p class="muted">${escapeHtml(frame.id)}</p><div class="actions"><button type="button" data-action="rename-frame" data-id="${escapeHtml(frame.id)}" data-name="${escapeHtml(frame.name)}">Đổi tên</button><button type="button" data-action="delete-frame" data-id="${escapeHtml(frame.id)}">Xóa</button></div></div>`).join("")}</div>`;
  }
  if (tab === "ai-key") {
    return `<h3>Key AI Cloudflare HD</h3><div class="data-row"><p class="muted">Trạng thái key</p><p>${data?.has_key ? `Account ID: <strong>${escapeHtml(data.account_id_masked || "********")}</strong> · Token: <strong>${escapeHtml(data.token_masked || "********")}</strong>` : "Chưa gắn Key AI"}</p><div class="actions"><button type="button" data-action="test-ai-key" ${data?.has_key ? "" : "disabled"}>Test Key</button>${data?.has_key ? '<button type="button" data-action="delete-ai-key">Gỡ Key AI</button>' : ""}</div></div><div id="ai-test-result"></div><form data-form="ai-key"><input type="hidden" name="mode" value="pair"><div class="actions"><button type="button" data-action="ai-mode" data-mode="pair" aria-pressed="true">Nhập Account ID + Token</button><button type="button" data-action="ai-mode" data-mode="raw" aria-pressed="false">Nhập Raw (id token)</button></div><div id="ai-pair-fields" class="form-row"><label>Cloudflare Account ID<input name="account_id" placeholder="32 ký tự hex..."></label><label>Cloudflare API Token<input name="token" type="password" placeholder="Bearer token..."></label></div><div id="ai-raw-fields" hidden><label>Chuỗi gộp (account_id token)<input name="raw" placeholder="account_id token..."></label></div><button class="primary compact" type="submit">Lưu Key AI</button></form>`;
  }
  if (tab === "preferences") {
    const prefs = data || {};
    const input = (key, label, placeholder = "") => `<label>${label}<input name="${key}" value="${escapeHtml(prefs[key] || "")}" placeholder="${placeholder}"></label>`;
    const select = (key, label, options, fallback) => `<label>${label}<select name="${key}">${options.map((option) => `<option value="${option}" ${(prefs[key] || fallback) === option ? "selected" : ""}>${option}</option>`).join("")}</select></label>`;
    return `<h3>Cá nhân hóa Locket độc quyền & Ngày Gold</h3><p class="muted">Ngày theo định dạng DD/MM/YYYY (năm 1970–2100).</p><form data-form="preferences" class="preference-card"><div class="preference-grid">${input("gold_since", "Ngày tham gia Locket Gold", "19/05/2005")}<button class="compact" type="button" data-action="reset-gold-since">Reset gold-since</button>${input("birthday", "Ngày sinh nhật", "19/05/2004")}${input("birthday_name", "Tên hiển thị sinh nhật", "Bé Linh")}${input("love_date", "Ngày kỷ niệm yêu", "14/02/2024")}${input("love_partner", "Tên cặp đôi", "Minh ♥ Linh")}${input("custom_event_date", "Ngày sự kiện riêng", "01/06/2027")}${input("custom_event_title", "Tiêu đề sự kiện riêng", "Thi THPT")}${select("widget_mode", "Chế độ Widget", ["auto", "love", "birthday", "tet", "custom", "holiday"], "auto")}${select("widget_theme", "Giao diện Widget", ["auto", "rose", "dark", "neon", "royal", "ocean"], "auto")}${select("count_preset", "Bộ đếm", ["default", "fast", "royal", "love", "cute"], "default")}${select("streak_style", "Kiểu Streak", ["hourglass_spinning", "hourglass", "flame"], "hourglass_spinning")}${input("reaction_preset", "Reaction Preset", "default hoặc 4–6 emoji")}</div><label class="inline-check"><input name="tet_countdown" type="checkbox" ${prefs.tet_countdown ? "checked" : ""}> Đếm ngược Tết Nguyên Đán</label><div class="actions"><button class="primary compact" type="submit">Lưu cấu hình</button><button type="button" data-action="preview-preferences">Xem trước trực tiếp</button></div></form><article class="card"><h3>Xem trước Widget iOS</h3><div id="preferences-preview" class="preview-box"><p class="muted">Nhấn Xem trước trực tiếp sau khi lưu cấu hình.</p></div></article>`;
  }
  return '<p class="muted">Không có công cụ này.</p>';
}

/** Cập nhật placeholder của form API Key theo trạng thái đã lưu trong phiên. */
function showApiKeySettings() {
  checkApiStatus();
}

async function checkApiStatus() {
  const status = document.querySelector("#api-status");
  status.innerHTML = '<p class="muted">Đang kiểm tra kết nối...</p>';
  try {
    const profile = await apiRequest("/me");
    status.innerHTML = `
      <p><strong>Đã kết nối API đại lý</strong></p>
      <p class="muted">Số dư: ${escapeHtml(formatMoney(profile.balance))}</p>
      <p class="muted">API Key đang được máy chủ quản lý</p>
    `;
  } catch (error) {
    status.innerHTML = `<p class="error-text">${escapeHtml(formatApiError(error))}</p>`;
  }
}

/** Thực thi các thao tác nhanh trên tài khoản và cập nhật lại tab sau xử lý. */
async function performAccountAction(action) {
  try {
    if (action === "copy-dns") {
      const value = document.querySelector("#dns-url").value;
      if (!value) throw new Error("Tài khoản chưa có DNS URL.");
      await navigator.clipboard.writeText(value);
      showNotice("Đã sao chép DNS URL.", "success");
      return;
    }
    if (action === "download-mobileconfig") {
      const response = await fetch(`/api/admin/proxy${accountApiPath()}/dns?download=1`, {
        headers: apiHeaders(),
        cache: "no-store",
      });
      if (!response.ok) throw new Error(await readResponseError(response));
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `LocketGold_${selectedUsername}.mobileconfig`;
      link.click();
      URL.revokeObjectURL(url);
      showNotice("Đã tải hồ sơ .mobileconfig.", "success");
      return;
    }
    if (action === "rotate-dns") {
      if (!window.confirm(`Link DNS và hồ sơ cũ của @${selectedUsername} sẽ ngừng hoạt động ngay. Tiếp tục?`)) return;
      await apiRequest(`${accountApiPath()}/dns/rotate`, { method: "POST" });
      showNotice("Đã tạo link DNS mới và vô hiệu hóa link cũ.", "success");
      await loadAccountTab("dns");
      return;
    }
    if (action === "toggle-pinned-snow") {
      const result = await apiRequest(`${accountApiPath()}/pinned-note/effect`, {
        method: "POST",
        body: JSON.stringify({ toggle: true }),
      });
      selectedAccount.pinned_note = result;
      showNotice(`Đã ${result.snow ? "bật" : "tắt"} hiệu ứng tuyết.`, "success");
      await loadAccountTab("pinned");
      return;
    }
    if (action === "delete-pinned-note") {
      if (!window.confirm("Gỡ ghi chú ghim của tài khoản này?")) return;
      await apiRequest(`${accountApiPath()}/pinned-note`, { method: "DELETE" });
      selectedAccount.pinned_note = null;
      showNotice("Đã gỡ ghi chú ghim.", "success");
      await loadAccountTab("pinned");
      return;
    }
    if (action === "notes-snow-on" || action === "notes-snow-off") {
      const snow = action === "notes-snow-on";
      await apiRequest(`${accountApiPath()}/notes/effect`, {
        method: "POST",
        body: JSON.stringify({ snow }),
      });
      showNotice(`Đã ${snow ? "bật" : "tắt"} tuyết cho toàn bộ ghi chú.`, "success");
      await loadAccountTab("notes");
      return;
    }
    if (action === "delete-all-notes") {
      if (!window.confirm("Xóa toàn bộ ghi chú riêng của tài khoản này?")) return;
      await apiRequest(`${accountApiPath()}/notes`, { method: "DELETE" });
      showNotice("Đã xóa toàn bộ ghi chú.", "success");
      await loadAccountTab("notes");
      return;
    }
    if (action === "delete-note") {
      const id = eventTargetId;
      if (!id || !window.confirm("Xóa ghi chú này?")) return;
      await apiRequest(`${accountApiPath()}/notes/${encodeURIComponent(id)}`, { method: "DELETE" });
      showNotice("Đã xóa ghi chú.", "success");
      await loadAccountTab("notes");
      return;
    }
    if (action === "rename-frame") {
      const name = window.prompt("Nhập tên mới cho khung:", eventTargetName);
      if (!name?.trim()) return;
      await apiRequest(`${accountApiPath()}/frames/${encodeURIComponent(eventTargetId)}`, {
        method: "PUT",
        body: JSON.stringify({ name: name.trim() }),
      });
      showNotice("Đã đổi tên khung.", "success");
      await loadAccountTab("frames");
      return;
    }
    if (action === "delete-frame") {
      if (!window.confirm("Xóa khung Photobooth này?")) return;
      await apiRequest(`${accountApiPath()}/frames/${encodeURIComponent(eventTargetId)}`, { method: "DELETE" });
      showNotice("Đã xóa khung.", "success");
      await loadAccountTab("frames");
      return;
    }
    if (action === "test-ai-key") {
      const result = await apiRequest(`${accountApiPath()}/ai-key/test`, { method: "POST" });
      document.querySelector("#ai-test-result").innerHTML = `<p class="notice ${result.alive ? "success" : "error"}">Key ${result.alive ? "LIVE (Hoạt động)" : "DEAD (Lỗi)"} · đã dùng ${escapeHtml(result.used_today)}${result.limit_today ? ` / ${escapeHtml(result.limit_today)}` : ""} lượt hôm nay.</p>`;
      showNotice(result.alive ? "Key AI đang hoạt động." : "Key AI đã chết hoặc hết hạn.", result.alive ? "success" : "error");
      return;
    }
    if (action === "delete-ai-key") {
      if (!window.confirm("Gỡ Key AI khỏi tài khoản này?")) return;
      await apiRequest(`${accountApiPath()}/ai-key`, { method: "DELETE" });
      showNotice("Đã gỡ Key AI.", "success");
      await loadAccountTab("ai-key");
      return;
    }
    if (action === "reset-gold-since") {
      if (!window.confirm("Đặt lại ngày Gold-Since về mặc định?")) return;
      await apiRequest(`${accountApiPath()}/gold-since`, {
        method: "POST",
        body: JSON.stringify("reset"),
      });
      showNotice("Đã reset Gold-Since.", "success");
      await loadAccountTab("preferences");
      return;
    }
    if (action === "preview-preferences") {
      const result = await apiRequest(`${accountApiPath()}/preferences/preview`);
      const preview = document.querySelector("#preferences-preview");
      const source = String(result.image_base64 || "");
      const imageSource = source.startsWith("data:image/")
        ? source
        : `data:image/jpeg;base64,${source}`;
      preview.innerHTML = `<img class="widget-preview" alt="Widget iOS xem trước" src="${escapeHtml(imageSource)}">`;
      showNotice("Đã render ảnh xem trước Widget iOS.", "success");
      return;
    }
  } catch (error) {
    showNotice(formatApiError(error), "error");
  }
}

/** Tạo header Authorization Bearer từ API Key lưu trong sessionStorage. */
function apiHeaders() {
  return {};
}

/** Đọc thông báo lỗi từ phản hồi HTTP dạng JSON hoặc văn bản thuần. */
async function readResponseError(response) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const body = await response.json();
    return body.message || body.error || `Yêu cầu thất bại (HTTP ${response.status}).`;
  }
  return `Yêu cầu thất bại (HTTP ${response.status}).`;
}

// Xử lý click tab, chế độ AI và các nút thao tác trong trang chi tiết tài khoản.
document.querySelector("#account-detail").addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.tab) {
    document.querySelectorAll("#account-detail .tabs button").forEach((tab) => {
      tab.setAttribute("aria-pressed", String(tab === button));
    });
    await loadAccountTab(button.dataset.tab);
    return;
  }
  if (button.dataset.action === "ai-mode") {
    const form = document.querySelector('[data-form="ai-key"]');
    const raw = button.dataset.mode === "raw";
    form.elements.mode.value = raw ? "raw" : "pair";
    document.querySelector("#ai-pair-fields").hidden = raw;
    document.querySelector("#ai-raw-fields").hidden = !raw;
    form.querySelectorAll("[data-action='ai-mode']").forEach((modeButton) => {
      modeButton.setAttribute("aria-pressed", String(modeButton === button));
    });
    return;
  }
  if (button.dataset.action === "refresh-account") {
    await loadAccountDetail(selectedUsername);
    return;
  }
  eventTargetId = button.dataset.id || "";
  eventTargetName = button.dataset.name || "";
  if (button.dataset.action) await performAccountAction(button.dataset.action);
});

// Cập nhật màu gradient xem trước khi người dùng đổi chủ đề ghi chú ghim.
document.querySelector("#account-detail").addEventListener("change", (event) => {
  if (event.target.name === "theme" && selectedAccountTab === "pinned") {
    const theme = event.target.value;
    const preview = document.querySelector(".note-preview");
    if (preview) preview.style.background = gradientCss(theme);
    document.querySelector("#gradient-label").textContent = theme;
  }
});

// Cập nhật văn bản xem trước ghi chú ghim theo thời gian nhập.
document.querySelector("#account-detail").addEventListener("input", (event) => {
  if (event.target.name === "text" && selectedAccountTab === "pinned") {
    document.querySelector("#pinned-preview-text").textContent = event.target.value || "Ghi chú của bạn";
  }
});

// Xử lý gửi form tải khung, AI Key, ghi chú và cá nhân hóa tài khoản.
document.querySelector("#account-detail").addEventListener("submit", async (event) => {
  const form = event.target;
  if (!form.matches("form[data-form]")) return;
  event.preventDefault();
  const values = new FormData(form);
  const formType = form.dataset.form;
  try {
    if (formType === "upload-frame") {
      const file = values.get("file");
      if (!(file instanceof File) || !file.size) throw new Error("Vui lòng chọn file ảnh khung.");
      const body = new FormData();
      body.append("name", String(values.get("name") || `Khung ${values.get("shots")} ảnh`));
      body.append("shots", String(values.get("shots")));
      body.append("file", file);
      const preview = values.get("preview_file");
      if (preview instanceof File && preview.size) body.append("preview_file", preview);
      await apiRequest(accountApiPath("/frames"), { method: "POST", body });
      showNotice("Đã tải lên khung Photobooth.", "success");
      await loadAccountTab("frames");
      return;
    }
    if (formType === "ai-key") {
      const mode = String(values.get("mode"));
      if (mode === "pair" && (!String(values.get("account_id") || "").trim() || !String(values.get("token") || "").trim())) {
        throw new Error("Nhập đầy đủ Account ID và API Token.");
      }
      if (mode === "raw" && !String(values.get("raw") || "").trim()) {
        throw new Error("Nhập chuỗi id token.");
      }
      await apiRequest(accountApiPath("/ai-key"), {
        method: "POST",
        body: JSON.stringify(mode === "pair"
          ? { account_id: String(values.get("account_id")).trim(), token: String(values.get("token")).trim() }
          : { raw: String(values.get("raw")).trim() }),
      });
      showNotice("Đã gắn Key AI Cloudflare HD.", "success");
      await loadAccountTab("ai-key");
      return;
    }
    const payload = {
      text: String(values.get("text") || "").trim(),
      theme: String(values.get("theme") || "random"),
      snow: values.get("snow") === "on",
    };
    if (formType === "pinned-note") {
      if (!payload.text) throw new Error("Nội dung ghi chú không được để trống.");
      if (payload.text.length > 120) throw new Error("Nội dung ghi chú tối đa 120 ký tự.");
      const updated = await apiRequest(accountApiPath("/pinned-note"), {
        method: "POST",
        body: JSON.stringify(payload),
      });
      selectedAccount.pinned_note = updated;
      showNotice("Đã cập nhật Ghi chú ghim.", "success");
      await loadAccountTab("pinned");
      return;
    }
    if (formType === "new-note") {
      if (!payload.text) throw new Error("Nội dung ghi chú không được để trống.");
      await apiRequest(accountApiPath("/notes"), { method: "POST", body: JSON.stringify(payload) });
      showNotice("Đã thêm ghi chú riêng.", "success");
      await loadAccountTab("notes");
      return;
    }
    if (formType === "edit-note") {
      if (!payload.text) throw new Error("Nội dung ghi chú không được để trống.");
      await apiRequest(`${accountApiPath(`/notes/${encodeURIComponent(form.dataset.id)}`)}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      showNotice("Đã cập nhật ghi chú.", "success");
      await loadAccountTab("notes");
      return;
    }
    if (formType === "preferences") {
      const dateFields = ["gold_since", "birthday", "love_date", "custom_event_date"];
      const datePattern = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/(19[7-9]\d|20\d\d|2100)$/;
      for (const field of dateFields) {
        const value = String(values.get(field) || "").trim();
        if (value && !datePattern.test(value)) throw new Error(`${field}: ngày phải đúng định dạng DD/MM/YYYY (1970–2100).`);
      }
      const preference = Object.fromEntries([...values.entries()].map(([key, value]) => [
        key,
        key === "tet_countdown" ? value === "on" : String(value).trim(),
      ]));
      preference.tet_countdown = values.get("tet_countdown") === "on";
      const reaction = preference.reaction_preset;
      if (reaction && !["default", "love", "genz", "cute", "vip", "tet"].includes(reaction)) {
        const emojiCount = reaction.split(/\s+/).filter(Boolean).length;
        if (emojiCount < 4 || emojiCount > 6) throw new Error("Chọn preset có sẵn hoặc nhập từ 4 đến 6 emoji riêng.");
      }
      await apiRequest(accountApiPath("/preferences"), { method: "PUT", body: JSON.stringify(preference) });
      showNotice("Đã lưu cấu hình cá nhân hóa.", "success");
      await loadAccountTab("preferences");
    }
  } catch (error) {
    showNotice(formatApiError(error), "error");
  }
});

// Kiểm tra lại trạng thái kết nối API cố định trên máy chủ.
document.querySelector("#check-api-status").addEventListener("click", checkApiStatus);
/** Tạo phần tử DOM an toàn với class và nội dung văn bản đã cho. */
function makeText(tag, className, value) {
  const element = document.createElement(tag);
  element.className = className || "";
  element.textContent = value == null ? "" : String(value);
  return element;
}

/** Thêm một dòng nhãn và giá trị vào khu vực chi tiết giao dịch. */
function addDetail(container, label, value, className = "") {
  if (value == null || value === "") return;
  const paragraph = document.createElement("p");
  paragraph.className = className;
  paragraph.append(makeText("span", "label", `${label}: `));
  paragraph.append(makeText("span", "detail-value", value));
  container.append(paragraph);
}

/** Định dạng số tiền theo đơn vị tiền tệ Việt Nam Đồng. */
function formatMoney(amount) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Chuyển thời gian thành chuỗi địa phương theo múi giờ Việt Nam. */
function formatDate(value) {
  return new Date(value).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
  });
}

/** Tạo nút thao tác cho giao dịch và gắn callback chạy hành động tương ứng. */
function makeActionButton(label, className, action, payment) {
  const button = makeText("button", className, label);
  button.type = "button";
  // Gọi hành động giao dịch tương ứng khi nút được nhấn.
  button.addEventListener("click", () => runAction(payment, action, button));
  return button;
}

/** Mở dialog bắt buộc nhập lý do và trả về lý do từ chối hoặc giá trị hủy. */
function requestRejectReason() {
  rejectReason.value = "";
  rejectError.hidden = true;

  return new Promise((resolve) => {
    // Trả kết quả lý do khi người dùng đóng dialog xác nhận/từ chối.
    rejectDialog.addEventListener("close", () => {
      resolve(rejectDialog.returnValue === "confirm" ? rejectReason.value.trim() : null);
    }, { once: true });
    rejectDialog.showModal();
    rejectConfirmButton.focus();
  });
}

// Cho phép Ctrl/Shift? Enter xuống dòng; Enter thường sẽ gửi form từ chối.
rejectReason.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    rejectForm.requestSubmit();
  }
});

// Kiểm tra lý do bắt buộc trước khi xác nhận đóng dialog.
rejectForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!rejectReason.value.trim()) {
    rejectError.hidden = false;
    rejectReason.focus();
    return;
  }
  rejectDialog.close("confirm");
});

// Ẩn thông báo lỗi ngay khi người dùng nhập lý do hợp lệ.
rejectReason.addEventListener("input", () => {
  if (rejectReason.value.trim()) rejectError.hidden = true;
});

// Hủy thao tác từ chối và đóng dialog.
document.querySelector("#cancel-reject").addEventListener("click", () => {
  rejectDialog.close("cancel");
});

/** Tạo dòng DOM mô tả một sự kiện trong lịch sử giao dịch. */
function renderHistoryEvent(event) {
  const item = document.createElement("div");
  item.className = "history-item";
  const title = historyActionLabels[event.action] || event.action;
  item.append(makeText("p", "history-title", title));

  const statuses = [
    event.fromStatus ? statusLabels[event.fromStatus] || event.fromStatus : null,
    event.toStatus ? statusLabels[event.toStatus] || event.toStatus : null,
  ].filter(Boolean);
  if (statuses.length) {
    item.append(makeText("p", "muted", statuses.join(" → ")));
  }
  const actorLabels = { admin: "Admin", system: "Hệ thống", customer: "Khách" };
  item.append(makeText("p", "muted", `${actorLabels[event.actor] || event.actor} · ${formatDate(event.createdAt)}`));
  addDetail(item, "Ghi chú", event.note, "history-note");
  return item;
}

/** Gắn khu vực lịch sử có tải dữ liệu lazy cho thẻ giao dịch. */
function attachPaymentHistory(article, payment) {
  const history = document.createElement("details");
  history.className = "history";
  history.append(makeText("summary", "history-summary", "Lịch sử giao dịch"));
  const list = document.createElement("div");
  list.className = "history-list";
  history.append(list);
  // Tải lịch sử giao dịch một lần khi phần tử details được mở.
  history.addEventListener("toggle", async () => {
    if (!history.open || history.dataset.loaded) return;
    history.dataset.loaded = "true";
    list.append(makeText("p", "muted", "Đang tải lịch sử..."));
    try {
      const result = await requestJson(
        `/api/admin/website-payments/${encodeURIComponent(payment.id)}/history`
      );
      list.replaceChildren();
      if (!result.items.length) {
        list.append(makeText("p", "muted", "Giao dịch cũ chưa có dữ liệu lịch sử."));
      } else {
        for (const event of result.items) list.append(renderHistoryEvent(event));
      }
    } catch (error) {
      history.dataset.loaded = "";
      if (error.status === 403) {
        showLogin();
        return;
      }
      list.replaceChildren(makeText("p", "error-text", error.message));
    }
  });
  article.append(history);
}

/** Dựng thẻ giao dịch gồm thông tin, trạng thái, nút thao tác và lịch sử. */
function renderPayment(payment) {
  const article = document.createElement("article");
  const header = document.createElement("div");
  header.className = "payment-head";
  const left = document.createElement("div");
  left.append(makeText("p", "payment-code", payment.code));
  left.append(makeText("h2", "payment-title", `@${payment.username} · ${payment.planId}`));
  left.append(makeText("p", "muted", `Tạo lúc ${formatDate(payment.createdAt)}`));
  const right = document.createElement("div");
  right.append(makeText("p", "payment-amount", formatMoney(payment.amount)));
  right.append(makeText("p", "payment-status", statusLabels[payment.status] || payment.status));
  if (payment.archivedAt) {
    right.append(makeText("p", "deleted-label", "Đã xóa khỏi danh sách"));
  }
  header.append(left, right);

  const details = document.createElement("div");
  details.className = "details";
  addDetail(details, "Nội dung CK", payment.transferContent);
  addDetail(details, "Số lần xử lý", payment.attemptCount);
  addDetail(details, "Mã đơn bot", payment.botOrderCode);
  addDetail(details, "Ghi chú", payment.note);
  addDetail(details, "Lỗi API bot", payment.botError, "error-text");
  if (payment.dnsUrl) {
    const paragraph = document.createElement("p");
    paragraph.className = "dns-link";
    paragraph.append(makeText("span", "label", "DNS: "));
    const link = document.createElement("a");
    try {
      const dnsUrl = new URL(payment.dnsUrl);
      if (dnsUrl.protocol !== "https:" && dnsUrl.protocol !== "http:") throw new Error();
      link.href = dnsUrl.href;
      link.rel = "noreferrer";
      link.target = "_blank";
      link.textContent = dnsUrl.href;
      paragraph.append(link);
      details.append(paragraph);
    } catch {
      addDetail(details, "DNS", payment.dnsUrl);
    }
  }
  article.append(header, details);

  const actions = document.createElement("div");
  actions.className = "actions";
  if (payment.status === "pending") {
    actions.append(
      makeActionButton("Duyệt và kích hoạt", "approve", "approve", payment),
      makeActionButton("Từ chối", "", "reject", payment)
    );
  } else if (payment.status === "failed") {
    if (payment.archivedAt) {
      actions.append(makeText("p", "muted", "Giao dịch đã xóa; lịch sử vẫn được lưu."));
    } else {
      actions.append(
        makeActionButton("Thử lại cùng mã idempotency", "retry", "retry", payment),
        makeActionButton("Xóa giao dịch", "", "delete", payment)
      );
    }
  } else if (payment.status === "processing") {
    actions.append(makeText("p", "muted", "Đơn đang được xử lý; không bấm duyệt lại."));
  }
  article.append(actions);
  attachPaymentHistory(article, payment);
  return article;
}

/** Tải danh sách giao dịch theo bộ lọc và cấu hình tự làm mới định kỳ. */
async function loadPayments() {
  if (currentRoute().section !== "payments") return false;
  showNotice("", "");
  const query = new URLSearchParams({ status: filter.value });
  try {
    const result = await requestJson(
      `/api/admin/website-payments?${query}`
    );
    showDashboard();
    sectionElements.payments.hidden = false;
    paymentCount.textContent = `${result.items.length} giao dịch (tối đa 100 mới nhất)`;
    paymentList.replaceChildren();
    if (!result.items.length) {
      paymentList.append(makeText("div", "empty", "Không có giao dịch ở trạng thái này."));
    } else {
      for (const payment of result.items) paymentList.append(renderPayment(payment));
    }
    clearInterval(refreshTimer);
    refreshTimer = setInterval(loadPayments, 10_000);
    return true;
  } catch (error) {
    if (error.status === 403) {
      showLogin();
      return false;
    }
    showNotice(error.message, "error");
    return false;
  }
}

/** Kiểm tra phiên quản trị; nếu hợp lệ thì mở route, nếu không thì hiển thị đăng nhập. */
async function initializePortal() {
  try {
    await requestJson("/api/admin/website-payments?status=pending");
    showDashboard();
    openRoute();
  } catch (error) {
    showLogin();
    if (error.status !== 403) showNotice(error.message, "error");
  }
}

/** Xác nhận, gửi yêu cầu duyệt/từ chối/thử lại/xóa và làm mới danh sách. */
async function runAction(payment, action, button) {
  if (action === "approve" && !window.confirm(
    `Xác nhận đã nhận ${formatMoney(payment.amount)} từ giao dịch ${payment.code}?`
  )) return;
  if (action === "retry" && !window.confirm(
    `Thử lại kích hoạt giao dịch ${payment.code} với cùng mã idempotency?`
  )) return;
  if (action === "delete" && !window.confirm(
    `Xóa giao dịch thất bại ${payment.code} khỏi danh sách? Giao dịch vẫn được giữ trong mục Đã xóa.`
  )) return;

  let note;
  if (action === "reject") {
    note = await requestRejectReason();
    if (note === null) return;
  }

  button.disabled = true;
  try {
    await requestJson(`/api/admin/website-payments/${encodeURIComponent(payment.id)}/${action}`, {
      method: "POST",
      body: JSON.stringify(note === undefined ? {} : { note }),
    });
    if (action === "reject") filter.value = "pending";
    if (action === "delete") filter.value = "deleted";
    const refreshed = await loadPayments();
    if (refreshed) {
      const message = action === "reject"
        ? `Đã từ chối giao dịch ${payment.code}; xem lại trong mục “Đã từ chối”.`
        : action === "delete"
          ? `Đã xóa giao dịch ${payment.code}; xem trong mục “Đã xóa”.`
          : `Đã cập nhật giao dịch ${payment.code}.`;
      showNotice(message, "success");
    } else {
      button.disabled = false;
    }
  } catch (error) {
    console.error("Admin payment action failed.", error);
    showNotice(error.message, "error");
    button.disabled = false;
  }
}

// Gửi thông tin đăng nhập và mở trang quản trị sau khi xác thực thành công.
document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const usernameInput = document.querySelector("#username");
  const passwordInput = document.querySelector("#password");
  loginButton.disabled = true;
  showNotice("", "");
  try {
    await requestJson("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ username: usernameInput.value, password: passwordInput.value }),
    });
    usernameInput.value = "";
    passwordInput.value = "";
    showDashboard();
    openRoute();
  } catch (error) {
    showNotice(error.message, "error");
  } finally {
    loginButton.disabled = false;
  }
});

// Gửi yêu cầu đăng xuất, xóa API Key phiên và đưa về màn hình login.
logoutButton.addEventListener("click", async () => {
  try {
    await requestJson("/api/admin/login", { method: "DELETE" });
    showLogin();
    showNotice("Đã đăng xuất.", "success");
  } catch (error) {
    showNotice(error.message, "error");
  }
});

// Điều hướng SPA bằng History API mà không tải lại toàn bộ trang.
document.querySelector("#admin-nav").addEventListener("click", (event) => {
  const link = event.target.closest("a[data-view]");
  if (!link) return;
  event.preventDefault();
  history.pushState({}, "", link.href);
  openRoute();
});

// Mở lại khu vực tương ứng khi người dùng bấm nút Back/Forward.
window.addEventListener("popstate", () => {
  if (!adminView.hidden) openRoute();
});

// Đặt lại trang tài khoản về trang 1 và thực hiện tìm kiếm.
document.querySelector("#account-search").addEventListener("submit", (event) => {
  event.preventDefault();
  accountsPage = 1;
  loadAccounts();
});

// Tải lại danh sách tài khoản khi thay đổi bộ lọc Active.
document.querySelector("#account-active-only").addEventListener("change", () => {
  accountsPage = 1;
  loadAccounts();
});

// Tạo lệnh nạp tiền cho ví đại lý và hiển thị thông tin VietQR trả về.
document.querySelector("#wallet-topup-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const amountInput = form.querySelector("[name='amount']");
  const amount = Number(amountInput.value);
  const submitButton = form.querySelector("button[type='submit']");
  if (!Number.isFinite(amount) || amount < 10000 || amount > 50000000) {
    showNotice("Số tiền nạp phải từ 10.000đ đến 50.000.000đ.", "error");
    return;
  }

  submitButton.disabled = true;
  try {
    activeTopup = await apiRequest("/wallet/topups", {
      method: "POST",
      body: JSON.stringify({ amount }),
    });
    renderTopupDetails(activeTopup);
    showNotice(`Đã tạo mã nạp ${activeTopup.code}.`, "success");
    await loadWallet();
  } catch (error) {
    showNotice(formatApiError(error), "error");
  } finally {
    submitButton.disabled = false;
  }
});

// Tra cứu lệnh nạp theo mã giao dịch.
document.querySelector("#topup-lookup-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const code = String(new FormData(event.currentTarget).get("code") || "").trim();
  if (code) checkTopup(code);
});

// Chuyển trang danh sách tài khoản trước/sau.
document.querySelector("#accounts-pagination").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  if (button.dataset.action === "accounts-prev" && accountsPage > 1) accountsPage -= 1;
  if (button.dataset.action === "accounts-next") accountsPage += 1;
  loadAccounts();
});

// Điều hướng vào trang chi tiết tài khoản từ danh sách.
document.querySelector("#accounts-list").addEventListener("click", (event) => {
  const link = event.target.closest("a[data-account]");
  if (!link) return;
  event.preventDefault();
  selectedAccountTab = "dns";
  history.pushState({}, "", link.href);
  openRoute();
});

// Xử lý các nút Tải lại tổng quan/tài khoản ở nhiều khu vực trang.
document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const amountButton = target.closest("button[data-amount]");
  if (amountButton) {
    document.querySelector("#topup-amount").value = amountButton.dataset.amount;
    return;
  }
  const button = target.closest("[data-action]");
  if (!button) return;
  if (button.dataset.action === "refresh-dashboard") loadDashboard();
  if (button.dataset.action === "refresh-accounts") loadAccounts();
  if (button.dataset.action === "refresh-wallet") loadWallet();
  if (button.dataset.action === "wallet-prev" && walletPage > 1) {
    walletPage -= 1;
    loadWallet();
  }
  if (button.dataset.action === "wallet-next" && !button.disabled) {
    walletPage += 1;
    loadWallet();
  }
  if (button.dataset.action === "refresh-topup") checkTopup(button.dataset.code);
  if (button.dataset.action === "cancel-topup" && window.confirm("Bạn có chắc muốn hủy mã nạp này?")) {
    apiRequest(`/wallet/topups/${encodeURIComponent(button.dataset.code)}`, { method: "DELETE" })
      .then(() => {
        activeTopup = { ...activeTopup, status: "cancelled" };
        renderTopupDetails(activeTopup);
        showNotice("Đã hủy mã nạp tiền.", "success");
        return loadWallet();
      })
      .catch((error) => showNotice(formatApiError(error), "error"));
  }
});

// Tải lại giao dịch khi người dùng bấm nút hoặc đổi bộ lọc trạng thái.
document.querySelector("#refresh").addEventListener("click", loadPayments);
filter.addEventListener("change", loadPayments);
initializePortal();
