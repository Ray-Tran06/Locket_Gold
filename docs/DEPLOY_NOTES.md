# Ghi chú triển khai Locket Gold Dashboard

## Cập nhật mã nguồn

Chạy tại thư mục gốc của repository:

```powershell
git add docs/
git commit -m "Update Locket Gold dashboard"
git pull --rebase origin main
git push origin main
```

## Chạy Admin Portal

Cài dependencies một lần bằng `npm install`. Mở hai terminal tại thư mục dự án.

Terminal 1 — chạy backend website:

```powershell
npm run dev -- -p 3001
```

Để terminal này tiếp tục chạy. Trong terminal thứ hai, chạy Admin Portal:

```powershell
npm run admin:dev
```

Mở `http://127.0.0.1:3002` để truy cập Admin Portal. Portal chỉ chạy trên máy khi lệnh `npm run admin:dev` đang hoạt động. Lệnh deploy website công khai không tự khởi chạy Admin Portal và giao diện công khai không hiển thị khu vực admin.

## Triển khai website

Cấu hình biến môi trường và database theo `README.md`. Trên Vercel, `npm run build`
tự chạy `prisma migrate deploy` trước khi build Next.js nếu `VERCEL_ENV=production`.
Preview và local build không chạy migration. Cấu hình `DATABASE_URL` trong
Production Environment Variables của Vercel. Với host khác, áp dụng migration
thủ công rồi build và chạy website:

```powershell
npm run build
npm run start
```

## Tài khoản Admin

- Tên đăng nhập được cấu hình bằng `ADMIN_USERNAME` trong `.env`.
- Mật khẩu được cấu hình bằng `ADMIN_PASSWORD` trong `.env`.
- Không lưu mật khẩu hoặc API key vào file note, và không commit `.env` lên Git.
- Sau khi thay đổi thông tin đăng nhập trong `.env`, khởi động lại backend và Admin Portal.
