import { Module } from '@nestjs/common';
import { TokenUserService } from './token.service';
import { TokenController } from './token.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { TOKEN_MODEL, TokenSchema } from './schemas/token.schema';
import { TOKEN_TRANSACTION_MODEL, TokenTransactionSchema } from './schemas/token-transaction.schema';
import { PostModule } from '../post/post.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TOKEN_MODEL, schema: TokenSchema },
      { name: TOKEN_TRANSACTION_MODEL, schema: TokenTransactionSchema },
    ]),
    PostModule
  ],
  controllers: [TokenController],
  providers: [TokenUserService],
  exports: [TokenUserService],
})
export class TokenModule {}
