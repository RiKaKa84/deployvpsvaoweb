#!/usr/bin/env bash
# =============================================================================
#  DCOMM — Phục hồi dữ liệu từ bản sao lưu
#  Dùng:  sudo deploy/restore.sh /var/backups/dcomm/daily/20261210-023000
#         sudo deploy/restore.sh --list        (liệt kê các bản sao lưu)
#  Thêm  --yes  để bỏ qua câu hỏi xác nhận.
# =============================================================================
set -euo pipefail
APP_DIR="${APP_DIR:-/opt/dcomm}"
BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/dcomm}"

if [ "${1:-}" = "--list" ] || [ -z "${1:-}" ]; then
  echo "Các bản sao lưu hiện có:"
  ls -1d "$BACKUP_ROOT"/daily/* "$BACKUP_ROOT"/weekly/* 2>/dev/null || echo "(chưa có)"
  echo; echo "Dùng: $0 <thư-mục-backup> [--yes]"; exit 0
fi
SRC="$1"
[ -d "$SRC" ] || { echo "Không thấy $SRC"; exit 1; }

echo "Kiểm tra toàn vẹn (SHA256)..."
( cd "$SRC" && sha256sum -c SHA256SUMS )

if [ "${2:-}" != "--yes" ]; then
  read -r -p "Dữ liệu hiện tại sẽ bị GHI ĐÈ bằng bản $SRC. Tiếp tục? (gõ YES): " ans
  [ "$ans" = "YES" ] || { echo "Đã hủy."; exit 1; }
fi

cd "$APP_DIR"
echo "Tạo bản backup an toàn trước khi phục hồi..."
APP_DIR="$APP_DIR" bash "$APP_DIR/deploy/backup.sh" || true

echo "Dừng backend & frontend..."
docker compose stop backend frontend

echo "Phục hồi MongoDB..."
docker exec -i dcomm-mongo mongorestore --drop --archive --gzip < "$SRC/mongo-dcomm.archive.gz"

echo "Phục hồi file MinIO..."
docker compose stop minio
MINIO_VOL=$(docker inspect dcomm-minio --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}')
docker run --rm -v "${MINIO_VOL}:/data" -v "$SRC:/backup:ro" alpine \
  sh -c "find /data -mindepth 1 -delete && tar xzf /backup/minio-data.tar.gz -C /data"
docker compose start minio

echo "Khởi động lại dịch vụ..."
docker compose up -d
sleep 10
curl -fsS http://127.0.0.1:8000/health && echo -e "\nPHỤC HỒI THÀNH CÔNG" || echo "Backend chưa sẵn sàng — xem docker compose logs backend"
echo "Ghi chú: file .env của bản sao lưu nằm ở $SRC/env.backup (không tự ghi đè)."
