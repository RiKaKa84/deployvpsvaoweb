import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import {
  MAX_EMAIL_LENGTH,
  OTP_REGEX,
  PASSWORD_MESSAGE,
  PASSWORD_REGEX,
} from 'src/common/validation/validation.constants';

export class ForgotPasswordDto {
  @ApiProperty({
    example: 'aelgbg@gmail.com',
  })
  @IsNotEmpty()
  @IsEmail()
  @MaxLength(MAX_EMAIL_LENGTH)
  readonly email: string;

  @ApiProperty({
    example: 'Password@123',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  readonly newPassword: string;

  @ApiProperty({
    example: '6371ha',
  })
  @IsString()
  @Matches(OTP_REGEX, { message: 'OTP phải gồm đúng 6 ký tự chữ/số.' })
  readonly otp: string;
}
