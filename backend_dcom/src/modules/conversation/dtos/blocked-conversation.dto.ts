import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';

export class BlockedConversationDto {
  @ApiProperty({
    example: 'senderId',
  })
  @IsMongoId()
  @IsNotEmpty()
  readonly senderId: string;

  @ApiProperty({
    example: 'receiverId',
  })
  @IsMongoId()
  @IsNotEmpty()
  readonly receiverId: string;
}
