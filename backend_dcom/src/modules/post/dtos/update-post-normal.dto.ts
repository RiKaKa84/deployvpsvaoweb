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
import { PostPrivacies } from '../post.constants';

export class FilePayload {
  @ApiProperty({
    example: 'name',
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  readonly name: string;

  @ApiProperty({
    example: '100 KB',
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  readonly size: string;

  @ApiProperty({
    example:
      'https://storage.googleapis.com/station-slova/containers%2Fimages%2F1677640686679-1a085822-b0ac-49f6-ad67-e53026b914fa.png',
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  readonly url: string;
}

export class updateAlbumpayload {
  // @ApiProperty({
  //   example: [
  //     'https://storage.googleapis.com/station-slova/containers%2Fimages%2F1677640686679-1a085822-b0ac-49f6-ad67-e53026b914fa.png',
  //   ],
  // })
  // @IsOptional()
  // @IsArray()
  // @ArrayMinSize(1)
  // @Transform(({ value }) => value.filter((el) => el.trim()))
  // readonly addFiles?: string[];
  @ApiProperty({
    required: true,
    example: [
      {
        name: 'name',
        url: 'https://storage.googleapis.com/station-slova/containers%2Fimages%2F1677640686679-1a085822-b0ac-49f6-ad67-e53026b914fa.png',
        size: '300 KB',
      },
    ],
  })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => FilePayload)
  addFiles?: FilePayload[];

  @ApiProperty({
    example: ['64083246d5962ef1779cd5b1'],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @Transform(({ value }) => value.filter((el) => el.trim()))
  readonly removeFiles?: string[];
}

export class UpdatePostNormalPayload {
  @ApiProperty({
    example: 'content',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.trim())
  readonly content?: string;

  @ApiProperty({
    required: true,
  })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => updateAlbumpayload)
  album?: updateAlbumpayload;
}

export class UpdatePostPosterPayload {
  @ApiProperty({
    example: 'content',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @Transform(({ value }) => value.trim())
  readonly content: string;

  @ApiProperty({
    example: '64102c3485f7d2983fcb1004',
  })
  @IsNotEmpty()
  @IsMongoId()
  @Transform(({ value }) => value.trim())
  readonly posterId: string;
}

export class userMentionPayload {
  @ApiProperty({
    example: ['64083f4e2f24b1fabacfc565'],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @Transform(({ value }) => value.filter((el) => el.trim()))
  @Transform(({ value }) => value.map((el) => el.trim()))
  readonly addUserMentions?: string[];

  @ApiProperty({
    example: ['64083f4e2f24b1fabacfc565'],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @Transform(({ value }) => value.filter((el) => el.trim()))
  @Transform(({ value }) => value.map((el) => el.trim()))
  readonly removeUserMentions?: string[];
}

export class UpdatePostSharePayload {
  @ApiProperty({
    example: 'content',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.trim())
  readonly content?: string;
}

export class UpdatePostDto {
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
  @Type(() => UpdatePostNormalPayload)
  updatePostNormal?: UpdatePostNormalPayload;
}

export class PostIdParamDto {
  @ApiProperty({
    example: '6412c5743a45c4e68e5f1897',
  })
  @IsMongoId()
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  readonly postId: string;
}
