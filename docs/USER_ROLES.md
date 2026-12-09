# Quản lý & phân quyền người dùng (RBAC)

## Vai trò

| Vai trò | Ai có | Được làm |
|---|---|---|
| `USER` | Mọi tài khoản mới (tự gán khi đăng ký) | Đăng bài, bình luận, nhắn tin, kết bạn, upload file, sửa hồ sơ của mình |
| `ADMIN` | Do admin khác cấp | Tất cả quyền USER, cộng: thống kê, xử lý báo cáo, xóa bài/người dùng, khôi phục, xem giao dịch, **cấp/thu hồi quyền** |
| `BANNED` | Do admin gán | Bị chặn đăng nhập và mọi API cần xác thực (HTTP 403) |

Vai trò lưu trong collection `roles` (MongoDB). Một user có thể có nhiều vai trò.

## Cơ chế kiểm tra

```
Request → JwtAuthGuard (xác thực token + chặn BANNED) → RolesGuard (@Roles(ADMIN)) → Controller → Service
```

- `JwtAuthGuard` / `JwtStrategy`: kiểm tra chữ ký JWT, user còn tồn tại và không bị `BANNED`.
- `RolesGuard` (`src/common/guards/roles.guard.ts`): đọc vai trò **từ database**, không tin dữ liệu client gửi lên. Mọi lần truy cập trái phép đều ghi `PRIVILEGE_DENIED` vào `audit.log`.
- Socket.io: token được **verify chữ ký** (trước đây chỉ giải mã base64, nên có thể giả mạo).
- Frontend `middleware/admin.js` chỉ ẩn giao diện. Quyền thật luôn được backend kiểm tra.

## API quản lý quyền (chỉ ADMIN)

| Method | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/role` | Danh sách vai trò của mọi user |
| GET | `/role/user/:userId` | Vai trò của 1 user |
| PUT | `/role/set-role` | Cấp/thu hồi quyền: `{ "userId": "...", "role": "ADMIN" \| "BANNED", "enabled": true \| false }` |
| * | `/admin/*` | Toàn bộ chức năng quản trị (thống kê, báo cáo, xóa, khôi phục, giao dịch) |

Ví dụ khóa tài khoản:

```bash
curl -X PUT https://api.<domain>/role/set-role \
  -H "Authorization: Bearer <token_admin>" -H "Content-Type: application/json" \
  -d '{"userId":"6571...","role":"BANNED","enabled":true}'
```

## Phiên đăng nhập

- **Đăng xuất mọi thiết bị** (`POST /auth/logout-all`, nút trong trang Bảo mật): ghi mốc `sessionsRevokedAt` và vô hiệu refresh token. Mọi access token phát hành trước mốc đó bị `JwtStrategy` từ chối.
- **Đổi / đặt lại mật khẩu** cũng tự đăng xuất mọi thiết bị.
- Admin khóa/mở khóa tài khoản ngay trên trang **Nhật ký bảo mật** (`/admin/security`). Admin không thể tự khóa mình hoặc tự gỡ quyền ADMIN của mình.

## Tài khoản demo

| Vai trò | Email | Mật khẩu |
|---|---|---|
| ADMIN | `admin@dcomm.vn` | `Admin@Dcomm2026` |
| USER | `user@dcomm.vn` | `User@Dcomm2026` |

`deploy/deploy.sh` tạo hai tài khoản này. Có thể đổi bằng biến `DEMO_ADMIN_PASS`, `DEMO_USER_PASS` khi chạy script. **Đổi mật khẩu sau khi chấm bài.**

## Thay đổi so với mã gốc

| Trước | Sau |
|---|---|
| `POST /role` không cần đăng nhập | Chỉ ADMIN |
| `GET /role` mọi user đăng nhập đều xem được | Chỉ ADMIN |
| `/admin/*` chỉ kiểm tra quyền trong service | Kiểm tra thêm ở guard (2 lớp) |
| `/upload-files/upload` không cần đăng nhập, không giới hạn file | Bắt buộc đăng nhập, whitelist định dạng, tối đa 50MB × 10 file |
| Socket không kiểm tra chữ ký JWT | Verify bằng `JWT_SECRET` |
| `middleware/admin.js` cho qua khi `isAdmin` rỗng | Chỉ cho qua khi `isAdmin === 'true'` |
| Không có cách khóa tài khoản | Vai trò `BANNED` |
