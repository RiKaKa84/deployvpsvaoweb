import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { MAX_EMAIL_LENGTH } from 'src/common/validation/validation.constants';

export class UserSigninDto {
  @ApiProperty({
    example: 'admin@dcomm.vn',
  })
  @IsString()
  @IsEmail({}, { message: 'Email không hợp lệ.' })
  @IsNotEmpty()
  @MaxLength(MAX_EMAIL_LENGTH)
  readonly email: string;

  @ApiProperty({
    example: 'Admin@123456',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  readonly password: string;
}
