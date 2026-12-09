import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsMongoId, IsNotEmpty, IsNumber, IsOptional } from 'class-validator';

export class GetCommentByPostIdDto {
  @ApiProperty({
    example: 1,
    required: false,
  })
  @IsNumber()
  @Type(() => Number)
  readonly page?: number;

  @ApiProperty({
    example: 10,
    required: false,
  })
  @IsNumber()
  @Type(() => Number)
  readonly limit?: number;

  @ApiProperty({
    example: 'postId',
  })
  @IsNotEmpty()
  @IsMongoId()
  @Transform(({ value }) => value.trim())
  postId: string;
}
