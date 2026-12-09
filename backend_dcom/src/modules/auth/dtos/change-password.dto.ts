import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import {
  PASSWORD_MESSAGE,
  PASSWORD_REGEX,
} from 'src/common/validation/validation.constants';

export class ChangePasswordDto {
  @ApiProperty({
    example: 'currentPassword',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  readonly currentPassword: string;

  @ApiProperty({
    example: 'NewPassword@123',
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  readonly newPassword: string;
}
