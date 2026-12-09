import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';

export class GetNotificationByIdDto {
  @ApiProperty({
    example: 'notificationId',
  })
  @IsNotEmpty()
  @IsMongoId()
  readonly notificationId: string;
}
