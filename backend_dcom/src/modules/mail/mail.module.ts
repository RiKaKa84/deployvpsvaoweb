import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
import { join } from 'path';

/**
 * Cấu hình SMTP lấy từ biến môi trường (đọc lúc khởi động):
 *   USER_EMAIL / PASS_EMAIL : tài khoản gửi (Gmail + App Password 16 ký tự)
 *   SMTP_HOST (smtp.gmail.com), SMTP_PORT (587), SMTP_SECURE (true khi dùng cổng 465)
 *   MAIL_FROM_NAME (DCOMM)
 * Muốn dùng nhà cung cấp khác (Brevo, SendGrid, Mailgun...) chỉ cần đổi SMTP_*.
 */
export function buildSmtpConfig() {
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = (process.env.SMTP_SECURE ?? String(port === 465)) === 'true';
  return {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure, // true: SSL ngay từ đầu (465) — false: STARTTLS (587)
    requireTLS: !secure, // bắt buộc nâng cấp TLS, không gửi mật khẩu ở dạng thô
    auth: {
      user: (process.env.USER_EMAIL || '').trim(),
      // Google hiển thị App Password dạng "abcd efgh ijkl mnop" — bỏ khoảng trắng
      pass: (process.env.PASS_EMAIL || '').replace(/\s+/g, ''),
    },
    // Không để request đăng ký treo vô hạn khi VPS bị chặn cổng SMTP
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  };
}

@Module({
  imports: [
    MailerModule.forRootAsync({
      useFactory: () => {
        const smtp = buildSmtpConfig();
        const fromName = process.env.MAIL_FROM_NAME || 'DCOMM';
        return {
          transport: smtp as any,
          defaults: {
            from: `"${fromName}" <${smtp.auth.user}>`,
          },
          template: {
            dir: join(__dirname, '/templates'),
            adapter: new HandlebarsAdapter(),
            options: {
              strict: true,
            },
          },
        };
      },
    }),
  ],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
