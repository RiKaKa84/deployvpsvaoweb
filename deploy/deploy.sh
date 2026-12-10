#!/usr/bin/env bash
# =============================================================================
#  DCOMM — Script triển khai tự động lên VPS (Ubuntu 20.04/22.04/24.04, Debian 11/12)
#
#  Cách chạy (SSH vào VPS bằng tài khoản root):
#    curl -fsSL https://raw.githubusercontent.com/RiKaKa84/deployvpsvaoweb/main/deploy/deploy.sh -o deploy.sh
#    sudo DOMAIN=trieubaokhanh.id.vn bash deploy.sh
#
#  Script làm:
#   1. Cập nhật hệ điều hành, cài Docker, Nginx, UFW, Fail2ban, unattended-upgrades
#   2. Clone code, tạo .env với secret ngẫu nhiên
#   3. Build & chạy toàn bộ dịch vụ bằng Docker Compose
#   4. Cấu hình Nginx reverse proxy + SSL (Cloudflare Origin cert hoặc self-signed) + header bảo mật
#   5. Tường lửa: chỉ mở SSH; HTTP/HTTPS chỉ nhận từ dải IP Cloudflare (chống bypass WAF)
#   6. Log tự động + logrotate, backup hằng ngày, cập nhật phần mềm định kỳ (cron)
#   7. Tạo tài khoản demo (admin + user)
#  Chạy lại script nhiều lần an toàn (idempotent).
# =============================================================================
set -euo pipefail

DOMAIN="${DOMAIN:-trieubaokhanh.id.vn}"
REPO_URL="${REPO_URL:-https://github.com/RiKaKa84/deployvpsvaoweb.git}"
BRANCH="${BRANCH:-main}"
APP_DIR="${APP_DIR:-/opt/dcomm}"
CF_ONLY="${CF_ONLY:-1}"   # 1 = chỉ nhận HTTP/HTTPS từ Cloudflare
SSH_PORT="${SSH_PORT:-22}"
DEMO_ADMIN_EMAIL="${DEMO_ADMIN_EMAIL:-admin@dcomm.vn}"
DEMO_ADMIN_PASS="${DEMO_ADMIN_PASS:-Admin@Dcomm2026}"
DEMO_USER_EMAIL="${DEMO_USER_EMAIL:-user@dcomm.vn}"
DEMO_USER_PASS="${DEMO_USER_PASS:-User@Dcomm2026}"

log()  { echo -e "\n\033[1;32m==> $*\033[0m"; }
warn() { echo -e "\033[1;33m[!] $*\033[0m"; }
die()  { echo -e "\033[1;31m[x] $*\033[0m"; exit 1; }

[ "$(id -u)" -eq 0 ] || die "Hãy chạy bằng root: sudo bash deploy.sh"
export DEBIAN_FRONTEND=noninteractive

# -----------------------------------------------------------------------------
log "1/9 Swap (tránh hết RAM khi build frontend)"
if ! swapon --show | grep -q . && [ "$(free -m | awk '/Mem:/{print $2}')" -lt 4000 ]; then
  fallocate -l 4G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=4096
  chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# -----------------------------------------------------------------------------
log "2/9 Cập nhật hệ điều hành & cài gói cần thiết"
apt-get update -y
apt-get -o Dpkg::Options::="--force-confold" upgrade -y
apt-get install -y ca-certificates curl git nginx ufw fail2ban unattended-upgrades \
  apt-listchanges logrotate cron openssl jq gzip

if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker
docker compose version >/dev/null 2>&1 || apt-get install -y docker-compose-plugin

# -----------------------------------------------------------------------------
log "3/9 Lấy mã nguồn vào $APP_DIR"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" fetch --all --prune
  git -C "$APP_DIR" checkout "$BRANCH"
  git -C "$APP_DIR" pull --ff-only origin "$BRANCH"
else
  git clone -b "$BRANCH" "$REPO_URL" "$APP_DIR"
fi
cd "$APP_DIR"
git config core.fileMode false
chmod +x deploy/*.sh

# -----------------------------------------------------------------------------
log "4/9 Tạo file .env (secret ngẫu nhiên, chỉ root đọc được)"
rnd() { openssl rand -hex "${1:-32}"; }
if [ ! -f .env ]; then
  cat > .env <<EOF
NODE_ENV=production
SWAGGER_ENABLED=false
AUTH_RATE_LIMIT=10
API_RATE_LIMIT=300

JWT_SECRET=$(rnd 48)
JWT_REFRESH_TOKEN_SECRET_KEY=$(rnd 48)
JWT_EXPIRES_IN=1d
JWT_REFRESH_TOKEN_EXPIRES_IN=7d
SALT=12
SALT_CRYPTO=$(rnd 16)
TOTP_ENCRYPTION_KEY=$(rnd 32)

# Gửi OTP đăng ký / quên mật khẩu — điền bằng: sudo bash deploy/setup-mail.sh
USER_EMAIL=
PASS_EMAIL=
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
MAIL_FROM_NAME=DCOMM
OTP_TTL_SECONDS=300
OTP_RESEND_SECONDS=60
OTP_MAX_ATTEMPTS=5
REQUIRE_SIGNUP_OTP=true
PROVISION_KEY=$(rnd 24)
CLIENT_ID=
CLIENT_SECRET=

FE_URL=https://${DOMAIN},https://www.${DOMAIN}
BE_URL=https://api.${DOMAIN}

MINIO_ROOT_USER=dcomm$(rnd 4)
MINIO_ROOT_PASSWORD=$(rnd 24)
BUCKETS=dcomm
AWS_S3_PUBLIC_URL=https://storage.${DOMAIN}

API_HOST=https://api.${DOMAIN}
EOF
  echo "   -> Đã tạo .env mới"
else
  echo "   -> Giữ nguyên .env đã có"
fi
chmod 600 .env

mkdir -p logs/backend
chown -R 1000:1000 logs/backend   # user 'node' trong container

# -----------------------------------------------------------------------------
log "5/9 Build & chạy Docker Compose (lần đầu mất 5-15 phút)"
docker compose pull --ignore-buildable 2>/dev/null || docker compose pull --ignore-pull-failures || true
docker compose up -d --build --remove-orphans

# -----------------------------------------------------------------------------
log "6/9 Nginx reverse proxy + SSL"
SSL_DIR=/etc/ssl/dcomm
mkdir -p "$SSL_DIR"
if [ -s "$SSL_DIR/origin.pem" ] && [ -s "$SSL_DIR/origin.key" ]; then
  echo "   -> Dùng Cloudflare Origin Certificate có sẵn ($SSL_DIR/origin.pem)"
else
  echo "   -> Tạo chứng chỉ self-signed cho origin (Cloudflare SSL mode: Full)"
  openssl req -x509 -nodes -newkey rsa:2048 -days 3650 \
    -keyout "$SSL_DIR/origin.key" -out "$SSL_DIR/origin.pem" \
    -subj "/CN=${DOMAIN}" \
    -addext "subjectAltName=DNS:${DOMAIN},DNS:*.${DOMAIN}" >/dev/null 2>&1
fi
chmod 600 "$SSL_DIR/origin.key"

# Dải IP Cloudflare → lấy IP thật của người dùng (CF-Connecting-IP)
CF_V4=$(curl -fsS https://www.cloudflare.com/ips-v4 || true)
CF_V6=$(curl -fsS https://www.cloudflare.com/ips-v6 || true)
[ -n "$CF_V4" ] || CF_V4=$(cat deploy/cloudflare-ips-v4.txt)
[ -n "$CF_V6" ] || CF_V6=$(cat deploy/cloudflare-ips-v6.txt)
{
  echo "# Tự sinh bởi deploy.sh — dải IP Cloudflare"
  for ip in $CF_V4 $CF_V6; do echo "set_real_ip_from $ip;"; done
  echo "real_ip_header CF-Connecting-IP;"
} > /etc/nginx/conf.d/cloudflare-realip.conf

sed "s/__DOMAIN__/${DOMAIN}/g" deploy/nginx/dcomm.conf > /etc/nginx/sites-available/dcomm.conf
ln -sf /etc/nginx/sites-available/dcomm.conf /etc/nginx/sites-enabled/dcomm.conf
rm -f /etc/nginx/sites-enabled/default
cp deploy/nginx/security.conf /etc/nginx/snippets/dcomm-security.conf
nginx -t && systemctl reload nginx && systemctl enable nginx

# -----------------------------------------------------------------------------
log "7/9 Tường lửa UFW + Fail2ban"
ufw --force reset >/dev/null
ufw default deny incoming
ufw default allow outgoing
ufw limit "${SSH_PORT}/tcp" comment 'SSH (rate-limited)'
if [ "$CF_ONLY" = "1" ]; then
  for ip in $CF_V4 $CF_V6; do
    ufw allow proto tcp from "$ip" to any port 80,443 comment 'Cloudflare' >/dev/null
  done
  echo "   -> HTTP/HTTPS chỉ mở cho Cloudflare"
else
  ufw allow 80/tcp && ufw allow 443/tcp
fi
ufw --force enable

cp deploy/fail2ban/jail.local /etc/fail2ban/jail.d/dcomm.local
systemctl enable --now fail2ban && systemctl restart fail2ban

# SSH hardening nhẹ (KHÔNG tắt đăng nhập mật khẩu để tránh tự khóa mình)
SSHD_DROPIN=/etc/ssh/sshd_config.d/99-dcomm.conf
if [ -d /etc/ssh/sshd_config.d ]; then
  cat > "$SSHD_DROPIN" <<'EOF'
MaxAuthTries 3
LoginGraceTime 30
X11Forwarding no
ClientAliveInterval 300
ClientAliveCountMax 2
EOF
  sshd -t && (systemctl reload ssh 2>/dev/null || systemctl reload sshd 2>/dev/null || true)
fi

# -----------------------------------------------------------------------------
log "8/9 Cập nhật tự động, logrotate, backup, cron"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Download-Upgradeable-Packages "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF
systemctl enable --now unattended-upgrades

sed "s#__APP_DIR__#${APP_DIR}#g" deploy/logrotate/dcomm > /etc/logrotate.d/dcomm

cat > /etc/cron.d/dcomm <<EOF
# DCOMM — tác vụ định kỳ (tự sinh bởi deploy.sh)
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
# Sao lưu dữ liệu hằng ngày 02:30
30 2 * * * root APP_DIR=${APP_DIR} bash ${APP_DIR}/deploy/backup.sh >> /var/log/dcomm-backup.log 2>&1
# Cập nhật ứng dụng + image Docker mỗi Chủ nhật 03:30 (có backup & rollback)
30 3 * * 0 root APP_DIR=${APP_DIR} bash ${APP_DIR}/deploy/update.sh >> /var/log/dcomm-update.log 2>&1
# Kiểm tra sức khỏe mỗi 5 phút, tự khởi động lại nếu backend chết
*/5 * * * * root APP_DIR=${APP_DIR} bash ${APP_DIR}/deploy/healthcheck.sh >> /var/log/dcomm-health.log 2>&1
EOF
chmod 644 /etc/cron.d/dcomm
systemctl restart cron

# -----------------------------------------------------------------------------
log "9/9 Chờ backend sẵn sàng & tạo tài khoản demo"
for i in $(seq 1 60); do
  if curl -fsS http://127.0.0.1:8000/health >/dev/null 2>&1; then break; fi
  sleep 5
done
curl -fsS http://127.0.0.1:8000/health || warn "Backend chưa phản hồi — xem: docker compose logs backend"

PROVISION_KEY="$(grep -E '^PROVISION_KEY=' .env | head -1 | cut -d= -f2- || true)"
signup() {
  # PROVISION_KEY cho phép tạo tài khoản demo mà không cần OTP email
  curl -s -o /dev/null -w "%{http_code}" -X POST http://127.0.0.1:8000/auth/signup \
    -H 'Content-Type: application/json' \
    -H "x-provision-key: ${PROVISION_KEY}" \
    -d "{\"email\":\"$1\",\"password\":\"$2\",\"firstName\":\"$3\",\"lastName\":\"$4\"}" || true
}
echo "   signup admin: $(signup "$DEMO_ADMIN_EMAIL" "$DEMO_ADMIN_PASS" Admin Dcomm)"
echo "   signup user : $(signup "$DEMO_USER_EMAIL" "$DEMO_USER_PASS" User Demo)"
sleep 2
docker exec dcomm-mongo mongosh dcomm --quiet --eval "
  const u = db.users.findOne({ email: '${DEMO_ADMIN_EMAIL}' });
  if (u) {
    db.roles.updateOne({ userId: u._id, name: 'ADMIN' }, { \$set: { isDeleted: false, updatedAt: new Date() }, \$setOnInsert: { createdAt: new Date() } }, { upsert: true });
    print('ADMIN role granted to ' + u.email);
  } else { print('admin user not found'); }
" || warn "Không gán được quyền ADMIN"

# Backup lần đầu
APP_DIR="$APP_DIR" bash "$APP_DIR/deploy/backup.sh" || warn "Backup lần đầu lỗi"

cat <<EOF

=====================================================================
 TRIỂN KHAI XONG
---------------------------------------------------------------------
 Website   : https://${DOMAIN}
 API       : https://api.${DOMAIN}/health
 Storage   : https://storage.${DOMAIN}
 Tài khoản demo:
   Admin   : ${DEMO_ADMIN_EMAIL} / ${DEMO_ADMIN_PASS}
   User    : ${DEMO_USER_EMAIL} / ${DEMO_USER_PASS}
 Log       : ${APP_DIR}/logs/backend/{access,audit,error,app}.log
 Backup    : /var/backups/dcomm  (hằng ngày 02:30)
 Cập nhật  : Chủ nhật 03:30 (deploy/update.sh) + unattended-upgrades (OS)
---------------------------------------------------------------------
 VIỆC CẦN LÀM THÊM:
  - Đổi mật khẩu root:  passwd
  - Bật gửi email OTP:  sudo bash ${APP_DIR}/deploy/setup-mail.sh
  - Đổi mật khẩu 2 tài khoản demo sau khi chấm bài.
=====================================================================
EOF
