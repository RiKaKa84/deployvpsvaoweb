import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { OTP } from 'src/modules/otp/enums/otp.enum';

export class SendMailOtpDto {
  @ApiProperty({
    example: 'aelgbg@gmail.com',
  })
  @IsString()
  @IsEmail()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim().toLocaleLowerCase())
  readonly email: string;

  @ApiProperty({
    example: OTP.FORGOT,
  })
  @IsString()
  @IsEnum(OTP)
  @IsNotEmpty()
  readonly type: string;
}
