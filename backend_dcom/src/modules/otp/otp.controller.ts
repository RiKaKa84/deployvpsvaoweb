import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateOtpDto, CreateOtpForgotDto } from './dtos/create-otp.dto';
import { OtpService } from './otp.service';

@ApiTags('Otp')
@Controller('otp')
export class OtpController {
  constructor(private readonly otpService: OtpService) {}
  @Get()
  randomOtp() {
    return this.otpService.randomOtp();
  }
  
}
