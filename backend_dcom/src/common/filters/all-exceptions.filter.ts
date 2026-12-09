import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { BaseWsExceptionFilter } from '@nestjs/websockets';
import { AppLogger, clientIp } from '../logger/app-logger.service';

/**
 * Bắt mọi exception:
 *  - Lỗi 5xx: ghi stack vào error.log nhưng KHÔNG trả stack/chi tiết nội bộ cho client.
 *  - Lỗi 4xx: giữ nguyên định dạng response mặc định của NestJS (frontend đang dùng err.data.message).
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly wsFilter = new BaseWsExceptionFilter();

  catch(exception: unknown, host: ArgumentsHost) {
    if (host.getType() !== 'http') {
      AppLogger.write('error', 'error', {
        context: host.getType(),
        message: (exception as any)?.message,
        trace: (exception as any)?.stack,
      });
      // Giữ hành vi mặc định của WebSocket (gửi sự kiện 'exception' cho client)
      if (host.getType() === 'ws') return this.wsFilter.catch(exception, host);
      return;
    }
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    const req = ctx.getRequest();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      if (status >= 500) {
        AppLogger.write('error', 'error', {
          ip: clientIp(req),
          method: req.method,
          url: req.originalUrl,
          message: exception.message,
          trace: exception.stack,
        });
      }
      const body = exception.getResponse();
      // Giống định dạng mặc định của NestJS
      return res
        .status(status)
        .json(
          typeof body === 'string' ? { statusCode: status, message: body } : body,
        );
    }

    AppLogger.write('error', 'error', {
      ip: clientIp(req),
      method: req.method,
      url: req.originalUrl,
      message: (exception as any)?.message,
      trace: (exception as any)?.stack,
    });
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    });
  }
}
