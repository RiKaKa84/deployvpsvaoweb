# Gửi email OTP (đăng ký / quên mật khẩu)

## Luồng hoạt động
1. Người dùng nhập thông tin → `POST /auth/send-mail-otp` → server tạo mã 6 chữ số (`crypto.randomInt`), **gửi email thật** qua SMTP.
2. Người dùng nhập mã + mật khẩu → `POST /auth/signup` kèm `otp` → **server kiểm tra lại** mã rồi mới tạo tài khoản.
3. Quên mật khẩu: cùng cơ chế, mã dùng một lần.

## Cấu hình (file `.env` trên VPS)
| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `USER_EMAIL` / `PASS_EMAIL` | — | Gmail gửi thư + **App Password 16 ký tự** |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | smtp.gmail.com / 587 / false | Đổi sang 465 + `true` nếu VPS chặn 587 |
| `OTP_TTL_SECONDS` | 300 | Mã hết hạn sau 5 phút |
| `OTP_RESEND_SECONDS` | 60 | Thời gian chờ để xin mã mới |
| `OTP_MAX_ATTEMPTS` | 5 | Nhập sai quá số này thì mã bị huỷ |
| `REQUIRE_SIGNUP_OTP` | true | Đăng ký công khai bắt buộc OTP |
| `PROVISION_KEY` | ngẫu nhiên | Chỉ để script tạo tài khoản demo bỏ qua OTP |

Cấu hình nhanh: `sudo bash deploy/setup-mail.sh` (hỏi Gmail + App Password, tự chọn cổng, gửi thư thử).
Kiểm tra lại bất cứ lúc nào: `sudo bash deploy/test-mail.sh ten@gmail.com`.

## Tạo App Password
Google Account → Bảo mật → bật **Xác minh 2 bước** → **Mật khẩu ứng dụng** (myaccount.google.com/apppasswords) → tạo mật khẩu cho "Mail". Không dùng mật khẩu đăng nhập Gmail.

## Xử lý sự cố
| Triệu chứng | Nguyên nhân | Cách xử lý |
|---|---|---|
| Web báo "Hệ thống gửi email chưa được cấu hình" | `USER_EMAIL`/`PASS_EMAIL` trống | `sudo bash deploy/setup-mail.sh` |
| `[LỖI] EAUTH` | Sai App Password / chưa bật 2 bước | Tạo lại App Password |
| `[LỖI] ETIMEDOUT / ECONNECTION` | VPS chặn cổng SMTP | Dùng cổng 465, hoặc SMTP khác (Brevo, SendGrid) |
| Mail không thấy trong hộp thư | Vào Spam | Kiểm tra Spam; xem `logs/backend/audit.log` có `OTP_EMAIL_SENT` |
| "Vui lòng đợi N giây" | Đang trong thời gian chờ gửi lại | Chờ đếm ngược trên form |

Log: `logs/backend/error.log` (lỗi SMTP kèm gợi ý), `logs/backend/audit.log` (`OTP_SENT`, `OTP_SEND_FAILED`, `OTP_INCORRECT`, `SIGNUP_OTP_REJECTED`).

## Các biện pháp bảo mật đã áp dụng
- Không trả mã OTP trong response API (trước đây `send-mail-otp` trả nguyên mã về trình duyệt).
- Kiểm tra OTP ở server khi đăng ký (trước đây chỉ kiểm tra ở giao diện nên bỏ qua được).
- Mã sinh bằng `crypto.randomInt`, 6 chữ số, hết hạn sau 5 phút, dùng một lần, giới hạn 5 lần nhập sai, so sánh hằng thời gian.
- Chờ 60 giây giữa các lần xin mã (theo từng email, không ảnh hưởng người khác); gửi lỗi thì huỷ mã để xin lại ngay.
- Xoá endpoint `POST /mail` (ai cũng gọi được để gửi thư rác) và `GET /otp`.
- Không bao giờ ghi mã OTP ra log; email người nhận được che trong log.
