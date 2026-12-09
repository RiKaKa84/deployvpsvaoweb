import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';

export class AcceptFriendRequestDto {
  @ApiProperty({ example: '63f5eb19204178c5a005e6c6' })
  @IsMongoId()
  @IsString()
  @IsNotEmpty()
  friendRequestId: string;
}

export class RefuseFriendRequestDto {
  @ApiProperty({ example: '63f5eb19204178c5a005e6c6' })
  @IsMongoId()
  @IsString()
  @IsNotEmpty()
  friendRequestId: string;
}

export class SenderIdDto {
  @ApiProperty({ example: '63f5eb19204178c5a005e6c6' })
  @IsMongoId()
  @IsString()
  @IsNotEmpty()
  senderId: string;
}

export class ReceiverIdDto {
  @ApiProperty({ example: '63f5eb19204178c5a005e6c6' })
  @IsMongoId()
  @IsString()
  @IsNotEmpty()
  receiverId: string;
}

