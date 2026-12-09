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
export class Albumpayload {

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
  @IsNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => FilePayload)
  files: FilePayload[];
}

export class PostNormalPayload {
  @ApiProperty({
    example: 'content',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @Transform(({ value }) => value.trim())
  readonly content?: string;

  @ApiProperty({
    required: true,
  })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => Albumpayload)
  album?: Albumpayload;
}

export class CreateNormalPostDto {
  @ApiProperty({
    example: PostActionOn.PERSONAL,
  })
  @IsEnum(PostActionOn)
  @Transform(({ value }) => value.toString().trim())
  @IsNotEmpty()
  readonly on: string;

  @ApiProperty({
    example: PostTypes.NORMAL,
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
  @Type(() => PostNormalPayload)
  payloadPost: PostNormalPayload;
}
