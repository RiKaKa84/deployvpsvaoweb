import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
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

export class SendMessageDto {
  @ApiProperty({
    example: '6439085f184e0898c52c18c0',
  })
  @IsMongoId()
  @Transform(({ value }) => value.trim())
  @IsNotEmpty()
  readonly conversationId: string;

  @ApiProperty({
    example: 'message',
  })
  @IsOptional()
  @MinLength(1)
  @Transform(({ value }) => value.trim())
  readonly message?: string;

  @ApiProperty({
    example: 'url',
  })
  @IsOptional()
  @MinLength(1)
  @Transform(({ value }) => value.trim())
  readonly stickerUrl?: string;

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
  @ArrayMinSize(1)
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
