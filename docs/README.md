# Locket Gold Reseller Dashboard

Web Dashboard quản lý dịch vụ **Locket Gold** (Next.js 14 App Router, TypeScript, TailwindCSS, shadcn/ui, TanStack Query, Zustand, React Hook Form + Zod, Axios).

## Hướng dẫn chạy dự án

1. Cài đặt dependencies:
   ```bash
   npm install
   ```
2. Kiểm tra file `.env.local`:
   ```env
   NEXT_PUBLIC_API_BASE_URL=https://caidat.xyz/api/v1
   NEXT_PUBLIC_USE_MOCK=false
   ```
3. Khởi chạy môi trường dev:
   ```bash
   npm run dev
   ```
4. Truy cập `http://localhost:3000/settings` và nhập **Bearer API Key** của bạn để bắt đầu sử dụng.

## Thanh toán website

Luồng thanh toán website dùng PostgreSQL và Prisma. Cấu hình các biến server-side trong
`.env` (được Git bỏ qua; Prisma CLI và Next.js đều đọc được; không đưa các giá trị bí mật vào
client). Có thể dùng `.env.example` làm mẫu:

```env
DATABASE_URL="postgresql://..."
BOT_BASE_URL="https://caidat.xyz/api/v1"
BOT_API_KEY="..."
ADMIN_USERNAME="..."
ADMIN_PASSWORD="..."
ADMIN_SESSION_SECRET="..."
```

`ADMIN_SESSION_SECRET` cần ít nhất 32 byte ngẫu nhiên. Sau khi cấu hình database và biến môi
trường, chạy:

```bash
npm run db:generate
npm run db:migrate
npm run dev
```

Trên Vercel, `npm run build` áp dụng các migration Prisma trước khi build Next.js
chỉ khi `VERCEL_ENV` chính xác là `production`; Preview và local build sẽ bỏ qua
migration. Cấu hình `DATABASE_URL` trong Production Environment Variables của
Vercel. Với host production khác, chạy `npm run db:deploy` trước khi khởi động app.

Giá do website quyết định: gói `year` là **59.000đ**, gói `vv` là **150.000đ**. Sau khi tạo
giao dịch, khách chuyển khoản theo số tiền và nội dung riêng hiển thị trong hộp thoại. QR
Techcombank hiện tại chỉ chứa thông tin tài khoản; cần nhập số tiền và nội dung giao dịch trên
ứng dụng ngân hàng. Khách bấm nút hoặc gửi ảnh chuyển khoản không làm giao dịch được xác nhận.

Admin portal là ứng dụng riêng, chỉ khởi chạy thủ công trên máy quản trị: chạy website/backend
bằng `npm run dev -- -p 3001`, mở terminal thứ hai chạy `npm run admin:dev`, rồi mở
`http://127.0.0.1:3002`. Lệnh chạy website production không khởi chạy Admin Portal; trang công
khai không có nút quản trị hoặc nạp tiền. Nạp tiền ví đại lý nằm trong tab **Nạp tiền ví đại lý**
của Admin Portal. Portal gồm tổng quan số dư/gói/giao dịch, quản lý thanh toán, danh sách Accounts
và các công cụ DNS, ghi chú, Photobooth, AI Key, cá nhân hóa. Các đường dẫn `/dashboard`,
`/accounts` và `/wallet` trên website công khai chuyển về trang chủ; các trang tương ứng chỉ có
trong Admin Portal chạy riêng. Portal proxy request qua backend website đang chạy tại cổng 3001;
có thể đổi URL backend bằng biến môi trường `ADMIN_API_ORIGIN`. Đăng nhập bằng `ADMIN_USERNAME`
và `ADMIN_PASSWORD` trong `.env`.
API Key của đại lý được cấu hình cố định trên máy chủ bằng `LOCKET_API_KEY` hoặc `BOT_API_KEY`;
portal chỉ hiển thị trạng thái kết nối và không yêu cầu nhập hoặc lưu key trong trình duyệt.
Admin kiểm tra tiền đã thực sự vào tài khoản rồi mới bấm **Duyệt và kích hoạt**. Khi đó server
mới gọi API bot bằng `BOT_API_KEY`; API bot trừ phí gói
bot hiện hành (10.000đ cho `year`, 30.000đ cho `vv`) từ ví bot, không phải tiền website của
khách. Admin có thể từ chối giao dịch đang chờ hoặc thử lại giao dịch lỗi; lần thử lại giữ
nguyên idempotency key để hạn chế tạo đơn bot trùng.
Admin portal lưu lịch sử các lần đổi trạng thái và thao tác xóa mềm. Giao dịch thất bại có thể
được chuyển vào mục **Đã xóa** mà không xóa khỏi database. Lịch sử chỉ được ghi nhận từ khi
migration này được áp dụng, nên giao dịch cũ có thể chưa có sự kiện lịch sử.
`BOT_API_KEY` là tên biến ưu tiên; hệ thống cũng hỗ trợ `LOCKET_API_KEY` nếu deployment cũ đã
cấu hình key đó ở phía server.
Trong development, nếu chưa có `ADMIN_SESSION_SECRET`, ứng dụng có thể dẫn xuất secret phiên
từ API key server-side đủ độ dài; production luôn yêu cầu `ADMIN_SESSION_SECRET` riêng.

State machine:

```text
pending -> approved -> processing -> completed
                                  \-> failed -> approved (admin retry)
pending -> rejected
```

Khách chỉ xem được giao dịch bằng cookie guest `HttpOnly` đã ký trên server; admin routes luôn
kiểm tra admin session phía server. Trạng thái được cập nhật từ API bot và DNS chỉ hiển thị khi
giao dịch hoàn tất. Server poll trạng thái đơn trong tối đa khoảng 3 phút; hết thời gian sẽ
chuyển giao dịch sang `failed` để admin có thể kiểm tra và thử lại.

Chạy kiểm thử thanh toán bằng `npm test`.

## Toàn bộ 7 Module API đã tích hợp

1. **Ví số dư, Gói cước & VietQR**: `GET /me`, `GET /plans`, `GET /wallet/history`, `POST /wallet/topups`, `GET /wallet/topups/<code>`, `DELETE /wallet/topups/<code>`.
2. **Tra cứu, Đơn hàng, Dùng thử & DNS**: `GET /lookup`, `POST /orders` (kèm `Idempotency-Key`), `GET /orders`, `GET /orders/<code>`, `POST /trials`, `GET /accounts`, `GET /accounts/<u>`, `GET /accounts/<u>/dns`, `POST /accounts/<u>/dns/rotate`.
3. **Ghi chú ghim & Ghi chú riêng**: `POST / DELETE /accounts/<u>/pinned-note`, `POST /accounts/<u>/pinned-note/effect`, `GET / POST / PUT / DELETE /accounts/<u>/notes`, `POST /accounts/<u>/notes/effect`.
4. **Khung Photobooth**: `GET / POST / DELETE /accounts/<u>/frames`, `PUT /accounts/<u>/frames/<id>`, `POST /accounts/<u>/frames/<id>/preview`.
5. **Cloudflare AI Key HD**: `GET / POST / DELETE /accounts/<u>/ai-key`, `POST /accounts/<u>/ai-key/test`.
6. **Cá nhân hóa & Ngày Gold**: `GET / PUT /accounts/<u>/preferences`, `POST /accounts/<u>/gold-since`, `GET /accounts/<u>/preferences/preview`.
7. **Góc Vui & XP**: `GET /fun`, `POST /fun/checkin`, `POST /fun/restore-streak`, `GET /fun/quiz`, `POST /fun/quiz/answer`, `POST /fun/redeem`.
