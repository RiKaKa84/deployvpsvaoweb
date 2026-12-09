import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';

export class ChangePasswordDto {
  @ApiProperty({
    example: 'currentPassword',
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  readonly currentPassword: string;

  @ApiProperty({
    example: 'newPassword123',
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  readonly newPassword: string;
}
