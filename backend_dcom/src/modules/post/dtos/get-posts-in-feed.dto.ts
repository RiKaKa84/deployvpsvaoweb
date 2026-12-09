import { ApiProperty } from '@nestjs/swagger';
import { Transform, TransformFnParams, Type } from 'class-transformer';
import { IsEnum, IsOptional, IsPositive, IsString, Min } from 'class-validator';

export enum GET_POST_FEED {
  'ALL' = 'ALL',
  'FRIEND' = 'FRIEND',
  'GLOBAL' = 'GLOBAL',
}

export enum SORT_TYPE_POST_FEED {
  'CREATED_AT' = 'CREATED_AT',
  'REACTION' = 'REACTION',
}
export class GetPostsInUserFeedDto {
  @ApiProperty({
    example: '1',
    required: false,
    default: '1',
  })
  @IsOptional()
  @IsPositive()
  @Min(1)
  @Type(() => Number)
  page?: number;

  @ApiProperty({
    example: '10',
    required: false,
    default: '10',
  })
  @IsOptional()
  @IsPositive()
  @Min(1)
  @Type(() => Number)
  limit?: number;

  @ApiProperty({
    example: SORT_TYPE_POST_FEED.CREATED_AT,
    enum: SORT_TYPE_POST_FEED,
    required: false,
  })
  @IsOptional()
  @IsEnum(SORT_TYPE_POST_FEED)
  readonly sort?: string;

  @ApiProperty({
    example: GET_POST_FEED.ALL,
    enum: GET_POST_FEED,
    required: false,
  })
  @IsOptional()
  @IsEnum(GET_POST_FEED)
  readonly type?: string;
}
