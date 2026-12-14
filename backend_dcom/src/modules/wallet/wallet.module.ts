import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TOKEN_MODEL, TokenSchema } from '../token/schemas/token.schema';
import { TOKEN_TRANSACTION_MODEL, TokenTransactionSchema } from '../token/schemas/token-transaction.schema';
import { POST_MODEL, PostSchema } from '../post/schemas/post.schema';
import { NotificationModule } from '../notification/notification.module';
import { RoleModule } from '../role/role.module';
import { TOPUP_ORDER_MODEL, TopupOrderSchema } from './schemas/topup-order.schema';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TOKEN_MODEL, schema: TokenSchema },
      { name: TOKEN_TRANSACTION_MODEL, schema: TokenTransactionSchema },
      { name: TOPUP_ORDER_MODEL, schema: TopupOrderSchema },
      { name: POST_MODEL, schema: PostSchema },
    ]),
    NotificationModule,
    RoleModule,
  ],
  controllers: [WalletController],
  providers: [WalletService],
  exports: [WalletService],
})
export class WalletModule {}
