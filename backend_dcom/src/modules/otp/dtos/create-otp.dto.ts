import { ApiProperty } from '@nestjs/swagger';
import { Transform, TransformFnParams } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { OTP } from '../enums/otp.enum';

export class CreateOtpDto {
  @ApiProperty({
    example: '',
  })
  @IsString()
  @IsOptional()
  @IsMongoId()
  readonly userId?: string;

  @ApiProperty({
    example: 'aelgbg@gmail.com',
  })
  @IsOptional()
  @IsEmail()
  readonly email?: string;

  @ApiProperty({
    example: '928419',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(6)
  @MinLength(6)
  readonly otp: string;

  @ApiProperty({
    example: OTP.FORGOT,
  })
  @IsString()
  @IsNotEmpty()
  @IsEnum(OTP)
  readonly type: string;
}

export class CreateOtpForgotDto {
  @ApiProperty({
    example: 'aelgbg@gmail.com',
  })
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  @Transform(({ value }: TransformFnParams) => value.toLocaleLowerCase())
  readonly email: string;

  @ApiProperty({
    example: '928419',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(6)
  @MinLength(6)
  readonly otp: string;

  @ApiProperty({
    example: OTP.FORGOT,
  })
  @IsString()
  @IsNotEmpty()
  @IsEnum(OTP)
  readonly type: string;
}
