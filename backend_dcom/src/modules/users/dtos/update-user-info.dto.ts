import { ApiProperty } from '@nestjs/swagger';
import { Transform, TransformFnParams } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  Validate,
} from 'class-validator';
import { USER_GENDER } from '../enums/gender.enum';

export class UpdateUserInfoDto {
  @ApiProperty({
    example: 'first name',
    required: false,
  })
  @IsOptional()
  @MinLength(1)
  @MaxLength(20)
  @Matches(
    /^[a-zA-Z\s_àáãạảăắằẳẵặâấầẩẫậèéẹẻẽêềếểễệđìíĩỉịòóõọỏôốồổỗộơớờởỡợùúũụủưứừửữựỳỵỷỹýÀÁÃẠẢĂẮẰẲẴẶÂẤẦẨẪẬÈÉẸẺẼÊỀẾỂỄỆĐÌÍĨỈỊÒÓÕỌỎÔỐỒỔỖỘƠỚỜỞỠỢÙÚŨỤỦƯỨỪỬỮỰỲỴỶỸÝ]+$/i,
    {
      message: 'first name invalid.',
    },
  )
  @IsString()
  @Transform(({ value }: TransformFnParams) => value.trim())
  readonly firstName?: string;

  @ApiProperty({
    example: 'last name',
    required: false,
  })
  @IsOptional()
  @MinLength(1)
  @MaxLength(20)
  @Matches(
    /^[a-zA-Z\s_àáãạảăắằẳẵặâấầẩẫậèéẹẻẽêềếểễệđìíĩỉịòóõọỏôốồổỗộơớờởỡợùúũụủưứừửữựỳỵỷỹýÀÁÃẠẢĂẮẰẲẴẶÂẤẦẨẪẬÈÉẸẺẼÊỀẾỂỄỆĐÌÍĨỈỊÒÓÕỌỎÔỐỒỔỖỘƠỚỜỞỠỢÙÚŨỤỦƯỨỪỬỮỰỲỴỶỸÝ]+$/i,
    {
      message: 'Last name invalid.',
    },
  )
  @Transform(({ value }: TransformFnParams) => value.trim())
  @IsString()
  readonly lastName?: string;

  @ApiProperty({
    example: 'fullname',
    required: false,
  })
  @IsOptional()
  @MinLength(1)
  @MaxLength(30)
  @Matches(
    /^[a-zA-Z\s_àáãạảăắằẳẵặâấầẩẫậèéẹẻẽêềếểễệđìíĩỉịòóõọỏôốồổỗộơớờởỡợùúũụủưứừửữựỳỵỷỹýÀÁÃẠẢĂẮẰẲẴẶÂẤẦẨẪẬÈÉẸẺẼÊỀẾỂỄỆĐÌÍĨỈỊÒÓÕỌỎÔỐỒỔỖỘƠỚỜỞỠỢÙÚŨỤỦƯỨỪỬỮỰỲỴỶỸÝ]+$/i,
    {
      message: 'Full name invalid.',
    },
  )
  @IsString()
  readonly fullname?: string;

  @ApiProperty({
    example: USER_GENDER.FEMALE,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }: TransformFnParams) => value.trim())
  @IsString()
  @IsEnum(USER_GENDER)
  readonly gender?: string;

  @ApiProperty({
    example: 'about',
    required: false,
  })
  @IsOptional()
  @IsString()
  readonly aboutMe?: string;


  @ApiProperty({
    example:
      'https://storage.googleapis.com/station-slova/containers%2Fimages%2F1677558405296-be2e0e5a-e35c-4b0d-b07e-7fd581140ae7.png',
  })
  @IsOptional()
  @IsString()
  avatar?: string;

  @ApiProperty({
    example:
      'https://storage.googleapis.com/station-slova/containers%2Fimages%2F1677558405296-be2e0e5a-e35c-4b0d-b07e-7fd581140ae7.png',
  })
  @IsOptional()
  coverImage?: string;

  @ApiProperty({
    example: '2023-02-22T10:29:51.278Z',
    required: false,
  })
  @IsOptional()
  @IsString()
  dateOfBirth?: Date;
}
