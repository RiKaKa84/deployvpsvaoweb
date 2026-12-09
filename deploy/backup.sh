#!/usr/bin/env bash
# =============================================================================
#  DCOMM — Sao lưu dữ liệu (chạy tự động 02:30 hằng ngày qua cron)
#  Sao lưu: MongoDB (mongodump) + file upload MinIO + file cấu hình .env
#  Lưu tại: /var/backups/dcomm/daily/<thời-gian>/   (giữ 7 ngày)
#           /var/backups/dcomm/weekly/<thời-gian>/  (bản Chủ nhật, giữ 4 tuần)
#  Tùy chọn off-site: đặt RCLONE_REMOTE (vd: gdrive:dcomm-backup) sau khi `rclone config`.
# =============================================================================
set -euo pipefail
APP_DIR="${APP_DIR:-/opt/dcomm}"
BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/dcomm}"
KEEP_DAILY="${KEEP_DAILY:-7}"
KEEP_WEEKLY_DAYS="${KEEP_WEEKLY_DAYS:-28}"
TS="$(date +%Y%m%d-%H%M%S)"
DEST="$BACKUP_ROOT/daily/$TS"

log() { echo "[$(date '+%F %T')] $*"; }
mkdir -p "$DEST" && chmod 700 "$BACKUP_ROOT"

log "Bắt đầu backup -> $DEST"

# 1) MongoDB
docker exec dcomm-mongo mongodump --db dcomm --archive --gzip > "$DEST/mongo-dcomm.archive.gz"
gzip -t "$DEST/mongo-dcomm.archive.gz"
log "MongoDB OK ($(du -h "$DEST/mongo-dcomm.archive.gz" | cut -f1))"

# 2) MinIO (ảnh, video, file người dùng upload)
MINIO_VOL=$(docker inspect dcomm-minio --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}')
docker run --rm -v "${MINIO_VOL}:/data:ro" -v "$DEST:/backup" alpine \
  tar czf /backup/minio-data.tar.gz -C /data .
gzip -t "$DEST/minio-data.tar.gz"
log "MinIO OK ($(du -h "$DEST/minio-data.tar.gz" | cut -f1))"

# 3) Cấu hình
cp "$APP_DIR/.env" "$DEST/env.backup"
git -C "$APP_DIR" rev-parse HEAD > "$DEST/git-commit.txt" 2>/dev/null || true

# 4) Checksum để kiểm tra toàn vẹn khi phục hồi
( cd "$DEST" && sha256sum * > SHA256SUMS )
chmod -R go-rwx "$DEST"

# 5) Bản tuần (Chủ nhật)
if [ "$(date +%u)" = "7" ]; then
  mkdir -p "$BACKUP_ROOT/weekly"
  cp -a "$DEST" "$BACKUP_ROOT/weekly/$TS"
  log "Đã tạo bản sao lưu tuần"
fi

# 6) Xóa bản cũ
find "$BACKUP_ROOT/daily"  -mindepth 1 -maxdepth 1 -type d -mtime +"$KEEP_DAILY" -exec rm -rf {} +
[ -d "$BACKUP_ROOT/weekly" ] && find "$BACKUP_ROOT/weekly" -mindepth 1 -maxdepth 1 -type d -mtime +"$KEEP_WEEKLY_DAYS" -exec rm -rf {} +

# 7) Off-site (tùy chọn) — quy tắc 3-2-1
if [ -n "${RCLONE_REMOTE:-}" ] && command -v rclone >/dev/null 2>&1; then
  rclone copy "$DEST" "$RCLONE_REMOTE/$TS" && log "Đã đẩy off-site: $RCLONE_REMOTE/$TS"
fi

# 8) Ghi trạng thái backup cho trang Admin (container đọc qua thư mục log)
STATUS_FILE="$APP_DIR/logs/backend/backup-status.json"
{
  echo '{"updatedAt":"'"$(date -Iseconds)"'","items":['
  first=1
  for d in $(ls -1dt "$BACKUP_ROOT"/daily/* "$BACKUP_ROOT"/weekly/* 2>/dev/null | head -20); do
    [ $first -eq 1 ] || echo ','
    first=0
    sz=$(du -sm "$d" | cut -f1)
    echo '{"type":"'"$(basename "$(dirname "$d")")"'","name":"'"$(basename "$d")"'","sizeMB":'"$sz"',"time":"'"$(date -Iseconds -r "$d")"'"}'
  done
  echo ']}'
} > "$STATUS_FILE" 2>/dev/null && chown 1000:1000 "$STATUS_FILE" 2>/dev/null || true

log "Backup hoàn tất: $(du -sh "$DEST" | cut -f1)"
