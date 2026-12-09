import { ApiProperty } from '@nestjs/swagger';

export class GetCountNotificationDto {
  @ApiProperty({
    example: 'receiverId',
  })
  readonly receiverId: string;
}
