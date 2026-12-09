import { Injectable, NestMiddleware } from '@nestjs/common';
import { AppLogger, clientIp } from './app-logger.service';

/** Ghi log truy cập cho mọi request HTTP (access.log) */
@Injectable()
export class HttpLoggerMiddleware implements NestMiddleware {
  use(req: any, res: any, next: () => void) {
    const start = Date.now();
    res.on('finish', () => {
      const status = res.statusCode;
      const data = {
        ip: clientIp(req),
        method: req.method,
        url: (req.originalUrl || req.url || '').split('?')[0],
        status,
        durationMs: Date.now() - start,
        userAgent: req.headers['user-agent'],
        country: req.headers['cf-ipcountry'],
        userId: req.user?._id,
      };
      AppLogger.write('access', status >= 500 ? 'error' : 'info', data);
      if (status === 401 || status === 403) {
        AppLogger.audit('ACCESS_DENIED', data);
      }
    });
    next();
  }
}
