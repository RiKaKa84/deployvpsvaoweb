# DCOMM — Mạng xã hội (NestJS + Nuxt + MongoDB)

Website: **https://trieubaokhanh.id.vn** · API: `https://api.trieubaokhanh.id.vn` · Storage: `https://storage.trieubaokhanh.id.vn`

## Tài khoản demo

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị (ADMIN) | `admin@dcomm.vn` | `Admin@Dcomm2026` |
| Người dùng (USER) | `user@dcomm.vn` | `User@Dcomm2026` |

## Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Frontend | Nuxt 2 (Vue 2, SPA), Ant Design Vue, Tailwind CSS, Socket.io client |
| Backend | NestJS 9, Mongoose, Passport JWT, class-validator, Socket.io |
| CSDL / Cache / File | MongoDB 6, Redis 7, MinIO (S3) |
| Hạ tầng | VPS Ubuntu, Docker Compose, Nginx reverse proxy |
| Bảo mật biên | Cloudflare DNS + SSL + WAF + Rate limiting + Bot Fight Mode |
| Vận hành | UFW, Fail2ban, unattended-upgrades, cron backup/update, logrotate, Dependabot, GitHub Actions |

## Chạy trên localhost

Yêu cầu: Docker Desktop.

```bash
cp .env.example .env            # chỉnh JWT_SECRET, SMTP nếu cần
docker compose up -d --build
```

| Dịch vụ | Địa chỉ |
|---|---|
| Website | http://localhost:3000 |
| API + Swagger | http://localhost:8000/api/v1 |
| Health | http://localhost:8000/health |
| MinIO Console | http://localhost:9001 |

Tạo tài khoản demo ở local: đăng ký qua Swagger `POST /auth/signup`. Để cấp quyền admin:

```bash
docker exec dcomm-mongo mongosh dcomm --eval 'u=db.users.findOne({email:"admin@dcomm.vn"}); db.roles.insertOne({userId:u._id,name:"ADMIN",isDeleted:false})'
```

## Triển khai lên VPS

1. Cloudflare: trỏ DNS và bật WAF theo [`docs/CLOUDFLARE_WAF.md`](docs/CLOUDFLARE_WAF.md).
2. SSH vào VPS bằng root và chạy:

```bash
curl -fsSL https://raw.githubusercontent.com/RiKaKa84/deployvpsvaoweb/main/deploy/deploy.sh -o deploy.sh
sudo DOMAIN=trieubaokhanh.id.vn bash deploy.sh
```

Script tự cài Docker, Nginx, SSL origin, tường lửa (chỉ nhận traffic từ Cloudflare), Fail2ban, cập nhật tự động, backup, log và tài khoản demo.

## Tài liệu bảo mật

| Yêu cầu môn học | Tài liệu | Mã nguồn chính |
|---|---|---|
| Chính sách bảo mật & nâng cao nhận thức | [`docs/SECURITY_POLICY.md`](docs/SECURITY_POLICY.md) | — |
| WAF & chống tấn công phổ biến qua Cloudflare (SSL) | [`docs/CLOUDFLARE_WAF.md`](docs/CLOUDFLARE_WAF.md) | `deploy/nginx/` |
| Cập nhật phần mềm định kỳ | [`docs/UPDATE_POLICY.md`](docs/UPDATE_POLICY.md) | `deploy/update.sh`, `deploy/deploy.sh` (unattended-upgrades) |
| Cập nhật ứng dụng & plugin | [`docs/UPDATE_POLICY.md`](docs/UPDATE_POLICY.md) | `.github/dependabot.yml`, `.github/workflows/security-audit.yml` (bản mẫu trong `deploy/github/`) |
| Validation đầu vào | — | `backend_dcom/src/common/validation/`, các `dtos/`, `common/security/sanitize.middleware.ts`, `Dcomm_frontend/assets/validators.js` |
| Quản lý & phân quyền người dùng | [`docs/USER_ROLES.md`](docs/USER_ROLES.md) | `backend_dcom/src/common/guards/`, `modules/role/` |
| Ghi log tự động | [`docs/LOGGING.md`](docs/LOGGING.md) | `backend_dcom/src/common/logger/`, `deploy/logrotate/` |
| Sao lưu & phục hồi | [`docs/BACKUP_RECOVERY_PLAN.md`](docs/BACKUP_RECOVERY_PLAN.md) | `deploy/backup.sh`, `deploy/restore.sh` |

## Cấu trúc

```
backend_dcom/      NestJS API
Dcomm_frontend/    Nuxt SPA
deploy/            Script VPS: deploy, backup, restore, update, healthcheck, nginx, fail2ban, logrotate
docs/              Tài liệu bảo mật & vận hành
docker-compose.yml Toàn bộ dịch vụ
```
