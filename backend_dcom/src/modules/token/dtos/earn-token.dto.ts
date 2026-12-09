import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { TOKEN_TRANSACTION_TYPE } from '../token.constant';

export class EarnTokenDto {
  @ApiProperty({
    example: 10,
  })
  @Type(() => Number)
  @IsNotEmpty()
  @IsNumber()
  readonly quantityToken: number;

  @ApiProperty({
    example: 'userTaskId',
  })
  @IsString()
  @IsMongoId()
  @IsOptional()
  readonly userTaskId?: string;

  @ApiProperty({
    example: 'ownerId',
  })
  @IsString()
  @IsMongoId()
  @IsOptional()
  readonly ownerIdToken?: string;

  @ApiProperty({
    example: 'senderId',
  })
  @IsString()
  @IsMongoId()
  @IsOptional()
  readonly senderId?: string;

  @ApiProperty({
    example: 'receiverId',
  })
  @IsString()
  @IsMongoId()
  @IsOptional()
  readonly receiverId?: string;

  @ApiProperty({
    example: 'postId',
  })
  @IsString()
  @IsMongoId()
  @IsOptional()
  readonly postId?: string;

  @ApiProperty({
    example: TOKEN_TRANSACTION_TYPE.TASK,
  })
  @IsNotEmpty()
  @IsEnum(TOKEN_TRANSACTION_TYPE)
  readonly type: string;
}
