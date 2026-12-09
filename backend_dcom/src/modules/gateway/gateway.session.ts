import { Injectable } from '@nestjs/common';
import { AuthenticatedSocket } from './intefaces/authenticated-socket.interface';

export interface IGatewaySessionManager {
  getUserSocket(id: string): AuthenticatedSocket;
  setUserSocket(id: string, socket: AuthenticatedSocket): void;
  removeUserSocket(id: string): void;
  getSockets(): Map<string, AuthenticatedSocket>;
}

@Injectable()
export class GatewaySessionManager implements IGatewaySessionManager {
  private readonly userSessions: Map<string, AuthenticatedSocket> = new Map();

  getUserSocket(id: string) {
    return this.userSessions.get(id);
  }

  setUserSocket(userId: string, socket: AuthenticatedSocket) {
    console.log(userId);
    const user = this.getUserSocket(userId.toString());
    if (!user) {
      this.userSessions.set(userId.toString(), socket);
    }
  }
  removeUserSocket(userId: string) {
    this.userSessions.delete(userId.toString());
  }
  getSockets(): Map<string, AuthenticatedSocket> {
    return this.userSessions;
  }
}
