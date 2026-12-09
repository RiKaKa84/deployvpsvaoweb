import { ApiProperty } from '@nestjs/swagger';

export class GetCountNewMessageDto {
  @ApiProperty({
    example: 'receiverId',
  })
  readonly receiverId: string;
}
