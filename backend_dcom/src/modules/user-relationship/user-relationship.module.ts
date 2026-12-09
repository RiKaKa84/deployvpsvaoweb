import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import {
  FriendRequestSchema,
  FRIEND_REQUEST_MODEL,
} from './schemas/friend-request.schema';
import {
  UserRelationshipSchema,
  USER_RELATIONSHIP_MODEL,
} from './schemas/user-relationship.schema';
import { UserRelationshipController } from './user-relationship.controller';
import { UserRelationshipService } from './user-relationship.service';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: USER_RELATIONSHIP_MODEL,
        schema: UserRelationshipSchema,
      },
      {
        name: FRIEND_REQUEST_MODEL,
        schema: FriendRequestSchema,
      },
    ]),
    forwardRef(() => UsersModule),
    NotificationModule,
  ],
  controllers: [UserRelationshipController],
  providers: [UserRelationshipService],
  exports: [UserRelationshipService],
})
export class UserRelationshipModule {}
