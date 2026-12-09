import { ApiProperty } from '@nestjs/swagger';
import { Transform, TransformFnParams, Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Min, min } from 'class-validator';

export class RecentAddedFriendsDto {
  @ApiProperty({
    example: 1,
    description: 'page',
    minimum: 1,
    required: false,
  })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(1)
  readonly page?: number;

  @ApiProperty({
    example: 10,
    description: 'limit',
    minimum: 1,
    required: false,
  })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(1)
  readonly limit?: number;

  @ApiProperty({
    example: 1,
    description: 'about how many days?',

    minimum: 1,
    required: false,
  })
  @Type(() => Number)
  @IsNumber()
  readonly recent?: number;

  @ApiProperty({
    example: 'search',
    required: false,
  })
  @Transform(({ value }: TransformFnParams) =>
    value.replace(/[`~!@#$%^&*()_|+\-=?;:'",.<>\{\}\[\]\\\/]/gi),
  )
  @IsOptional()
  @IsString()
  readonly keyword?: string;
}
