import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEmail, IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { OTP } from '../enums/otp.enum';

export class VerifyOtpDto {
  @ApiProperty({
    example: 'aelgbg@gmail.com',
  })
  @IsEmail()
  @IsString()
  @Transform(({ value }) => value.toLocaleLowerCase().trim())
  readonly email: string;

  @ApiProperty({
    example: '123432',
  })
  @IsNotEmpty()
  @IsString()
  readonly otp: string;
  @ApiProperty({
    example: OTP.SIGNUP,
  })
  @IsNotEmpty()
  @IsEnum(OTP)
  @IsString()
  readonly type: string;
}
