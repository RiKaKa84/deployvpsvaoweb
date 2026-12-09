import { ApiProperty } from '@nestjs/swagger';
import { Transform, TransformFnParams, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import {
  MediaAlbumPrivacy,
  MediaAlbumType,
} from '../album-file.constants';

export class PayLoadUpdateUserAlbumDto {
  @ApiProperty({
    example: 'name album',
  })
  @IsString()
  @IsOptional()
  @Matches(
    /^[a-zA-Z0-9\s_àáãạảăắằẳẵặâấầẩẫậèéẹẻẽêềếểễệđìíĩỉịòóõọỏôốồổỗộơớờởỡợùúũụủưứừửữựỳỵỷỹýÀÁÃẠẢĂẮẰẲẴẶÂẤẦẨẪẬÈÉẸẺẼÊỀẾỂỄỆĐÌÍĨỈỊÒÓÕỌỎÔỐỒỔỖỘƠỚỜỞỠỢÙÚŨỤỦƯỨỪỬỮỰỲỴỶỸÝ]+$/i,
    {
      message: 'Name invalid.',
    },
  )
  @Transform(({ value }: TransformFnParams) => value.trim())
  readonly name?: string;

  @ApiProperty({
    example:
      'https://storage.googleapis.com/station-slova/containers%2Fimages%2F1677641725027-14776387-87ea-46c0-8a53-46ce41567ba2.jpg',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }: TransformFnParams) => value.trim())
  readonly cover?: string;

  @ApiProperty({
    example: MediaAlbumPrivacy.PUBLIC,
  })
  @IsString()
  @IsOptional()
  @IsEnum(MediaAlbumPrivacy)
  readonly privacy?: string;

  @IsBoolean()
  @IsOptional()
  readonly isHighlight?: boolean;
}

export class UpdateUserAlbumDto {
  @ApiProperty({
    example: MediaAlbumType.PERSONAL,
  })
  @IsNotEmpty()
  @IsEnum(MediaAlbumType)
  readonly on: string;

  @ApiProperty({
    required: true,
  })
  @ValidateNested({
    each: true,
  })
  @IsNotEmpty()
  @Type(() => PayLoadUpdateUserAlbumDto)
  payload: PayLoadUpdateUserAlbumDto;
}
