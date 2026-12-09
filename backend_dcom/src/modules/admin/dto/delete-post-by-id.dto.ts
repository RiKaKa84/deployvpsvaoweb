import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsString } from 'class-validator';

export class DeletePostByIdDto {
  @ApiProperty({
    example: 'postId',
  })
  @IsMongoId()
  @IsString()
  readonly postId: string;
}
