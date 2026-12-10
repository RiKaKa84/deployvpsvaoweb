import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

/** Mã 6 số từ ứng dụng xác thực HOẶC mã khôi phục dạng xxxxx-xxxxx */
const CODE_REGEX = /^(\d{6}|[0-9a-fA-F]{5}-?[0-9a-fA-F]{5})$/;
const CODE_MESSAGE = 'Mã xác thực không hợp lệ (6 số hoặc mã khôi phục).';

export class TwoFactorEnableDto {
  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'Mã xác thực gồm đúng 6 chữ số.' })
  readonly code: string;
}

export class TwoFactorConfirmDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  readonly password: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(CODE_REGEX, { message: CODE_MESSAGE })
  readonly code: string;
}

export class TwoFactorLoginDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  readonly twoFactorToken: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(CODE_REGEX, { message: CODE_MESSAGE })
  readonly code: string;
}
