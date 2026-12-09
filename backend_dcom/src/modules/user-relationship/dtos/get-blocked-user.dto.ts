import { ApiProperty } from '@nestjs/swagger';
import { Transform, TransformFnParams, Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class GetBlockedUserDto {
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
    example: 'search',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }: TransformFnParams) =>
    value.replace(/[`~!@#$%^&*()_|+\-=?;:'",.<>\{\}\[\]\\\/]/gi),
  )
  readonly keyword?: string;
}
