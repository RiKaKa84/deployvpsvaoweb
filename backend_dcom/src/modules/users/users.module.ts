import { USER_TWO_FACTOR_MODEL, UserTwoFactorSchema } from './schemas/user-two-factor.schema';
import { forwardRef, Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { UserSchema, USER_MODEL } from './schemas/user.schema';
import { AlbumFileModule } from '../album-file/album-file.module';
import { AuthModule } from '../auth/auth.module';
import { UserRelationshipModule } from '../user-relationship/user-relationship.module';
import { USER_TASK_MODEL, UserTaskSchema } from './schemas/user-task.schema';
import { TaskModule } from '../task/task.module';
import { CommentModule } from '../comment/comment.module';
import { PostModule } from '../post/post.module';
import { ReactionModule } from '../reaction/reaction.module';
import {
  USER_REPORT_MODEL,
  UserReportSchema,
} from './schemas/user-report.schema';
import { TokenModule } from '../token/token.module';
import { RoleModule } from '../role/role.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: USER_MODEL, schema: UserSchema },
      { name: USER_TASK_MODEL, schema: UserTaskSchema },
      { name: USER_REPORT_MODEL, schema: UserReportSchema },
      { name: USER_TWO_FACTOR_MODEL, schema: UserTwoFactorSchema },
    ]),
    forwardRef(() => AuthModule),
    UserRelationshipModule,
    forwardRef(() => TaskModule),
    forwardRef(() => CommentModule),
    forwardRef(() => PostModule),
    forwardRef(() => AlbumFileModule),
    forwardRef(() => ReactionModule),
    forwardRef(() => TokenModule),
    RoleModule,
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
