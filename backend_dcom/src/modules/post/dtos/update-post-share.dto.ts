import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { PostPrivacies } from '../post.constants';
import { userMentionPayload } from './update-post-normal.dto';

export class UpdatePostSharePayload {
  @ApiProperty({
    example: 'content',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.trim())
  readonly content?: string;
}

export class UpdatePostShareDto {
  @ApiProperty({
    example: PostPrivacies.PUBLIC,
  })
  @IsEnum(PostPrivacies)
  @IsOptional()
  @Transform(({ value }) => value.toString().trim())
  readonly privacy?: string;

  @ApiProperty({
    example: ['xuhuong'],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  readonly tags?: string[];

  @ApiProperty({
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  readonly isPinned?: PostPrivacies;

  @ApiProperty({
    required: true,
  })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => userMentionPayload)
  readonly userMentions?: userMentionPayload;

  @ApiProperty({
    required: true,
  })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => UpdatePostSharePayload)
  updatePostShare?: UpdatePostSharePayload;
}
