# Kế hoạch sao lưu & phục hồi dữ liệu

## 1. Phạm vi

| Thành phần | Nội dung | Cách sao lưu |
|---|---|---|
| MongoDB `dcomm` | User, bài viết, bình luận, tin nhắn, vai trò, giao dịch | `mongodump --archive --gzip` |
| MinIO bucket `dcomm` | Ảnh, video, file người dùng upload | `tar.gz` toàn bộ volume |
| Cấu hình | `.env`, commit Git đang chạy | Sao chép file |
| Mã nguồn | Toàn bộ code | GitHub (`RiKaKa84/deployvpsvaoweb`) |

Redis chỉ chứa dữ liệu tạm (cache, phiên socket) nên không cần sao lưu.

## 2. Mục tiêu

- **RPO** (dữ liệu tối đa có thể mất): 24 giờ.
- **RTO** (thời gian phục hồi tối đa): 1 giờ.

## 3. Lịch & lưu giữ (quy tắc 3-2-1)

| Loại | Thời điểm | Lưu giữ | Vị trí |
|---|---|---|---|
| Hằng ngày | 02:30 (cron) | 7 bản | `/var/backups/dcomm/daily/` |
| Hằng tuần | Chủ nhật | 4 bản | `/var/backups/dcomm/weekly/` |
| Trước cập nhật | Mỗi lần chạy `update.sh` | Theo lịch daily | như trên |
| Off-site (khuyến nghị) | Sau mỗi bản | 30 ngày | Google Drive/S3 qua `rclone` (`RCLONE_REMOTE`) |

Mỗi bản sao lưu có file `SHA256SUMS` để kiểm tra toàn vẹn. Thư mục backup có quyền `700`, chỉ root đọc được.

## 4. Lệnh thao tác

```bash
# Sao lưu ngay
sudo /opt/dcomm/deploy/backup.sh

# Xem các bản sao lưu
sudo /opt/dcomm/deploy/restore.sh --list

# Phục hồi (tự kiểm tra SHA256, tự backup trạng thái hiện tại trước khi ghi đè)
sudo /opt/dcomm/deploy/restore.sh /var/backups/dcomm/daily/20261210-023000

# Nhật ký
tail -f /var/log/dcomm-backup.log
```

Bật sao lưu off-site:

```bash
sudo apt install rclone && rclone config          # tạo remote tên "gdrive"
echo 'RCLONE_REMOTE=gdrive:dcomm-backup' | sudo tee -a /etc/environment
```

## 5. Kịch bản phục hồi

| Sự cố | Cách xử lý |
|---|---|
| Xóa nhầm dữ liệu / bị phá hoại DB | `restore.sh <bản gần nhất trước sự cố>` |
| Cập nhật lỗi | `update.sh` tự rollback; hoặc `git reset --hard <commit>` rồi `docker compose up -d --build` |
| Mất VPS | VPS mới → chạy `deploy.sh` → copy bản backup off-site vào `/var/backups/dcomm/daily/` → `restore.sh` → khôi phục `.env` từ `env.backup` |
| Lộ secret | Đổi giá trị trong `.env`, chạy `docker compose up -d` (JWT mới sẽ đăng xuất mọi phiên) |

## 6. Diễn tập

Mỗi tháng phục hồi thử một bản sao lưu lên môi trường localhost (`docker compose up`, rồi `mongorestore`), kiểm tra đăng nhập và xem ảnh. Ghi kết quả vào bảng:

| Ngày | Bản sao lưu | Thời gian phục hồi | Kết quả | Người thực hiện |
|---|---|---|---|---|
| | | | | |
