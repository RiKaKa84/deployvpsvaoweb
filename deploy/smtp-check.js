// Kiểm tra đăng nhập SMTP (và gửi thư thử) bằng đúng cấu hình backend đang dùng.
// Chạy trong container:  docker compose exec -T backend node - "ten@gmail.com" < deploy/smtp-check.js
/* eslint-disable no-console */
const nodemailer = require('nodemailer');

const port = Number(process.env.SMTP_PORT || 587);
const secure = (process.env.SMTP_SECURE ?? String(port === 465)) === 'true';
const user = (process.env.USER_EMAIL || '').trim();
const pass = (process.env.PASS_EMAIL || '').replace(/\s+/g, '');
const host = process.env.SMTP_HOST || 'smtp.gmail.com';
const to = process.argv[2] || process.argv[1];

const HINTS = {
  EAUTH: 'Sai Gmail hoặc App Password. Cần bật xác minh 2 bước rồi tạo App Password 16 ký tự tại https://myaccount.google.com/apppasswords',
  ETIMEDOUT: 'Hết thời gian chờ — VPS có thể chặn cổng SMTP. Thử SMTP_PORT=465 và SMTP_SECURE=true.',
  ECONNECTION: 'Không kết nối được SMTP — VPS có thể chặn cổng. Thử cổng 465 hoặc nhà cung cấp SMTP khác.',
  ESOCKET: 'Lỗi kết nối/TLS tới SMTP.',
  ENOTFOUND: 'Không phân giải được tên miền SMTP — kiểm tra SMTP_HOST và DNS của VPS.',
};

(async () => {
  if (!user || !pass) {
    console.error('[LỖI] USER_EMAIL / PASS_EMAIL đang trống. Chạy: sudo bash deploy/setup-mail.sh');
    process.exit(1);
  }
  console.log(`SMTP: ${host}:${port} (${secure ? 'SSL' : 'STARTTLS'}), tài khoản ${user.replace(/^(.).*(@.*)$/, '$1***$2')}`);
  const t = nodemailer.createTransport({
    host, port, secure, requireTLS: !secure,
    auth: { user, pass },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
  });
  try {
    await t.verify();
    console.log('[OK] Đăng nhập SMTP thành công');
    if (to && to.includes('@')) {
      const info = await t.sendMail({
        from: `"${process.env.MAIL_FROM_NAME || 'DCOMM'}" <${user}>`,
        to,
        subject: 'DCOMM - thư thử gửi OTP',
        text: 'Đây là thư thử từ DCOMM. Nhận được thư này nghĩa là hệ thống gửi OTP đã hoạt động. (Nếu nằm trong Spam, hãy bấm "Không phải thư rác".)',
      });
      console.log('[OK] Đã gửi thư thử tới:', info.accepted.join(', '));
    }
  } catch (e) {
    console.error('[LỖI]', e.code || '', e.message);
    console.error('      ->', HINTS[e.code] || 'Xem chi tiết: docker compose logs --tail=50 backend');
    process.exit(1);
  }
})();
