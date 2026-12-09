import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsMongoId, IsNotEmpty, IsOptional } from 'class-validator';

export class UpdateMentionDto {
  @ApiProperty({
    example: '64082ecc10a7a8109dfdaaba',
  })
  @IsArray()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  readonly addUserMentions: string[];

  @ApiProperty({
    example: '64082ecc10a7a8109dfdaaba',
  })
  @IsArray()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  readonly removeUserMentions: string[];

  @IsOptional()
  @IsMongoId()
  @Transform(({ value }) => value.trim())
  readonly postId?: string;

  @IsOptional()
  @IsMongoId()
  @Transform(({ value }) => value.trim())
  readonly commentId?: string;
}
