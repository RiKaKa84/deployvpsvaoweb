# Hướng dẫn chạy Dcomm bằng Docker

## Yêu cầu

- [Docker](https://docs.docker.com/get-docker/) >= 24
- [Docker Compose](https://docs.docker.com/compose/install/) >= 2

Kiểm tra đã cài chưa:
```bash
docker -v
docker compose version
```

---

## Lần đầu chạy

### Bước 1 — Tạo file cấu hình
cd "C:\Users\Raphael Da Silva\Downloads\dcomm\dcomm"
docker compose up -d --build
```bash
cp .env.example .env
```

Mở file `.env` và điền các giá trị sau:

| Biến | Mô tả |
|---|---|
| `JWT_SECRET` | Chuỗi bí mật bất kỳ, ví dụ: `my_super_secret_123` |
| `JWT_REFRESH_TOKEN_SECRET_KEY` | Chuỗi bí mật khác, không trùng với `JWT_SECRET` |
| `USER_EMAIL` | Email SMTP để gửi thư (ví dụ: Gmail) |
| `PASS_EMAIL` | Mật khẩu ứng dụng của email SMTP |
| `CLIENT_ID` | OAuth Client ID (nếu có) |
| `CLIENT_SECRET` | OAuth Client Secret (nếu có) |
| `MINIO_ROOT_PASSWORD` | Đổi thành mật khẩu mạnh hơn mặc định |

> Các biến còn lại (MongoDB, Redis, MinIO endpoint...) đã được cấu hình sẵn, không cần chỉnh.

### Bước 2 — Build và khởi động

```bash
docker compose up -d --build
```

> Lần đầu mất khoảng 5–15 phút do cần tải và build image.

### Bước 3 — Kiểm tra

```bash
docker compose ps
```

Tất cả service phải ở trạng thái `running`:

```
NAME                STATUS
dcomm-mongo         running
dcomm-redis         running
dcomm-minio         running
dcomm-minio-init    exited (0)   ← bình thường, chạy 1 lần rồi thoát
dcomm-backend       running
dcomm-frontend      running
```

### Bước 4 — Truy cập

| Dịch vụ | Địa chỉ |
|---|---|
| Website | http://localhost:3000 |
| API (Swagger) | http://localhost:8000/api/v1 |
| MinIO Console (quản lý file) | http://localhost:9001 |

> Đăng nhập MinIO Console bằng `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` trong file `.env` (mặc định: `minioadmin` / `minioadmin`).

---

## Dừng và khởi động lại

```bash
# Dừng tất cả (giữ nguyên data)
docker compose down

# Khởi động lại (không build lại)
docker compose up -d
```

---

## Khi thay đổi cấu hình `.env`

### Thay đổi backend (JWT, email, OAuth...)

```bash
docker compose restart backend
```

### Thay đổi `API_HOST` (địa chỉ API cho frontend)

Frontend cần build lại vì `API_HOST` được nhúng vào code lúc build:

```bash
docker compose up -d --build frontend
```

---

## Xem log

```bash
# Xem log realtime của từng service
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f minio

# Xem log tất cả cùng lúc
docker compose logs -f
```

---

## Cập nhật code mới

Khi có code mới, build lại service tương ứng:

```bash
# Cập nhật backend
docker compose up -d --build backend

# Cập nhật frontend
docker compose up -d --build frontend

# Cập nhật cả hai
docker compose up -d --build backend frontend
```

---

## Xóa toàn bộ data (reset)

> **Cảnh báo:** Lệnh này xóa toàn bộ dữ liệu MongoDB và MinIO, không khôi phục được.

```bash
docker compose down -v
```

---

## Deploy lên server

Khi deploy lên server thật (VPS, cloud...), đổi các biến sau trong `.env`:

```env
FE_URL=https://yourdomain.com
BE_URL=https://api.yourdomain.com
API_HOST=https://api.yourdomain.com
AWS_S3_PUBLIC_URL=https://storage.yourdomain.com
```

Sau đó build lại toàn bộ:

```bash
docker compose up -d --build
```
