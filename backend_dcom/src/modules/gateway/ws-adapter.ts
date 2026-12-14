import { JwtService } from '@nestjs/jwt';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { WsException } from '@nestjs/websockets';
import { AppLogger } from 'src/common/logger/app-logger.service';
import { sanitizeOutput } from 'src/common/security/sanitize-output';

/**
 * Socket.io adapter có xác thực JWT.
 * Trước đây token chỉ được *giải mã* (base64) mà không kiểm tra chữ ký → có thể giả mạo user.
 * Nay token được verify bằng JWT_SECRET; token sai/hết hạn → kết nối với socket.user = null.
 */
export class WsAdapter extends IoAdapter {
  private readonly jwt = new JwtService({ secret: process.env.JWT_SECRET });

  create(port: number, options?: any) {
    try {
      const origins = (process.env.FE_URL || 'http://localhost:3000')
        .split(',')
        .map((o) => o.trim().replace(/^'|'$/g, ''))
        .filter(Boolean);
      const server = super.createIOServer(port, {
        ...options,
        cors: { origin: origins, credentials: true },
      });
      server.use(async (socket: any, next) => {
        try {
          const raw: string =
            socket.handshake.auth?.token ||
            socket.handshake.headers?.authorization ||
            '';
          const accessToken = String(raw).replace(/^Bearer\s+/i, '');
          if (!accessToken) {
            socket.user = null;
            return next();
          }
          try {
            socket.user = this.jwt.verify(accessToken, {
              secret: process.env.JWT_SECRET,
            });
          } catch (e) {
            AppLogger.audit('WS_INVALID_TOKEN', {
              ip:
                socket.handshake.headers?.['cf-connecting-ip'] ||
                socket.handshake.address,
              reason: e?.message,
            });
            socket.user = null;
          }
          // Lọc dữ liệu nhạy cảm trong mọi sự kiện gửi tới socket này
          const rawEmit = socket.emit.bind(socket);
          socket.emit = (event: string, ...args: any[]) =>
            rawEmit(event, ...args.map((a) => sanitizeOutput(a, { viewerId: socket.user?._id || null })));
          return next();
        } catch (err) {
          return next(err);
        }
      });
      return server;
    } catch (err) {
      throw new WsException('socket Error');
    }
  }
}
