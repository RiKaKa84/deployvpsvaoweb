import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PostActionOn, PostPrivacies, PostTypes } from '../post.constants';

export class PostSharePayload {
  @ApiProperty({
    example: 'content',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @Transform(({ value }) => value.trim())
  readonly content?: string;

  @ApiProperty({
    example: '64228fe269e8b6a66ac5531f',
  })
  @IsString()
  @IsNotEmpty()
  @IsMongoId()
  @Transform(({ value }) => value.trim())
  readonly refPostId: string;
}

export class CreateSharePostDto {
  @ApiProperty({
    example: PostActionOn.PERSONAL,
  })
  @IsEnum(PostActionOn)
  @Transform(({ value }) => value.toString().trim())
  @IsNotEmpty()
  readonly on: string;

  @ApiProperty({
    example: PostTypes.SHARE,
  })
  @IsEnum(PostTypes)
  @Transform(({ value }) => value.toString().trim())
  @IsNotEmpty()
  readonly type: string;

  @ApiProperty({
    example: PostPrivacies.PUBLIC,
  })
  @IsEnum(PostPrivacies)
  @IsNotEmpty()
  @Transform(({ value }) => value.toString().trim())
  readonly privacy: string;

  @ApiProperty({
    example: '64228fe269e8b6a66ac5531f',
  })
  @IsNotEmpty()
  @IsMongoId()
  @Transform(({ value }) => value.toString().trim())
  readonly originPostId: string;

  @ApiProperty({
    example: ['xuhuong'],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  readonly tags?: string[];

  @ApiProperty({
    example: ['64083f4e2f24b1fabacfc565'],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @Transform(({ value }) => value.filter((el) => el.trim()))
  @Transform(({ value }) => value.map((el) => el.trim()))
  readonly userMentions?: string[];

  @ApiProperty({
    required: true,
  })
  @IsNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => PostSharePayload)
  payloadPost: PostSharePayload;
}
