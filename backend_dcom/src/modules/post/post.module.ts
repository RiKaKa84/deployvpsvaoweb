import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AlbumFileModule } from '../album-file/album-file.module';
import { MentionModule } from '../mention/mention.module';
import { UsersModule } from '../users/users.module';
import { PostController } from './post.controller';
import { PostService } from './post.service';
import { PostSchema, POST_MODEL } from './schemas/post.schema';
import {
  PostNormalSchema,
  POST_NORMAL_MODEL,
} from './schemas/posts/normal-post.schema';
import {
  PostShareSchema,
  POST_SHARE_MODEL,
} from './schemas/posts/shared-post.schema';
import { UserRelationshipModule } from '../user-relationship/user-relationship.module';
import { AuthModule } from '../auth/auth.module';
import { RoleModule } from '../role/role.module';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: POST_MODEL, schema: PostSchema },
      { name: POST_NORMAL_MODEL, schema: PostNormalSchema },
      {
        name: POST_SHARE_MODEL,
        schema: PostShareSchema,
      },
    ]),
    forwardRef(() => UsersModule),
    forwardRef(() => AlbumFileModule),
    // AlbumFileModule,
    MentionModule,
    UserRelationshipModule,
    forwardRef(() => AuthModule),
    RoleModule,
    NotificationModule,
  ],
  controllers: [PostController],
  providers: [PostService],
  exports: [PostService],
})
export class PostModule {}
