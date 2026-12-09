# Cloudflare: DNS, SSL và WAF cho DCOMM

Tên miền: **trieubaokhanh.id.vn** · IP VPS: **116.118.6.47** · Gói Cloudflare: Free

## 1. DNS (DNS → Records)

| Type | Name | Content | Proxy |
|---|---|---|---|
| A | `@` | 116.118.6.47 | Proxied (đám mây cam) |
| A | `www` | 116.118.6.47 | Proxied |
| A | `api` | 116.118.6.47 | Proxied |
| A | `storage` | 116.118.6.47 | Proxied |

Bật Proxied để IP thật của VPS bị ẩn sau Cloudflare. Mọi traffic đi qua WAF.

## 2. SSL/TLS

| Mục | Giá trị |
|---|---|
| SSL/TLS → Overview → Encryption mode | **Full** (hoặc **Full (strict)** nếu dùng Origin Certificate, xem dưới) |
| Edge Certificates → Always Use HTTPS | On |
| Edge Certificates → Minimum TLS Version | TLS 1.2 |
| Edge Certificates → TLS 1.3 | On |
| Edge Certificates → Automatic HTTPS Rewrites | On |
| Edge Certificates → HSTS | Bật, max-age 6 tháng, includeSubDomains (chỉ bật khi HTTPS đã chạy ổn) |

Website có chứng chỉ SSL do Cloudflare cấp (Universal SSL). Kết nối Cloudflare → VPS cũng được mã hóa bằng chứng chỉ origin.

**Nâng lên Full (strict):** SSL/TLS → Origin Server → Create Certificate (RSA, hostnames `*.trieubaokhanh.id.vn, trieubaokhanh.id.vn`, 15 năm). Lưu nội dung vào VPS:

```bash
sudo nano /etc/ssl/dcomm/origin.pem   # dán Origin Certificate
sudo nano /etc/ssl/dcomm/origin.key   # dán Private Key
sudo chmod 600 /etc/ssl/dcomm/origin.key && sudo systemctl reload nginx
```

Sau đó chuyển Encryption mode sang **Full (strict)**.

## 3. WAF và chống tấn công phổ biến (Security)

### 3.1 Managed Rules
Security → WAF → Managed rules: bật **Cloudflare Free Managed Ruleset**. Bộ luật này chặn các lỗ hổng phổ biến như Log4Shell, Shellshock và một số mẫu SQLi/XSS.

### 3.2 Custom rules (Security → WAF → Custom rules)

| # | Tên | Biểu thức | Hành động |
|---|---|---|---|
| 1 | Chặn file nhạy cảm & scanner | `(http.request.uri.path contains "/.env") or (http.request.uri.path contains "/.git") or (http.request.uri.path contains "wp-admin") or (http.request.uri.path contains "wp-login") or (http.request.uri.path contains "phpmyadmin") or (http.request.uri.path contains "xmlrpc.php") or (http.request.uri.path contains "/cgi-bin")` | Block |
| 2 | Chặn SQLi/XSS/Path traversal cơ bản | `(lower(http.request.uri.query) contains "union select") or (lower(http.request.uri.query) contains "<script") or (http.request.uri.query contains "../") or (lower(http.request.uri.query) contains "javascript:") or (http.request.uri.query contains "$where")` | Block |
| 3 | Chặn công cụ tấn công tự động | `(lower(http.user_agent) contains "sqlmap") or (lower(http.user_agent) contains "nikto") or (lower(http.user_agent) contains "acunetix") or (lower(http.user_agent) contains "masscan") or (lower(http.user_agent) contains "nmap") or (http.user_agent eq "")` | Block |
| 4 | Thử thách truy cập quản trị từ nước ngoài | `(http.host eq "api.trieubaokhanh.id.vn" and starts_with(http.request.uri.path, "/admin") and ip.src.country ne "VN")` | Managed Challenge |
| 5 | Chỉ cho phép phương thức hợp lệ | `not http.request.method in {"GET" "POST" "PUT" "PATCH" "DELETE" "OPTIONS" "HEAD"}` | Block |

### 3.3 Rate limiting (Security → WAF → Rate limiting rules)

| Tên | Biểu thức | Ngưỡng | Hành động |
|---|---|---|---|
| Chống brute-force đăng nhập | `(http.host eq "api.trieubaokhanh.id.vn" and starts_with(http.request.uri.path, "/auth/"))` | 10 request / 10 giây / IP | Block 10 giây (giới hạn của gói Free) |

### 3.4 Cài đặt khác

| Mục | Giá trị |
|---|---|
| Security → Bots → Bot Fight Mode | On |
| Security → Settings → Security Level | Medium (bật *I'm Under Attack* khi bị DDoS) |
| Security → Settings → Browser Integrity Check | On |
| Security → Settings → Challenge Passage | 30 phút |
| DDoS L3/4/L7 | Cloudflare tự bật |

## 4. Kiểm tra

```bash
curl -I https://trieubaokhanh.id.vn                     # 200, server: cloudflare
curl -I http://trieubaokhanh.id.vn                      # 301 → https
curl -I https://trieubaokhanh.id.vn/.env                # 403 (WAF chặn)
curl -I "https://api.trieubaokhanh.id.vn/?q=union%20select"   # 403
curl -A "sqlmap" -I https://trieubaokhanh.id.vn         # 403
for i in $(seq 1 15); do curl -s -o /dev/null -w "%{http_code} " -X POST https://api.trieubaokhanh.id.vn/auth/signin; done   # có 429
```

Có thể kiểm tra SSL tại https://www.ssllabs.com/ssltest/ và header tại https://securityheaders.com.
