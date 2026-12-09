import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';

export class DeleteMessageByConversationUserDto {
  @ApiProperty({
    example: 'conversationUserId',
  })
  @IsMongoId()
  @IsNotEmpty()
  @IsString()
  readonly conversationUserId: string;
}
