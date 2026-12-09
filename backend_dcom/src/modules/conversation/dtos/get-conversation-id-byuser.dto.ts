import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsString } from 'class-validator';

export class GetConversationIdByUserDto {
  @ApiProperty({
    example: 'userId',
  })
  @IsString()
  @IsMongoId()
  readonly userQueryId: string;
}
