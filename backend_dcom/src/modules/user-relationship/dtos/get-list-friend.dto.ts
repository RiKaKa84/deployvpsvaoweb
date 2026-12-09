import { ApiProperty } from '@nestjs/swagger';
import { Transform, TransformFnParams, Type } from 'class-transformer';
import {
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class GetListFriendsDto {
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
  @Transform(({ value }: TransformFnParams) =>
    value.replace(/[`~!@#$%^&*()_|+\-=?;:'",.<>\{\}\[\]\\\/]/gi),
  )
  @IsOptional()
  @IsString()
  readonly keyword?: string;
}

export class UserParamDto {
  @ApiProperty({
    required: true,
    example: '63f86333366eeb5f27309486',
    description: 'id of the user who wants to get the friends list',
  })
  @IsString()
  @IsNotEmpty()
  @IsMongoId()
  readonly userParamId: string;
}
