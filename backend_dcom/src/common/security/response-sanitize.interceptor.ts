import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { sanitizeOutput } from './sanitize-output';

/** Route được thấy email người khác: quản trị (đã có RolesGuard ADMIN) và xác thực (email của chính mình) */
const KEEP_EMAIL_PREFIXES = ['/admin', '/security/admin', '/wallet/admin', '/role', '/auth'];

@Injectable()
export class ResponseSanitizeInterceptor implements NestInterceptor {
  private readonly jwt = new JwtService({ secret: process.env.JWT_SECRET });

  private viewerId(req: any): string | null {
    if (req?.user?._id) return String(req.user._id);
    // Route không gắn JwtAuthGuard: tự kiểm tra chữ ký token (không tin token giả)
    const raw = String(req?.headers?.authorization || '').replace(/^Bearer\s+/i, '');
    if (!raw) return null;
    try {
      const p: any = this.jwt.verify(raw, { secret: process.env.JWT_SECRET });
      return p?._id ? String(p._id) : null;
    } catch {
      return null;
    }
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() !== 'http') return next.handle();
    const req = context.switchToHttp().getRequest();
    const url: string = String(req?.originalUrl || req?.url || '').split('?')[0];
    const keepEmails = KEEP_EMAIL_PREFIXES.some((p) => url === p || url.startsWith(p + '/'));
    const viewerId = keepEmails ? null : this.viewerId(req);
    return next.handle().pipe(map((data) => sanitizeOutput(data, { viewerId, keepEmails })));
  }
}
