# Cập nhật phần mềm định kỳ & cập nhật ứng dụng/plugin

## 1. Các lớp cập nhật

| Lớp | Công cụ | Tần suất | Tự động? |
|---|---|---|---|
| Hệ điều hành (Ubuntu: kernel, OpenSSL, Nginx…) | `unattended-upgrades` | Hằng ngày (bản vá bảo mật) | Có |
| Docker image nền (mongo:6, redis:7, minio, node:18-alpine) | `deploy/update.sh` (`docker compose pull` + `build --pull`) | Chủ nhật 03:30 | Có |
| Mã nguồn ứng dụng (backend + frontend) | `deploy/update.sh` (`git pull` từ `main`) | Chủ nhật 03:30, hoặc chạy tay khi cần | Có |
| Thư viện npm (plugin) | Dependabot tạo Pull Request | Thứ 7 hằng tuần | Bán tự động (người duyệt PR) |
| Quét lỗ hổng thư viện | GitHub Actions `security-audit.yml` (`npm audit`) | Mỗi lần push + thứ 2 hằng tuần | Có |
| Cloudflare WAF Managed Rules | Cloudflare tự cập nhật | Liên tục | Có |

> **Kích hoạt Dependabot & GitHub Actions:** copy `deploy/github/dependabot.yml` → `.github/dependabot.yml` và `deploy/github/workflows/security-audit.yml` → `.github/workflows/security-audit.yml`, rồi commit (hoặc tạo file trực tiếp trên GitHub: *Add file → Create new file*).

## 2. Quy trình cập nhật an toàn (`update.sh`)

1. Sao lưu toàn bộ dữ liệu.
2. Kéo code mới và image mới.
3. Build lại và khởi động.
4. Kiểm tra `GET /health` trong 3 phút.
5. Nếu lỗi: **tự động rollback** về commit trước và build lại.

Nhật ký: `/var/log/dcomm-update.log`.

## 3. Quy trình cập nhật thư viện (plugin)

1. Dependabot mở PR (ví dụ `bump axios from 1.x to 1.y`).
2. GitHub Actions chạy `npm ci && npm run build` cho backend.
3. Thành viên nhóm đọc changelog, chạy thử ở localhost (`docker compose up -d --build`).
4. Merge vào `main`. Chủ nhật, `update.sh` tự đưa lên VPS (hoặc chạy tay `sudo /opt/dcomm/deploy/update.sh`).

Thời hạn xử lý: Critical 48 giờ · High 7 ngày · Moderate/Low trong lần cập nhật tháng.

## 4. Lệnh hữu ích

```bash
sudo /opt/dcomm/deploy/update.sh                 # cập nhật ngay
sudo FORCE=1 /opt/dcomm/deploy/update.sh          # build lại dù không có commit mới
sudo unattended-upgrade --dry-run -d              # xem gói OS sẽ được vá
cd backend_dcom && npm outdated && npm audit      # kiểm tra thư viện ở máy dev
```

## 5. Nhật ký cập nhật

| Ngày | Thành phần | Phiên bản cũ → mới | Lý do | Kết quả |
|---|---|---|---|---|
| 10/12/2026 | Backend | — | Thêm validation, RBAC, logging, rate limit | Thành công |
| | | | | |
