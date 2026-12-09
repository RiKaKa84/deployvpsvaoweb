import { Injectable, LoggerService } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Ghi log tự động ra file dạng JSON Lines (mỗi dòng 1 sự kiện).
 *  - logs/access.log : mọi request HTTP (method, url, status, thời gian, IP)
 *  - logs/audit.log  : sự kiện bảo mật (đăng nhập, đổi mật khẩu, thao tác admin, bị chặn...)
 *  - logs/error.log  : lỗi hệ thống (5xx, exception)
 *  - logs/app.log    : log ứng dụng chung (Nest bootstrap...)
 * Thư mục log được mount ra ngoài container (./logs/backend) và xoay vòng bằng logrotate.
 */
type Channel = 'access' | 'audit' | 'error' | 'app';

const SENSITIVE_KEYS = [
  'password',
  'currentpassword',
  'newpassword',
  'otp',
  'token',
  'access_token',
  'refresh_token',
  'refreshtoken',
  'authorization',
];

export function maskSensitive(input: any, depth = 0): any {
  if (input === null || input === undefined || depth > 4) return input;
  if (Array.isArray(input)) return input.map((v) => maskSensitive(v, depth + 1));
  if (typeof input === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(input)) {
      out[k] = SENSITIVE_KEYS.includes(k.toLowerCase())
        ? '***'
        : maskSensitive(v, depth + 1);
    }
    return out;
  }
  return input;
}

@Injectable()
export class AppLogger implements LoggerService {
  private static streams: Partial<Record<Channel, fs.WriteStream>> = {};
  private static dir = process.env.LOG_DIR || path.join(process.cwd(), 'logs');

  private static stream(channel: Channel): fs.WriteStream | null {
    try {
      if (!AppLogger.streams[channel]) {
        fs.mkdirSync(AppLogger.dir, { recursive: true });
        const ws = fs.createWriteStream(
          path.join(AppLogger.dir, `${channel}.log`),
          { flags: 'a' },
        );
        // Không để lỗi ghi file (hết quyền, đầy đĩa) làm sập ứng dụng
        ws.on('error', (e) => {
          // eslint-disable-next-line no-console
          console.error(`[AppLogger] cannot write ${channel}.log: ${e.message}`);
        });
        AppLogger.streams[channel] = ws;
      }
      return AppLogger.streams[channel];
    } catch {
      return null;
    }
  }

  static write(channel: Channel, level: string, data: Record<string, any>) {
    const line = JSON.stringify({
      time: new Date().toISOString(),
      level,
      channel,
      ...maskSensitive(data),
    });
    const s = AppLogger.stream(channel);
    if (s) s.write(line + '\n');
    // Vẫn in ra stdout để `docker compose logs` xem được
    if (channel !== 'access' || process.env.LOG_ACCESS_STDOUT === 'true') {
      // eslint-disable-next-line no-console
      (level === 'error' ? console.error : console.log)(line);
    }
  }

  private static auditSink: ((event: string, data: Record<string, any>) => void) | null = null;

  /** Đăng ký nơi lưu thêm sự kiện audit (SecurityService → MongoDB) */
  static setAuditSink(fn: (event: string, data: Record<string, any>) => void) {
    AppLogger.auditSink = fn;
  }

  /** Ghi sự kiện bảo mật (audit trail): file audit.log + MongoDB */
  static audit(event: string, data: Record<string, any> = {}) {
    AppLogger.write('audit', 'info', { event, ...data });
    try {
      if (AppLogger.auditSink) AppLogger.auditSink(event, maskSensitive(data));
    } catch {
      /* không để lỗi lưu log ảnh hưởng request */
    }
  }

  log(message: any, context?: string) {
    AppLogger.write('app', 'info', { context, message });
  }
  error(message: any, trace?: string, context?: string) {
    AppLogger.write('error', 'error', { context, message, trace });
  }
  warn(message: any, context?: string) {
    AppLogger.write('app', 'warn', { context, message });
  }
  debug(message: any, context?: string) {
    if (process.env.NODE_ENV !== 'production')
      AppLogger.write('app', 'debug', { context, message });
  }
  verbose(message: any, context?: string) {
    this.debug(message, context);
  }
}

/** IP, trình duyệt, quốc gia của request (dùng cho lịch sử đăng nhập) */
export function requestMeta(req: any) {
  return {
    ip: clientIp(req),
    userAgent: req?.headers?.['user-agent'],
    country: req?.headers?.['cf-ipcountry'],
  };
}

/** Lấy IP thật của client khi đi qua Cloudflare + Nginx */
export function clientIp(req: any): string {
  return (
    req.headers?.['cf-connecting-ip'] ||
    (req.headers?.['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.ip ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}
