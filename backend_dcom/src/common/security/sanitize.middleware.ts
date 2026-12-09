import { Injectable, NestMiddleware } from '@nestjs/common';
import { AppLogger, clientIp } from '../logger/app-logger.service';

/**
 * Chống NoSQL Injection: loại bỏ các key bắt đầu bằng "$" hoặc chứa "."
 * (ví dụ {"email": {"$ne": null}}) trong body, query và params trước khi tới controller.
 * Đồng thời chặn prototype pollution (__proto__, constructor, prototype).
 */
const FORBIDDEN = ['__proto__', 'constructor', 'prototype'];

function clean(value: any, found: string[], depth = 0): any {
  if (depth > 10 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => clean(v, found, depth + 1));
  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.') || FORBIDDEN.includes(key)) {
      found.push(key);
      delete value[key];
    } else {
      value[key] = clean(value[key], found, depth + 1);
    }
  }
  return value;
}

@Injectable()
export class SanitizeMiddleware implements NestMiddleware {
  use(req: any, res: any, next: () => void) {
    const found: string[] = [];
    if (req.body) clean(req.body, found);
    if (req.query) clean(req.query, found);
    if (req.params) clean(req.params, found);
    if (found.length) {
      AppLogger.audit('INJECTION_ATTEMPT_BLOCKED', {
        ip: clientIp(req),
        url: req.originalUrl,
        keys: found.slice(0, 10),
      });
    }
    next();
  }
}
