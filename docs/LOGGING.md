# Hệ thống ghi log tự động

## Các nguồn log

| File | Nội dung | Ghi bởi |
|---|---|---|
| `logs/backend/access.log` | Mọi request API: IP thật (CF-Connecting-IP), method, URL, status, thời gian xử lý, quốc gia, userId | `HttpLoggerMiddleware` |
| `logs/backend/audit.log` | Sự kiện bảo mật (bảng dưới) | `AppLogger.audit()` |
| `logs/backend/error.log` | Lỗi 5xx kèm stack trace (client không thấy stack) | `AllExceptionsFilter` |
| `logs/backend/app.log` | Khởi động ứng dụng, log của NestJS | `AppLogger` |
| `/var/log/nginx/dcomm-*.log` | Truy cập tầng Nginx | Nginx |
| `/var/log/dcomm-backup.log`, `dcomm-update.log`, `dcomm-health.log` | Kết quả backup / cập nhật / giám sát | cron |
| Cloudflare → Security → Events | Request bị WAF chặn/thử thách | Cloudflare |

Mọi log ứng dụng ở dạng **JSON Lines**, mỗi dòng một sự kiện, dễ lọc bằng `jq`. Các trường `password`, `otp`, `token`, `authorization`… được che bằng `***` trước khi ghi.

## Sự kiện audit

| Sự kiện | Ý nghĩa |
|---|---|
| `LOGIN_SUCCESS` / `LOGIN_FAILED` | Đăng nhập thành công / thất bại (lý do: EMAIL_NOT_FOUND, WRONG_PASSWORD) |
| `LOGIN_BLOCKED_BANNED` | Tài khoản bị khóa cố đăng nhập |
| `USER_SIGNUP`, `PASSWORD_CHANGED`, `PASSWORD_RESET`, `CHANGE_PASSWORD_FAILED`, `OTP_INCORRECT` | Vòng đời tài khoản |
| `PRIVILEGED_ACCESS` / `PRIVILEGE_DENIED` | Truy cập API admin được phép / bị từ chối |
| `ROLE_CHANGED` | Admin cấp/thu hồi quyền (ai, cho ai, quyền gì) |
| `ACCESS_DENIED` | Response 401/403 |
| `RATE_LIMITED` | IP vượt giới hạn tần suất |
| `INJECTION_ATTEMPT_BLOCKED` | Phát hiện và loại bỏ toán tử NoSQL (`$ne`, `$gt`…) |
| `CORS_BLOCKED` | Request từ domain lạ |
| `UPLOAD_REJECTED` / `FILE_UPLOADED` | Upload bị từ chối / thành công |
| `WS_INVALID_TOKEN` | Kết nối socket với token giả/hết hạn |

## Lưu vào MongoDB & giao diện xem log

Mỗi sự kiện audit còn được lưu vào collection `security_events` (tự xóa sau 180 ngày, TTL index), dùng cho 2 giao diện:

| Giao diện | Đường dẫn | Ai xem |
|---|---|---|
| Bảo mật tài khoản | `/user-setting/security` | Người dùng: điểm an toàn, lần đăng nhập trước, thiết bị đã đăng nhập, lịch sử hoạt động, đổi mật khẩu có đồng hồ độ mạnh, nút **Đăng xuất mọi thiết bị** |
| Nhật ký bảo mật | `/admin/security` | ADMIN: thẻ thống kê, biểu đồ đăng nhập/mối đe dọa theo giờ/ngày, top IP đáng ngờ, top tài khoản bị dò mật khẩu, bảng sự kiện có lọc, khóa/mở khóa tài khoản, trạng thái hệ thống và bản sao lưu gần nhất |

API: `GET /security/me/summary`, `GET /security/me/events`, `POST /auth/logout-all`, `GET /security/admin/events|stats|system|banned` (ADMIN).

## Lưu trữ & xoay vòng

- `logrotate` (`/etc/logrotate.d/dcomm`): xoay hằng ngày, giữ **30 ngày**, nén gzip.
- Log Docker: mỗi container tối đa 5 × 10MB.

## Truy vấn nhanh

```bash
cd /opt/dcomm/logs/backend
tail -f audit.log | jq .                                          # theo dõi realtime
grep LOGIN_FAILED audit.log | jq -r .email | sort | uniq -c | sort -rn | head    # email bị dò mật khẩu nhiều nhất
jq -r 'select(.status>=500) | [.time,.url,.status] | @tsv' access.log | tail     # lỗi 5xx gần đây
jq -r .ip access.log | sort | uniq -c | sort -rn | head                          # IP gọi nhiều nhất
docker compose logs -f backend                                                  # log stdout của container
```
