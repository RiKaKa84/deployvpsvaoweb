#!/usr/bin/env bash
# DCOMM — Giám sát đơn giản (cron 5 phút/lần): backend không phản hồi → khởi động lại & ghi log
APP_DIR="${APP_DIR:-/opt/dcomm}"
if ! curl -fsS --max-time 10 http://127.0.0.1:8000/health >/dev/null 2>&1; then
  echo "[$(date '+%F %T')] backend DOWN -> restart"
  cd "$APP_DIR" && docker compose up -d
fi
DISK=$(df / | awk 'NR==2{gsub("%","");print $5}')
[ "$DISK" -gt 90 ] && echo "[$(date '+%F %T')] CẢNH BÁO: ổ đĩa đã dùng ${DISK}%"
exit 0
