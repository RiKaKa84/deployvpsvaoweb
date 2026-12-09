import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({
    example: 'aelgbg@gmail.com',
  })
  @IsNotEmpty()
  @IsEmail()
  readonly email: string;
  @ApiProperty({
    example: 'password@123',
  })
  @IsString()
  @IsNotEmpty()
  readonly newPassword: string;
  @ApiProperty({
    example: '6371ha',
  })
  @IsString()
  @MinLength(6)
  @MaxLength(6)
  readonly otp: string;
}
