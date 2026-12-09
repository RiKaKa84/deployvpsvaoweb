import { Module } from '@nestjs/common';
import { PaypalService } from './paypal.service';
import { PaypalController } from './paypal.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { PAY_MODEL, PaySchema } from './schemas/pay.schema';
import { TokenModule } from '../token/token.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: PAY_MODEL, schema: PaySchema }]),
    TokenModule,
  ],
  controllers: [PaypalController],
  providers: [PaypalService],
  exports: [PaypalService],
})
export class PaypalModule {}
