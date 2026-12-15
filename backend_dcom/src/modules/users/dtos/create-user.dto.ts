import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsNotEmpty,
  IsEmail,
  IsString,
  IsEnum,
  IsMongoId,
  Matches,
  MaxLength,
  IsUrl,
  Length,
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  MAX_EMAIL_LENGTH,
  MAX_URL_LENGTH,
  NAME_MESSAGE,
  NAME_REGEX,
  PASSWORD_MESSAGE,
  PASSWORD_REGEX,
} from 'src/common/validation/validation.constants';
import { USER_GENDER } from '../enums/gender.enum';

export class CreateUserDto {
  // Mã OTP email (bắt buộc khi đăng ký công khai — được kiểm tra ở AuthService.signup)
  @ApiProperty({ example: '123456', required: false })
  @IsOptional()
  @IsString()
  @Length(6, 6, { message: 'Mã OTP phải gồm đúng 6 ký tự.' })
  readonly otp?: string;

  @ApiProperty({
    example: 'admin@gmail.com',
  })
  @IsNotEmpty()
  @IsEmail({}, { message: 'Email không hợp lệ.' })
  @MaxLength(MAX_EMAIL_LENGTH)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  readonly email: string;

  // @ApiProperty({
  //   example: 'duong1310',
  // })
  // @IsOptional()
  // @IsString()
  // readonly username?: string;

  @ApiProperty({
    example: 'dong van duong',
  })
  @ApiProperty({
    example: 'firstName',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.normalize('NFC').trim() : value))
  @Matches(NAME_REGEX, { message: NAME_MESSAGE })
  readonly firstName?: string;

  @ApiProperty({
    example: 'lastName',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.normalize('NFC').trim() : value))
  @Matches(NAME_REGEX, { message: NAME_MESSAGE })
  readonly lastName?: string;

  @ApiProperty({
    example: 'fullname',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.normalize('NFC').trim() : value))
  @Matches(NAME_REGEX, { message: NAME_MESSAGE })
  readonly fullName?: string;

  @ApiProperty({
    example: 'avatar',
  })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_URL_LENGTH)
  readonly avatar?: string;

  @ApiProperty({
    example: 'coverImage',
  })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_URL_LENGTH)
  readonly coverImage?: string;

  @ApiProperty({
    example: 'Password@123',
  })
  @IsNotEmpty()
  @IsString()
  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  readonly password: string;

  @ApiProperty({
    example: USER_GENDER.OTHER,
  })
  @IsOptional()
  @IsEnum(USER_GENDER)
  readonly gender?: USER_GENDER;
}

export class GetProfileUserDto {
  @ApiProperty({
    example: '63fb197308e502b9ffc34ddf',
  })
  @IsString()
  @IsMongoId()
  @IsNotEmpty()
  readonly userId: string;
}
