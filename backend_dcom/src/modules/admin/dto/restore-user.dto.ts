import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';

export class RestoreUserDto {
  @ApiProperty({
    example: 'userRestoreId',
  })
  @IsNotEmpty()
  @IsString()
  @IsMongoId()
  readonly userRestoreId: string;
}
