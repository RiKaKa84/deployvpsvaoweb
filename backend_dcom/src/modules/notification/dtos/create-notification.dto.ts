import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { NOTIFICATION_TYPE } from '../notification.constant';

export class CreateNotificationDto {
  @ApiProperty({
    example: 'senderId',
  })
  @IsMongoId()
  @IsNotEmpty()
  @IsString()
  readonly senderId: string;

  @ApiProperty({
    example: 'receiverId',
  })
  @IsMongoId()
  @IsNotEmpty()
  @IsString()
  readonly receiverId: string;

  @ApiProperty({
    example: NOTIFICATION_TYPE.FRIEND_REQUEST,
  })
  @IsNotEmpty()
  @IsString()
  @IsEnum(NOTIFICATION_TYPE)
  readonly type: string;

  @ApiProperty({
    example: 'postId',
  })
  @IsOptional()
  @IsMongoId()
  @IsString()
  readonly postId?: string;

  @ApiProperty({
    example: 'commentId',
  })
  @IsOptional()
  @IsMongoId()
  @IsString()
  readonly commentId?: string;

  @IsOptional()
  readonly quantity?: number;
}
