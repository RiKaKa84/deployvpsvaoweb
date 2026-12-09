#!/usr/bin/env bash
# =============================================================================
#  DCOMM — Kiểm tra gửi email OTP
#    sudo bash deploy/test-mail.sh [email_nhận_thư_thử]
#  Không đưa email → chỉ kiểm tra đăng nhập SMTP; có email → gửi thêm 1 thư thử.
# =============================================================================
set -uo pipefail
APP_DIR="${APP_DIR:-/opt/dcomm}"
cd "$APP_DIR"
TO="${1:-}"

echo "==> 1/2 Kiểm tra VPS có ra được cổng SMTP không"
HOST="$(grep -E '^SMTP_HOST=' .env | cut -d= -f2- || true)"; HOST="${HOST:-smtp.gmail.com}"
for p in 587 465; do
  if timeout 6 bash -c "exec 3<>/dev/tcp/${HOST}/${p}" 2>/dev/null; then
    echo "   cổng ${p}: MỞ"
  else
    echo "   cổng ${p}: BỊ CHẶN hoặc không phản hồi"
  fi
done

echo "==> 2/2 Đăng nhập SMTP bằng cấu hình trong container backend"
docker compose exec -T backend node - "$TO" < deploy/smtp-check.js
RC=$?
echo
echo "Log gửi OTP gần đây của backend:"
docker compose logs --tail=200 backend 2>/dev/null | grep -E "OTP_EMAIL|MailService" | tail -8 || true
exit $RC
