import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';

export class GetReplyCommentDto {
  @ApiProperty({
    example: 'commentId',
  })
  @IsMongoId()
  @IsNotEmpty()
  readonly commentId: string;
}
