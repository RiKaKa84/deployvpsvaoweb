#!/usr/bin/env bash
# =============================================================================
#  DCOMM — Cập nhật ứng dụng & plugin định kỳ (cron: Chủ nhật 03:30)
#   1. Backup trước khi cập nhật
#   2. Kéo code mới từ GitHub (main)
#   3. Kéo image Docker mới (mongo, redis, minio, node base image) → vá lỗi bảo mật
#   4. Build lại & khởi động; kiểm tra /health
#   5. Lỗi → tự động ROLLBACK về commit cũ
#  Chạy tay:  sudo deploy/update.sh        (FORCE=1 để build lại dù không có commit mới)
# =============================================================================
set -euo pipefail
# Chạy từ bản sao để `git pull` không thay đổi script đang chạy
if [ -z "${DCOMM_UPDATE_COPY:-}" ]; then
  cp "$0" /tmp/dcomm-update.sh && DCOMM_UPDATE_COPY=1 exec bash /tmp/dcomm-update.sh "$@"
fi
APP_DIR="${APP_DIR:-/opt/dcomm}"
cd "$APP_DIR"
log() { echo "[$(date '+%F %T')] $*"; }

log "=== Bắt đầu cập nhật ==="
APP_DIR="$APP_DIR" bash deploy/backup.sh

OLD=$(git rev-parse HEAD)
git fetch origin main
NEW=$(git rev-parse origin/main)

log "Kéo image Docker mới nhất"
docker compose pull --ignore-buildable 2>/dev/null || docker compose pull --ignore-pull-failures || true

if [ "$OLD" = "$NEW" ] && [ "${FORCE:-0}" != "1" ]; then
  log "Code không đổi ($OLD) — chỉ làm mới image nền"
else
  log "Cập nhật code $OLD -> $NEW"
  git pull --ff-only origin main
fi

docker compose build --pull
docker compose up -d --remove-orphans

ok=0
for i in $(seq 1 36); do
  if curl -fsS http://127.0.0.1:8000/health >/dev/null 2>&1; then ok=1; break; fi
  sleep 5
done

if [ "$ok" != "1" ]; then
  log "!!! Backend không khỏe sau cập nhật — ROLLBACK về $OLD"
  git reset --hard "$OLD"
  docker compose up -d --build
  exit 1
fi

if ! grep -qE '^USER_EMAIL=.+' .env 2>/dev/null || ! grep -qE '^PASS_EMAIL=.+' .env 2>/dev/null; then
  log "[!] Chưa cấu hình gửi email OTP — đăng ký tài khoản sẽ báo lỗi. Chạy: sudo bash deploy/setup-mail.sh"
fi

docker image prune -f >/dev/null
log "=== Cập nhật thành công (commit $(git rev-parse --short HEAD)) ==="
