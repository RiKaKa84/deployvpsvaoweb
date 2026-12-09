import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';

export class RemoveFriendRequestDto {
  @ApiProperty({
    example: '63f64a05cac5da93009161f5',
  })
  @IsMongoId()
  @IsString()
  @IsNotEmpty()
  friendId: string;
}
