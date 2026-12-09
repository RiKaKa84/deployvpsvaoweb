import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsString } from 'class-validator';

export class DeleteUserDto {
  @ApiProperty({
    example: 'userId',
  })
  @IsString()
  @IsMongoId()
  readonly deleteUserId: string;
}
