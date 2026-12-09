import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsOptional,
  IsNotEmpty,
  IsEmail,
  IsString,
  IsEnum,
  IsMongoId,
} from 'class-validator';
import { USER_GENDER } from '../enums/gender.enum';

export class CreateUserDto {
  @ApiProperty({
    example: 'admin@gmail.com',
  })
  @IsNotEmpty()
  @IsEmail()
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
  readonly firstName?: string;

  @ApiProperty({
    example: 'lastName',
  })
  @IsOptional()
  @IsString()
  readonly lastName?: string;

  @ApiProperty({
    example: 'fullname',
  })
  @IsOptional()
  @IsString()
  readonly fullName?: string;

  @ApiProperty({
    example: 'avatar',
  })
  @IsOptional()
  @IsString()
  readonly avatar?: string;

  @ApiProperty({
    example: 'coverImage',
  })
  @IsOptional()
  @IsString()
  readonly coverImage?: string;

  @ApiProperty({
    example: 'password123',
  })
  @IsNotEmpty()
  @IsString()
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
