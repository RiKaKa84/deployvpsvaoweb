import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { ReactionOn, ReactionTypes } from '../reaction.constants';

export class CreateReactionDto {
  @ApiProperty({
    example: ReactionOn.POST,
    enum: ReactionOn,
    required: true,
  })
  @IsString()
  @IsNotEmpty()
  @IsEnum(ReactionOn)
  on: string;

  @ApiProperty({
    example: ReactionTypes.OK,
    enum: ReactionTypes,
    required: true,
  })
  @IsString()
  @IsNotEmpty()
  @IsEnum(ReactionTypes)
  type: string;

  @ApiProperty({
    example: '64082ecc10a7a8109dfdaaba',
    required: false,
  })
  @IsString()
  @IsMongoId()
  @IsOptional()
  postId?: string;

  @ApiProperty({
    example: '64082ecc10a7a8109dfdaaba',
    required: false,
  })
  @IsString()
  @IsMongoId()
  @IsOptional()
  commentId?: string;

}
