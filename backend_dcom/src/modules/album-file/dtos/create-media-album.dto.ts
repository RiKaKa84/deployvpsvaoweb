import { ApiProperty } from '@nestjs/swagger';
import { Transform, TransformFnParams, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { ACTION_ON } from 'src/common/common.constant';
import { MediaAlbumPrivacy, MediaAlbumType } from '../album-file.constants';

export class MediaAlbumPayloadDto {
  @ApiProperty({
    required: true,
    example: 'User album',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(255)
  @Matches(
    /^[a-zA-Z0-9\s_àáãạảăắằẳẵặâấầẩẫậèéẹẻẽêềếểễệđìíĩỉịòóõọỏôốồổỗộơớờởỡợùúũụủưứừửữựỳỵỷỹýÀÁÃẠẢĂẮẰẲẴẶÂẤẦẨẪẬÈÉẸẺẼÊỀẾỂỄỆĐÌÍĨỈỊÒÓÕỌỎÔỐỒỔỖỘƠỚỜỞỠỢÙÚŨỤỦƯỨỪỬỮỰỲỴỶỸÝ]+$/i,
    {
      message: 'Name of user invalid',
    },
  )
  @Transform(({ value }: TransformFnParams) => value.trim())
  name: string;

  @ApiProperty({
    required: true,
    example: 'PERSONAL',
  })
  @IsEnum(MediaAlbumType)
  @IsString()
  @IsNotEmpty()
  on: string;

  @ApiProperty({
    required: false,
    example:
      'https://storage.googleapis.com/station-slova/containers%2Fimages%2F1677558405296-be2e0e5a-e35c-4b0d-b07e-7fd581140ae7.png',
  })
  @IsOptional()
  @IsString()
  cover?: string;

  @ApiProperty({
    required: true,
    example: 'PUBLIC',
  })
  @IsEnum(MediaAlbumPrivacy)
  @IsString()
  @IsOptional()
  privacy?: string;

  @ApiProperty({
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  isHighlight?: boolean;

  @IsBoolean()
  @IsOptional()
  default?: boolean;
}

export class CreateMediaAlbumDto {
  @ApiProperty({
    example: 'PERSONAL',
    required: true,
  })
  @IsEnum(ACTION_ON)
  @IsString()
  @IsNotEmpty()
  actionOn: string;

  @ApiProperty()
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => MediaAlbumPayloadDto)
  payload: MediaAlbumPayloadDto;
}
