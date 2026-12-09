import { JwtService } from '@nestjs/jwt';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { WsException } from '@nestjs/websockets';
import { GatewayService } from './gateway.service';

function parseJwt(token: string) {
  if (token) {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
  }
  return;
}
export class WsAdapter extends IoAdapter {
  private readonly gatewayService: GatewayService;
  private readonly jwtService: JwtService;

  create(port: number, options?: any) {
    try {
      const server = super.createIOServer(port, options);
      server.use(async (socket: any, next) => {
        try {
          const accessToken =
            socket.handshake.auth?.token ||
            socket.handshake.headers?.authorization;
          const tokenDecode = parseJwt(accessToken);
          console.log(tokenDecode);
          if (!accessToken) {
            socket.user = null;
            return next();
          }

          socket.user = tokenDecode;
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
