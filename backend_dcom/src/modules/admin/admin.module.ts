import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { USER_MODEL, UserSchema } from '../users/schemas/user.schema';
import { RoleModule } from '../role/role.module';
import {
  USER_REPORT_MODEL,
  UserReportSchema,
} from '../users/schemas/user-report.schema';
import { POST_MODEL, PostSchema } from '../post/schemas/post.schema';
import { PostModule } from '../post/post.module';
import { TOKEN_MODEL, TokenSchema } from '../token/schemas/token.schema';
import { PAY_MODEL, PaySchema } from '../paypal/schemas/pay.schema';
import {
  COMMENT_MODEL,
  CommentSchema,
} from '../comment/schemas/comment.schema';
import {
  REACTION_MODEL,
  ReactionSchema,
} from '../reaction/schemas/reaction.schema';
import {
  TOKEN_TRANSACTION_MODEL,
  TokenTransactionSchema,
} from '../token/schemas/token-transaction.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: USER_MODEL, schema: UserSchema },
      { name: USER_REPORT_MODEL, schema: UserReportSchema },
      { name: TOKEN_MODEL, schema: TokenSchema },
      { name: PAY_MODEL, schema: PaySchema },
      { name: POST_MODEL, schema: PostSchema },
      { name: COMMENT_MODEL, schema: CommentSchema },
      { name: REACTION_MODEL, schema: ReactionSchema },
      { name: TOKEN_TRANSACTION_MODEL, schema: TokenTransactionSchema },
    ]),
    RoleModule,
    PostModule,
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
