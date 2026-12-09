import { Module } from '@nestjs/common';
import { OtpService } from './otp.service';
import { OtpController } from './otp.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { OtpSchema, OTP_MODEL } from './schemas/otp.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: OTP_MODEL, schema: OtpSchema }]),
  ],
  controllers: [OtpController],
  providers: [OtpService],
  exports: [OtpService],
})
export class OtpModule {}
