import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsMongoId, IsNotEmpty } from 'class-validator';

export class DeletePostByIdDto {
  @ApiProperty({
    example: 'postId',
  })
  @IsNotEmpty()
  @IsMongoId()
  @Transform(({ value }) => value.trim())
  readonly postId: string;
}
