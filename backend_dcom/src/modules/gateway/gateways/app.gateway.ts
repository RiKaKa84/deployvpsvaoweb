import {
  BadRequestException,
  ForbiddenException,
  Logger,
  UseGuards,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import { GatewaySessionManager } from '../gateway.session';
import { AuthenticatedSocket } from '../intefaces/authenticated-socket.interface';

import * as dotenv from 'dotenv';
import { UsersService } from 'src/modules/users/users.service';
import { GLOBAL_MESSAGES } from 'src/common/common.constant';
import { ConversationService } from 'src/modules/conversation/conversation.service';
import { JoinRoomChatDto } from '../dtos/join-room-chat.dto';
import { SendTextMessageDto } from '../dtos/send-text-message.dto';
import { GetCountNewMessageDto } from '../dtos/get-count-new-message.dto';
import { OnEvent } from '@nestjs/event-emitter';
import { EmitCommand } from 'src/common/common.emit.command';
import { NotificationService } from 'src/modules/notification/notification.service';
import { sendNewNotification } from '../dtos/send-new-notification.dto';
import { FriendOnlineDto } from '../dtos/friend-online.dto';
import { UserRelationshipService } from 'src/modules/user-relationship/user-relationship.service';
dotenv.config();

@WebSocketGateway({
  cors: {
    cors: {
      origin: '*',
    },
  },
  methods: ['GET', 'POST'],
  transports: ['websocket', 'polling'],
})
export class AppGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(AppGateway.name);
  constructor(
    private readonly sessions: GatewaySessionManager,
    private userService: UsersService,
    private jwtService: JwtService,
    private conversationService: ConversationService,
    private readonly notificationService: NotificationService,
    private readonly userRelationShipService: UserRelationshipService,
  ) {}

  @WebSocketServer()
  server: Server;

  async handleConnection(socket: AuthenticatedSocket, ...args: any[]) {
    console.log('Incoming Connection');

    let token = socket?.handshake?.headers?.authorization;
    if (socket.handshake?.auth?.token) {
      token = socket.handshake?.auth?.token;
    }
    if (!token) {
      socket.disconnect();
      return;
      throw new BadRequestException(GLOBAL_MESSAGES.UNAUTHORIZED);
    }
    const decodeToken = this.jwtService.decode(token);
    const userId = decodeToken['_id'];
    const user = await this.userService.findUserById(userId);
    if (!user) {
      socket.disconnect();
    }
    socket.user = user;
    this.sessions.setUserSocket(socket.user?._id, socket);
    socket.emit('connected', {});
  }

  async handleDisconnect(socket: AuthenticatedSocket) {
    console.log('handleDisconnect');
    console.log(`${socket.user?._id} - ${socket.user?.fullname} disconnected.`);
    this.sessions.removeUserSocket(socket.user?._id);
  }

  @SubscribeMessage('getOnlineGroupUsers')
  async handleGetOnlineGroupUsers(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() { userId }: { userId: string },
  ) {
    const online = this.sessions.getSockets();
    const listUserId = [];
    const listSocketUserId = [];
    online.forEach((value, key) => {
      listUserId.push(key.toString());
      listSocketUserId.push(value);
    });
    if (listUserId.includes(userId)) {
      socket.emit('onlineGroupUsersReceived', { isOnline: true });
    } else {
      socket.emit('onlineGroupUsersReceived', { isOnline: false });
    }
  }

  @SubscribeMessage('getOnlineListUsers')
  async handleGetOnlineListUsers(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() { userIds }: { userIds: string[] },
  ) {
    const online = this.sessions.getSockets();
    const listUserId = [];
    const listSocketUserId = [];
    online.forEach((value, key) => {
      listUserId.push(key.toString());
      listSocketUserId.push(value);
    });

    const listUserOnline = [];
    userIds.forEach((el) => {
      if (listUserId.includes(el.toString())) {
        listUserOnline.push({ userId: el, isOnline: true });
      } else {
        listUserOnline.push({ userId: el, isOnline: false });
      }
    });
    socket.emit('listUserOnline', { listUserOnline });
  }

  // -------------------------- Conversation----------------------

  @SubscribeMessage('conversation:join-room')
  async handleJoinRoomMessage(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: JoinRoomChatDto,
  ) {
    //room == conversationId
    const { roomId } = payload;
    const conversation = await this.conversationService.findConversationById(
      roomId,
    );
    if (!conversation) {
      throw new WsException('conversation not found');
    }
    socket.join(payload.roomId);
  }

  @SubscribeMessage('conversation:leave-room')
  async handleLeaveRoomMessage(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: JoinRoomChatDto,
  ) {
    //room == conversationId
    const { roomId } = payload;
    const conversation = await this.conversationService.findConversationById(
      roomId,
    );
    if (!conversation) {
      throw new WsException('Error RoomId');
    }
    socket.leave(payload.roomId);
  }

  @SubscribeMessage('conversation:send-text-message')
  async sendTextMessage(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: SendTextMessageDto,
  ) {
    const { conversationUserId, roomId } = payload;
    const conversation = await this.conversationService.findConversationById(
      roomId,
    );
    let userReceiverId = null;
    conversation.userIds.forEach((el) => {
      if (el.toString() !== socket.user._id.toString()) {
        userReceiverId = el;
      }
    });
    const message = await this.conversationService.getMessageById(
      userReceiverId,
      conversationUserId,
    );
    socket.to(roomId).emit('conversation:send-text-message', message);
  }

  //----------------------count new message---------------------------------
  @SubscribeMessage('conversation:get-count-new-message')
  async getNewCountMessage(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: GetCountNewMessageDto,
  ) {
    const { receiverId } = payload;
    const socketUserReceiver = this.sessions.getUserSocket(receiverId);
    const countMessage = await this.conversationService.getCountMessageSocket(
      receiverId,
    );
    console.log(socketUserReceiver);
    if (socketUserReceiver && Object.keys(socketUserReceiver)) {
      socketUserReceiver.emit('conversation:get-count-new-message', {
        countMessage,
      });
    }
  }

  // ------------------------------------------count new notification ---------------------------------------
  // @SubscribeMessage('notification:count-new-notification')
  @OnEvent(EmitCommand.NOTIFICATION_GET_NEW_COUNT, { async: true })
  async countNewNotification(payload: GetCountNewMessageDto) {
    const { receiverId } = payload;
    const socketUserReceiver = this.sessions.getUserSocket(
      receiverId.toString(),
    );
    const countNotification =
      await this.notificationService.getCountNotificationSocket(
        receiverId.toString(),
      );
    if (socketUserReceiver && Object.keys(socketUserReceiver)) {
      socketUserReceiver.emit('notification:count-new-notification', {
        countNotification,
      });
    }
  }

  @OnEvent(EmitCommand.NOTIFICATION_SEND_NEW_NOTIFICATION, { async: true })
  async sendNewNotification(payload: sendNewNotification) {
    const { receiverId, notificationId } = payload;
    const socketUserReceiver = this.sessions.getUserSocket(
      receiverId.toString(),
    );
    const notification = await this.notificationService.getNotificationById(
      notificationId,
    );
    if (socketUserReceiver && Object.keys(socketUserReceiver)) {
      socketUserReceiver.emit('notification:send-new-notification', {
        notification,
      });
    }
  }
  @OnEvent(EmitCommand.PAYPAL_PAYMENT, { async: true })
  async payment(payload: any) {
    console.log(payload);
    const { userId, url } = payload;
    const socketUserReceiver = this.sessions.getUserSocket(userId.toString());
    if (socketUserReceiver && Object.keys(socketUserReceiver)) {
      socketUserReceiver.emit('paypal:payment', { url });
    }
  }

  @SubscribeMessage('user:friend-online')
  async friendOnline(
    @ConnectedSocket() socket: AuthenticatedSocket,
    // @MessageBody() payload: FriendOnlineDto,
  ) {
    const userId = socket.user._id;
    const listFriendIds =
      await this.userRelationShipService.getListFriendSocketByUserId(userId);
    if (listFriendIds.length) {
      const listUserOnline = [];
      const listUserId = [];
      const online = this.sessions.getSockets();
      online.forEach((value, key) => {
        listUserId.push(key.toString());
      });

      listFriendIds.forEach((el) => {
        if (listUserId.includes(el._id.toString())) {
          listUserOnline.push({ user: el, isOnline: true });
        } else {
          listUserOnline.push({ user: el, isOnline: false });
        }
      });
      listUserOnline.sort((x, y) => {
        return x.isOnline === y.isOnline ? 0 : x.isOnline ? -1 : 1;
      });
      console.log(socket.user);
      socket.emit('user:friend-online', { listUserOnline });
    } else {
      socket.emit('user:friend-online', { listUserOnline: [] });
    }
  }
}
