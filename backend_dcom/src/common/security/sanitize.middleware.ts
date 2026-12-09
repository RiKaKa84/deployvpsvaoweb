import { Injectable, NestMiddleware } from '@nestjs/common';
import { AppLogger, clientIp } from '../logger/app-logger.service';

/**
 * Chống NoSQL Injection: loại bỏ các key bắt đầu bằng "$" hoặc chứa "."
 * (ví dụ {"email": {"$ne": null}}) trong body, query và params trước khi tới controller.
 * Đồng thời chặn prototype pollution (__proto__, constructor, prototype).
 */
const FORBIDDEN = ['__proto__', 'constructor', 'prototype'];
// Trường chứa HTML do người dùng nhập (bài viết, bình luận, tin nhắn)
const HTML_FIELDS = ['content', 'description', 'aboutMe', 'text', 'message'];

/** Lớp phòng thủ XSS phía server (frontend còn lọc thêm bằng v-safe-html) */
function stripDangerousHtml(v: string): string {
  return v
    .replace(/<\s*(script|iframe|object|embed|style|link|meta|base)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|iframe|object|embed|style|link|meta|base)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '$1="#"');
}

function clean(value: any, found: string[], depth = 0): any {
  if (depth > 10 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => clean(v, found, depth + 1));
  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.') || FORBIDDEN.includes(key)) {
      found.push(key);
      delete value[key];
    } else if (typeof value[key] === 'string' && HTML_FIELDS.includes(key)) {
      const cleaned = stripDangerousHtml(value[key]);
      if (cleaned !== value[key]) found.push(`xss:${key}`);
      value[key] = cleaned;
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
