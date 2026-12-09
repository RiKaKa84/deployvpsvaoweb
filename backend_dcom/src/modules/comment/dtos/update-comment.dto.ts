import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateCommentDto {
  @ApiProperty({
    example: 'commentId',
  })
  @IsString()
  @Transform(({ value }) => value.trim())
  @IsNotEmpty()
  @IsMongoId()
  readonly commentId: string;

  @ApiProperty({
    example: 'content',
  })
  @IsString()
  @Transform(({ value }) => value.trim())
  @IsOptional()
  readonly content: string;
}
