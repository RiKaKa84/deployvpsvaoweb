import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export enum SORT_TYPE {
  ASC = 'ASC',
  DESC = 'DESC',
}

export class StatisticalUserDto {
  @ApiProperty({
    example: 1,
    default: 1,
    minimum: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  readonly page?: number;

  @ApiProperty({
    example: 10,
    default: 10,
    minimum: 10,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  readonly limit?: number;

  @ApiProperty({
    example: SORT_TYPE.DESC,
    required: false,
    enum: SORT_TYPE,
  })
  @IsOptional()
  @IsEnum(SORT_TYPE)
  @IsString()
  readonly sort?: string;

  @ApiProperty({
    example: 'keyword',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.trim())
  readonly fullname?: string;

  @ApiProperty({
    example: 'keyword',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.trim())
  readonly email?: string;

  @ApiProperty({
    enum: ['ADMIN', 'USER', 'BANNED'],
    required: false,
    description: 'Lọc theo vai trò',
  })
  @IsOptional()
  @IsIn(['ADMIN', 'USER', 'BANNED'])
  readonly role?: string;

  @ApiProperty({
    example: 'khanh',
    required: false,
    description: 'Tìm theo họ tên hoặc email',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  readonly keyword?: string;
}
