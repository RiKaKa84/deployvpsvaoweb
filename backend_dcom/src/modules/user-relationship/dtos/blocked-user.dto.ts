import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';

export class BlockedFriendDto {
  @ApiProperty({
    example: 'user blockedId',
  })
  @IsString()
  @IsNotEmpty()
  readonly blockedId: string;
}

export class UnBlockedFriendDto {
  @ApiProperty({
    example: 'user un blockedId',
  })
  @IsString()
  @IsNotEmpty()
  readonly unBlockedId: string;
}

export class CheckIsBlockedDto {
  @ApiProperty({
    example: 'userIdCheck',
  })
  @IsNotEmpty()
  @IsMongoId()
  readonly userIdCheck: string;
}
