import { HttpException, HttpStatus, Injectable, NestMiddleware } from '@nestjs/common';
import { AppLogger, clientIp } from '../logger/app-logger.service';

/**
 * Giới hạn tần suất request theo IP (chống brute-force, spam OTP, DoS tầng ứng dụng).
 * Lớp 2 sau Rate Limiting Rule của Cloudflare.
 *  - Các route xác thực nhạy cảm: AUTH_RATE_LIMIT request / phút (mặc định 10)
 *  - Các route khác: API_RATE_LIMIT request / phút (mặc định 300)
 */
const SENSITIVE_PREFIXES = [
  '/auth/signin',
  '/auth/signup',
  '/auth/forgot-password',
  '/auth/send-mail-otp',
  '/auth/verify-otp',
  '/auth/change-password',
  '/auth/2fa/login',
  '/wallet/donate',
  '/auth/2fa/enable',
  '/auth/2fa/disable',
  '/auth/2fa/recovery-codes',
];
const WINDOW_MS = 60 * 1000;

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private hits = new Map<string, { count: number; reset: number }>();
  private lastCleanup = Date.now();

  use(req: any, res: any, next: () => void) {
    const ip = clientIp(req);
    const url: string = (req.originalUrl || req.url || '').split('?')[0];
    const sensitive = SENSITIVE_PREFIXES.some((p) => url.startsWith(p));
    const limit = sensitive
      ? Number(process.env.AUTH_RATE_LIMIT || 10)
      : Number(process.env.API_RATE_LIMIT || 300);
    const key = `${ip}|${sensitive ? url : 'global'}`;
    const now = Date.now();

    if (now - this.lastCleanup > WINDOW_MS) {
      for (const [k, v] of this.hits) if (v.reset < now) this.hits.delete(k);
      this.lastCleanup = now;
    }

    let entry = this.hits.get(key);
    if (!entry || entry.reset < now) {
      entry = { count: 0, reset: now + WINDOW_MS };
      this.hits.set(key, entry);
    }
    entry.count++;

    res.setHeader('X-RateLimit-Limit', String(limit));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, limit - entry.count)));

    if (entry.count > limit) {
      res.setHeader('Retry-After', String(Math.ceil((entry.reset - now) / 1000)));
      if (entry.count === limit + 1) {
        AppLogger.audit('RATE_LIMITED', { ip, url, limit });
      }
      throw new HttpException(
        'Bạn thao tác quá nhanh, vui lòng thử lại sau.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    next();
  }
}
