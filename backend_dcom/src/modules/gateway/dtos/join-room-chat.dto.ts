import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId } from 'class-validator';

export class JoinRoomChatDto {
  @IsMongoId()
  readonly roomId: string;
}
