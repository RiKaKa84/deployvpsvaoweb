import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';

export class FindConversationWhenSendMessageDto {
  @ApiProperty({
    example: '642d8b9e69ad9f52970f004b',
  })
  @IsMongoId()
  @IsNotEmpty()
  receiverId: string;
}
