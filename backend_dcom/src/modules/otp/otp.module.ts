import { Module } from '@nestjs/common';
import { OtpService } from './otp.service';
import { MongooseModule } from '@nestjs/mongoose';
import { OtpSchema, OTP_MODEL } from './schemas/otp.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: OTP_MODEL, schema: OtpSchema }]),
  ],
  providers: [OtpService],
  exports: [OtpService],
})
export class OtpModule {}
