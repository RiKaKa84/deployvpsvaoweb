# Chính sách bảo mật & nâng cao nhận thức — Mạng xã hội DCOMM

Phiên bản 1.0 · Áp dụng cho: thành viên nhóm phát triển, quản trị viên (admin) và người dùng của DCOMM.

## 1. Mục tiêu

- Bảo vệ **tính bí mật** (dữ liệu cá nhân, tin nhắn, mật khẩu), **tính toàn vẹn** (bài viết, giao dịch, phân quyền) và **tính sẵn sàng** (website hoạt động liên tục) của hệ thống.
- Tuân thủ Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân và Luật An ninh mạng 2018.

## 2. Phân loại dữ liệu

| Mức | Ví dụ | Biện pháp |
|---|---|---|
| Bí mật | Mật khẩu (đã hash bcrypt), JWT secret, file `.env`, mật khẩu MinIO, bản sao lưu | Không commit lên Git, quyền file 600, chỉ root đọc được |
| Nội bộ | Email người dùng, tin nhắn riêng, log audit | Chỉ truy cập qua API có xác thực; log tự che (mask) mật khẩu/token |
| Công khai | Bài viết công khai, ảnh đại diện | Phục vụ qua Cloudflare CDN |

## 3. Kiểm soát truy cập (tóm tắt — chi tiết ở `USER_ROLES.md`)

- Nguyên tắc **đặc quyền tối thiểu**: tài khoản mới chỉ có vai trò `USER`.
- Chỉ `ADMIN` mới cấp/thu hồi quyền và khóa tài khoản (`BANNED`). Mọi thay đổi quyền đều ghi vào `audit.log`.
- Container backend chạy bằng user `node` (không phải root). Cơ sở dữ liệu, Redis, MinIO chỉ lắng nghe `127.0.0.1`.

## 4. Quy định mật khẩu

- Tối thiểu 8 ký tự, tối đa 64 ký tự, gồm chữ cái, chữ số và ký tự đặc biệt (`@$!%*#?&`). Quy tắc này được kiểm tra ở **cả frontend và backend**.
- Mật khẩu lưu dưới dạng **bcrypt** (cost 12 trên production), không bao giờ ghi vào log.
- Không dùng lại mật khẩu ở dịch vụ khác. Đổi mật khẩu ngay khi nghi lộ.
- Mật khẩu root VPS, Cloudflare và GitHub: dùng trình quản lý mật khẩu, bật xác thực 2 lớp (2FA).

## 5. Quy định cho nhóm phát triển

1. Không commit secret (`.env`, key, token) lên GitHub. `.gitignore` đã chặn `.env`. Lỡ commit thì **đổi secret ngay**; xóa commit là chưa đủ.
2. Mọi đầu vào từ người dùng phải đi qua DTO có `class-validator` (backend) và validator (frontend `assets/validators.js`).
3. Không dùng `v-html` với dữ liệu người dùng; nếu bắt buộc thì dùng `escapeHtml()`.
4. Không tắt `ValidationPipe`, `RolesGuard`, rate limit hay WAF để "chạy cho nhanh".
5. Pull Request cập nhật thư viện từ Dependabot phải được xem và merge trong vòng 7 ngày (lỗ hổng mức Critical: 48 giờ).
6. Không chia sẻ tài khoản admin; mỗi người một tài khoản riêng để audit log truy vết được.

## 6. Quy định cho quản trị viên

- Đăng nhập VPS qua SSH; Fail2ban tự chặn 24 giờ sau 4 lần sai. Khuyến nghị chuyển sang SSH key và tắt đăng nhập bằng mật khẩu.
- Kiểm tra `audit.log` hằng tuần: `LOGIN_FAILED` dồn dập, `PRIVILEGE_DENIED`, `INJECTION_ATTEMPT_BLOCKED`, `RATE_LIMITED`.
- Kiểm tra mục **Security → Events** trên Cloudflare hằng tuần.
- Thử phục hồi từ bản sao lưu mỗi tháng (xem `BACKUP_RECOVERY_PLAN.md`).

## 7. Nâng cao nhận thức người dùng

Nội dung hiển thị/hướng dẫn cho người dùng:

- **Lừa đảo (phishing):** DCOMM không bao giờ hỏi mật khẩu hay mã OTP qua tin nhắn hoặc email. Chỉ đăng nhập tại đúng tên miền chính thức (có ổ khóa HTTPS).
- **Mã OTP** chỉ dùng để xác minh và hết hạn sau 5 phút. Không đưa OTP cho bất kỳ ai.
- **Đường link lạ** trong tin nhắn: không bấm, hãy báo cáo (Report) tài khoản gửi.
- **Thông tin cá nhân:** hạn chế đăng số CCCD, địa chỉ nhà, số tài khoản ngân hàng lên bài viết công khai.
- **Báo cáo vi phạm:** dùng chức năng *Report post / Report user*. Admin xử lý trong vòng 24 giờ.

### Kế hoạch đào tạo nội bộ

| Thời điểm | Nội dung | Hình thức |
|---|---|---|
| Khi tham gia dự án | Đọc tài liệu này, OWASP Top 10, cách dùng `.env` | Tự học, ký xác nhận |
| Hằng quý | Diễn tập phishing, ôn lại quy trình sự cố | Họp nhóm 30 phút |
| Sau mỗi sự cố | Rút kinh nghiệm (post-mortem) | Biên bản |

## 8. Quy trình ứng phó sự cố

1. **Phát hiện:** cảnh báo từ Cloudflare, `audit.log`/`error.log`, `healthcheck.sh` hoặc người dùng báo.
2. **Khoanh vùng:** bật *Under Attack Mode* trên Cloudflare; khóa tài khoản nghi vấn (`PUT /role/set-role` với `BANNED`); chặn IP bằng Cloudflare WAF.
3. **Xử lý:** vá lỗi, đổi toàn bộ secret bị ảnh hưởng (JWT secret: mọi phiên đăng nhập sẽ bị đăng xuất).
4. **Phục hồi:** `deploy/restore.sh` từ bản sao lưu sạch gần nhất.
5. **Báo cáo:** thông báo người dùng bị ảnh hưởng trong 72 giờ (theo NĐ 13/2023), lập biên bản.

## 9. Ánh xạ OWASP Top 10 (2021)

| Rủi ro | Biện pháp trong DCOMM |
|---|---|
| A01 Broken Access Control | `JwtAuthGuard` + `RolesGuard` (ADMIN), chặn tài khoản `BANNED`, API `/role` chỉ dành cho admin |
| A02 Cryptographic Failures | HTTPS bắt buộc (Cloudflare + HSTS), bcrypt, JWT secret ngẫu nhiên 48 byte |
| A03 Injection | `ValidationPipe` + DTO, `SanitizeMiddleware` lọc toán tử `$` và thẻ/thuộc tính HTML nguy hiểm, frontend hiển thị nội dung qua `v-safe-html` (whitelist) thay cho `v-html` để chống XSS, Cloudflare Managed Rules |
| A04 Insecure Design | Rate limit 3 lớp (Cloudflare → Nginx → backend), OTP hết hạn 5 phút |
| A05 Security Misconfiguration | Swagger tắt trên production, port nội bộ bind 127.0.0.1, header bảo mật, `server_tokens off` |
| A06 Vulnerable Components | Dependabot, `npm audit` (GitHub Actions), `update.sh` hằng tuần, unattended-upgrades |
| A07 Identification & Auth Failures | Thông báo lỗi đăng nhập chung, giới hạn 10 lần/phút, Fail2ban cho SSH |
| A08 Software & Data Integrity | Backup có SHA256, rollback tự động khi cập nhật lỗi |
| A09 Logging & Monitoring Failures | access/audit/error log, logrotate 30 ngày, healthcheck 5 phút |
| A10 SSRF | Backend không tải URL do người dùng cung cấp; MinIO chỉ cho phép GET từ bên ngoài |
