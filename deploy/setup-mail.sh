#!/usr/bin/env bash
# =============================================================================
#  DCOMM — Bật gửi email OTP (đăng ký / quên mật khẩu)
#    sudo bash deploy/setup-mail.sh
#  Hỏi Gmail + App Password, tự chọn cổng SMTP mà VPS ra được (587 hoặc 465),
#  ghi vào .env, khởi động lại backend và gửi thư thử để xác nhận.
#
#  Chạy không cần hỏi:  GMAIL_USER=ten@gmail.com GMAIL_APP_PASSWORD='abcd efgh ijkl mnop' \
#                       sudo -E bash deploy/setup-mail.sh
#  Dùng SMTP khác (Brevo, SendGrid...):  SMTP_HOST=smtp-relay.brevo.com SMTP_PORT=587 sudo -E bash deploy/setup-mail.sh
# =============================================================================
set -euo pipefail
APP_DIR="${APP_DIR:-/opt/dcomm}"
cd "$APP_DIR"
[ -f .env ] || { echo "Không thấy $APP_DIR/.env — hãy chạy deploy/deploy.sh trước."; exit 1; }

# Ghi/ghi đè KEY=VALUE trong .env (không dùng sed với giá trị người dùng nhập)
set_env() {
  local k="$1" v="$2" tmp; tmp="$(mktemp)"
  grep -v "^${k}=" .env > "$tmp" || true
  printf '%s=%s\n' "$k" "$v" >> "$tmp"
  cat "$tmp" > .env; rm -f "$tmp"; chmod 600 .env
}
# Chỉ thêm nếu chưa có (không đè giá trị đã cấu hình)
ensure_env() { grep -q "^$1=" .env || set_env "$1" "$2"; }

USER_IN="${GMAIL_USER:-}"
PASS_IN="${GMAIL_APP_PASSWORD:-}"
if [ -z "$USER_IN" ]; then read -rp "Gmail dùng để gửi OTP (vd: ten@gmail.com): " USER_IN; fi
if [ -z "$PASS_IN" ]; then
  echo "App Password: Google Account → Bảo mật → bật Xác minh 2 bước → Mật khẩu ứng dụng (myaccount.google.com/apppasswords)"
  read -rsp "Dán App Password 16 ký tự (không hiện khi gõ): " PASS_IN; echo
fi
USER_IN="$(echo "$USER_IN" | tr -d '[:space:]')"
PASS_IN="$(echo "$PASS_IN" | tr -d '[:space:]')"

[[ "$USER_IN" =~ ^[^@]+@[^@]+\.[^@]+$ ]] || { echo "[x] Email không hợp lệ."; exit 1; }
[ -n "$PASS_IN" ] || { echo "[x] Chưa nhập App Password."; exit 1; }
HOST="${SMTP_HOST:-smtp.gmail.com}"
if [ "$HOST" = "smtp.gmail.com" ] && [ "${#PASS_IN}" -ne 16 ]; then
  echo "[!] App Password của Gmail gồm đúng 16 ký tự (đang có ${#PASS_IN}). Nếu bạn đang dán MẬT KHẨU ĐĂNG NHẬP Gmail thì sẽ bị từ chối."
  read -rp "    Vẫn tiếp tục? (y/N) " yn; [[ "$yn" =~ ^[Yy]$ ]] || exit 1
fi

can_connect() { timeout 6 bash -c "exec 3<>/dev/tcp/$1/$2" 2>/dev/null; }

if [ -n "${SMTP_PORT:-}" ]; then
  PORT="$SMTP_PORT"; SECURE="${SMTP_SECURE:-$([ "$PORT" = 465 ] && echo true || echo false)}"
elif can_connect "$HOST" 587; then PORT=587; SECURE=false
elif can_connect "$HOST" 465; then PORT=465; SECURE=true
else
  echo "[x] VPS không kết nối được ${HOST} ở cả cổng 587 và 465 (nhà cung cấp VPS đang chặn SMTP đi)."
  echo "    Cách xử lý: mở ticket xin mở cổng 587/465, hoặc dùng dịch vụ SMTP khác (Brevo, SendGrid, Mailgun):"
  echo "    SMTP_HOST=smtp-relay.brevo.com SMTP_PORT=587 sudo -E bash deploy/setup-mail.sh"
  exit 2
fi
echo "==> Dùng ${HOST}:${PORT} ($([ "$SECURE" = true ] && echo SSL || echo STARTTLS))"

set_env USER_EMAIL "$USER_IN"
set_env PASS_EMAIL "$PASS_IN"
set_env SMTP_HOST "$HOST"
set_env SMTP_PORT "$PORT"
set_env SMTP_SECURE "$SECURE"
ensure_env MAIL_FROM_NAME DCOMM
ensure_env OTP_TTL_SECONDS 300
ensure_env OTP_RESEND_SECONDS 60
ensure_env OTP_MAX_ATTEMPTS 5
ensure_env REQUIRE_SIGNUP_OTP true
ensure_env PROVISION_KEY "$(openssl rand -hex 24)"

echo "==> Khởi động lại backend với cấu hình mới"
docker compose up -d backend
for i in $(seq 1 30); do
  curl -fsS http://127.0.0.1:8000/health >/dev/null 2>&1 && break
  sleep 3
done

echo "==> Gửi thư thử tới ${USER_IN}"
if APP_DIR="$APP_DIR" bash deploy/test-mail.sh "$USER_IN"; then
  echo
  echo "=== XONG: hệ thống đã gửi được email OTP. Thử đăng ký trên website, mã sẽ về Gmail trong vài giây. ==="
else
  echo
  echo "[x] Gửi thử chưa thành công — đọc dòng [LỖI] và gợi ý ở trên, sửa rồi chạy lại: sudo bash deploy/setup-mail.sh"
  exit 1
fi
