import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { CONVERSATION_USER_TYPE } from '../conversation.constant';

export class FilePayloadDto {
  @ApiProperty({
    example: 'ulr',
  })
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.trim())
  readonly url: string;

  @ApiProperty({
    example: '100 KB',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.trim())
  readonly size?: string;

  @ApiProperty({
    example: 'name',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.trim())
  readonly name?: string;
}
export class SendMessageNewConversationDto {
  @ApiProperty({
    example: ['642d8b9e69ad9f52970f004b', '6439085f184e0898c52c18c0'],
  })
  @IsArray()
  @ArrayMinSize(1)
  readonly userIds: string[];
  @ApiProperty({
    example: 'message',
  })
  @IsOptional()
  @MinLength(1)
  @Transform(({ value }) => value.trim())
  readonly message?: string;

  @ApiProperty({
    example: [
      {
        url: 'url',
        size: '100 KB',
        name: 'name file',
      },
    ],
    required: true,
  })
  @ValidateNested({
    each: true,
  })
  @IsOptional()
  @Type(() => FilePayloadDto)
  readonly file?: FilePayloadDto[];

  @ApiProperty({
    example: CONVERSATION_USER_TYPE.TEXT,
  })
  @IsEnum(CONVERSATION_USER_TYPE)
  @IsString()
  @IsNotEmpty()
  readonly type: string;
}
