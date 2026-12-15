import { MailerService } from '@nestjs-modules/mailer';
import {
  Injectable,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AppLogger } from 'src/common/logger/app-logger.service';
import * as nodemailer from 'nodemailer';
import { buildSmtpConfig } from './smtp.config';

/** Lỗi kết nối (cổng bị chặn / mạng) → đáng thử cổng SMTP còn lại */
const CONNECTION_ERRORS = new Set(['ETIMEDOUT', 'ECONNECTION', 'ESOCKET', 'ENETUNREACH', 'ECONNREFUSED', 'ECONNRESET']);

/** HTML đơn giản dùng khi gửi qua đường dự phòng (không cần template Handlebars) */
function fallbackHtml(otp: string, title: string, minutes: number) {
  const safe = (v: string) => String(v).replace(/[<>&"']/g, '');
  return `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e4e6eb;border-radius:12px">
  <h2 style="margin:0 0 8px;color:#1c1e21">${safe(title)}</h2>
  <p style="color:#65676b">Mã xác thực DCOMM của bạn là:</p>
  <p style="font-size:32px;font-weight:700;letter-spacing:6px;color:#5b5bf6;margin:12px 0">${safe(otp)}</p>
  <p style="color:#65676b">Mã có hiệu lực trong ${minutes} phút. Không chia sẻ mã này cho bất kỳ ai.</p>
</div>`;
}

const PURPOSE_TEXT: Record<string, { subject: string; title: string }> = {
  SIGNUP: {
    subject: 'Mã xác thực đăng ký tài khoản DCOMM',
    title: 'Xác thực đăng ký tài khoản',
  },
  FORGOT: {
    subject: 'Mã đặt lại mật khẩu DCOMM',
    title: 'Đặt lại mật khẩu',
  },
  WITHDRAW: {
    subject: 'Mã xác thực giao dịch DCOMM',
    title: 'Xác thực giao dịch',
  },
};

/** Chuyển mã lỗi SMTP thành gợi ý dễ hiểu cho người quản trị (chỉ ghi log, không trả cho client) */
function explainSmtpError(err: any): string {
  const code = err?.code;
  const resp = String(err?.response || err?.message || '');
  if (code === 'EAUTH' || /535|Username and Password not accepted/i.test(resp)) {
    return 'Sai USER_EMAIL/PASS_EMAIL. Gmail cần App Password 16 ký tự (bật xác minh 2 bước), không dùng mật khẩu đăng nhập.';
  }
  if (code === 'ETIMEDOUT' || code === 'ECONNECTION' || code === 'ESOCKET') {
    return 'Không kết nối được SMTP — VPS có thể chặn cổng 587. Thử SMTP_PORT=465 và SMTP_SECURE=true, hoặc dùng nhà cung cấp SMTP khác.';
  }
  if (code === 'ENOTFOUND' || code === 'EDNS') {
    return 'Không phân giải được tên miền SMTP — kiểm tra SMTP_HOST và DNS của VPS.';
  }
  if (code === 'ENETUNREACH') {
    return 'VPS không có đường ra mạng cho địa chỉ SMTP (thường là IPv6).';
  }
  return 'Lỗi SMTP không xác định — xem trường "message" trong error.log.';
}

const maskEmail = (e: string) => e.replace(/^(.).*(@.*)$/, '$1***$2');

@Injectable()
export class MailService implements OnModuleInit {
  constructor(private readonly mailerService: MailerService) {}

  isConfigured(): boolean {
    return !!(process.env.USER_EMAIL?.trim() && process.env.PASS_EMAIL?.trim());
  }

  /** Kiểm tra SMTP ngay khi khởi động để lỗi cấu hình hiện lên log, không đợi người dùng đăng ký mới biết */
  async onModuleInit() {
    if (!this.isConfigured()) {
      AppLogger.write('app', 'warn', {
        context: 'MailService',
        message:
          'SMTP CHƯA cấu hình (USER_EMAIL / PASS_EMAIL trống) — không thể gửi OTP. Chạy: sudo bash deploy/setup-mail.sh',
      });
      return;
    }
    try {
      await (this.mailerService as any).transporter.verify();
      AppLogger.write('app', 'info', {
        context: 'MailService',
        message: `SMTP sẵn sàng (${process.env.SMTP_HOST || 'smtp.gmail.com'}:${process.env.SMTP_PORT || 587}, tài khoản ${maskEmail(process.env.USER_EMAIL!)})`,
      });
    } catch (err) {
      AppLogger.write('error', 'error', {
        context: 'MailService',
        message: `SMTP verify thất bại: ${err?.message}`,
        code: err?.code,
        hint: explainSmtpError(err),
      });
    }
  }

  /**
   * Gửi email chứa mã OTP. Thất bại → ném 503 (KHÔNG giả vờ đã gửi) để
   * người dùng biết và hệ thống huỷ mã vừa tạo. Không bao giờ ghi mã OTP ra log.
   */
  async sendOtpMail(email: string, otp: string, purpose: string, ttlSeconds = 300) {
    if (!this.isConfigured()) {
      // Chỉ cho phép chạy thử cục bộ không có SMTP; production luôn báo lỗi
      if (process.env.NODE_ENV !== 'production') {
        // eslint-disable-next-line no-console
        console.warn(`[DEV] SMTP chưa cấu hình — OTP ${purpose} cho ${email}: ${otp}`);
        return { accepted: [email], devMode: true };
      }
      AppLogger.write('error', 'error', {
        context: 'MailService',
        message: 'Không gửi được OTP: USER_EMAIL / PASS_EMAIL chưa được cấu hình.',
        to: maskEmail(email),
      });
      throw new ServiceUnavailableException(
        'Hệ thống gửi email chưa được cấu hình. Vui lòng liên hệ quản trị viên.',
      );
    }

    const text = PURPOSE_TEXT[purpose] || PURPOSE_TEXT.SIGNUP;
    try {
      const info = await this.mailerService.sendMail({
        to: email,
        subject: text.subject,
        template: './confirmation.hbs',
        context: {
          otp,
          title: text.title,
          minutes: Math.round(ttlSeconds / 60),
          year: new Date().getFullYear(),
        },
      });
      if (!info?.accepted?.length) {
        throw new Error(`SMTP từ chối địa chỉ nhận: ${JSON.stringify(info?.rejected)}`);
      }
      AppLogger.audit('OTP_EMAIL_SENT', { purpose, to: maskEmail(email) });
      return info;
    } catch (err) {
      // Cổng SMTP bị chặn → tự thử cổng còn lại (587 <-> 465) trước khi báo lỗi
      if (CONNECTION_ERRORS.has(err?.code)) {
        const alt = await this.sendViaAlternatePort(email, otp, text, ttlSeconds).catch((e) => {
          AppLogger.write('error', 'error', {
            context: 'MailService',
            message: `Cổng SMTP dự phòng cũng lỗi: ${e?.message}`,
            code: e?.code,
            hint: explainSmtpError(e),
          });
          return null;
        });
        if (alt) return alt;
      }
      AppLogger.write('error', 'error', {
        context: 'MailService',
        message: `Gửi OTP ${purpose} tới ${maskEmail(email)} thất bại: ${err?.message}`,
        code: err?.code,
        responseCode: err?.responseCode,
        hint: explainSmtpError(err),
      });
      AppLogger.audit('OTP_EMAIL_FAILED', { purpose, to: maskEmail(email), code: err?.code });
      throw new ServiceUnavailableException(
        'Không gửi được email OTP lúc này. Vui lòng thử lại sau ít phút.',
      );
    }
  }

  /** Gửi lại qua cổng SMTP còn lại (587 STARTTLS <-> 465 SSL) khi cổng chính bị chặn */
  private async sendViaAlternatePort(
    email: string,
    otp: string,
    text: { subject: string; title: string },
    ttlSeconds: number,
  ) {
    const base = buildSmtpConfig();
    const port = base.port === 465 ? 587 : 465;
    const secure = port === 465;
    const transporter = nodemailer.createTransport({
      ...base,
      port,
      secure,
      requireTLS: !secure,
    } as any);
    const fromName = process.env.MAIL_FROM_NAME || 'DCOMM';
    const info = await transporter.sendMail({
      from: `"${fromName}" <${base.auth.user}>`,
      to: email,
      subject: text.subject,
      text: `Mã xác thực DCOMM của bạn: ${otp} (hiệu lực ${Math.round(ttlSeconds / 60)} phút).`,
      html: fallbackHtml(otp, text.title, Math.round(ttlSeconds / 60)),
    });
    if (!info?.accepted?.length) throw new Error('SMTP dự phòng từ chối địa chỉ nhận');
    AppLogger.write('app', 'warn', {
      context: 'MailService',
      message: `Gửi OTP thành công qua cổng dự phòng ${port}. Nên đặt SMTP_PORT=${port} SMTP_SECURE=${secure} trong .env.`,
    });
    AppLogger.audit('OTP_EMAIL_SENT', { to: maskEmail(email), fallbackPort: port });
    return info;
  }
}
