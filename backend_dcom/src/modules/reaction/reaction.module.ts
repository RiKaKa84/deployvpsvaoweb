import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PostModule } from '../post/post.module';
import { UsersModule } from '../users/users.module';
import { ReactionController } from './reaction.controller';
import { ReactionService } from './reaction.service';
import { ReactionSchema, REACTION_MODEL } from './schemas/reaction.schema';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: REACTION_MODEL, schema: ReactionSchema },
    ]),
    forwardRef(() => PostModule),
    forwardRef(() => UsersModule),
    NotificationModule,
    PostModule,
  ],
  controllers: [ReactionController],
  providers: [ReactionService],
  exports: [ReactionService],
})
export class ReactionModule {}
