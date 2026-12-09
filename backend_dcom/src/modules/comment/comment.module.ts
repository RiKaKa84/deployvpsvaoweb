import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CommentController } from './comment.controller';
import { CommentService } from './comment.service';
import { CommentSchema, COMMENT_MODEL } from './schemas/comment.schema';
import { UsersModule } from '../users/users.module';
import { MentionModule } from '../mention/mention.module';
import { PostModule } from '../post/post.module';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: COMMENT_MODEL,
        schema: CommentSchema,
      },
    ]),
    forwardRef(() => PostModule),
    forwardRef(() => UsersModule),
    MentionModule,
    NotificationModule,
  ],
  controllers: [CommentController],
  providers: [CommentService],
  exports: [CommentService],
})
export class CommentModule {}
