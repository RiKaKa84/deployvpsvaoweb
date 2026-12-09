import { Injectable } from '@nestjs/common';
import { GatewaySessionManager } from './gateway.session';

@Injectable()
export class GatewayService {
  constructor(private readonly gatewaySessionManager: GatewaySessionManager) {}
  async add(userId, socket) {
    this.gatewaySessionManager.setUserSocket(userId, socket);
    socket.emit('connected', {});
  }
  async remove(userId, socket) {
    console.log('disconnect');
    this.gatewaySessionManager.removeUserSocket(userId);
  }
}
