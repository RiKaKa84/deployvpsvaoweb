import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsMongoId, IsNotEmpty, IsNumber, min, Min } from 'class-validator';

export class GetAllMediaByUserDto {
  @ApiProperty({
    example: '6417df105cc55a631dfa50c8',
  })
  @IsMongoId()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  readonly userParamId: string;
}
export class GetAllMediaQueryDto {
  @ApiProperty({
    example: 1,
  })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  readonly page?: number;

  @ApiProperty({
    example: 10,
  })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  readonly limit?: number;
}
