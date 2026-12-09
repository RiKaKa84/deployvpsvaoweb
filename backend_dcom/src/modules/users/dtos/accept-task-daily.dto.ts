import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsMongoId, IsNotEmpty } from 'class-validator';

export class AcceptTaskDailyDto {
  @ApiProperty({
    example: '644660d57283cdd457f8eb09',
  })
  @IsNotEmpty()
  @IsMongoId()
  @Transform(({ value }) => value.trim())
  taskId: string;
}
