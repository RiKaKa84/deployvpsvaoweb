import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';

export class CreateFriendRequestDto {
  @ApiProperty({ example: '63c1820fc62d4350743a93e1' })
  @IsMongoId()
  @IsString()
  @IsNotEmpty()
  receiverId: string;
}
