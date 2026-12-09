import { Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AppGateway } from './gateways/app.gateway';
import { GatewayController } from './gateway.controller';
import { GatewayService } from './gateway.service';
import { GatewaySessionManager } from './gateway.session';
import { UsersModule } from '../users/users.module';
import { ConversationModule } from '../conversation/conversation.module';
import { NotificationModule } from '../notification/notification.module';
import { UserRelationshipModule } from '../user-relationship/user-relationship.module';

@Module({
  imports: [
    UsersModule,
    ConversationModule,
    NotificationModule,
    UserRelationshipModule,
  ],
  controllers: [GatewayController],
  providers: [GatewayService, GatewaySessionManager, AppGateway, JwtService],
  exports: [GatewayService],
})
export class GatewayModule {}
