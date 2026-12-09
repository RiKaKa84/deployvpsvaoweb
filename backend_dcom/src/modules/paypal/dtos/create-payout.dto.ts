import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsMongoId, IsNumber, IsString, Min } from 'class-validator';

export class CreatePayoutDto {
  @ApiProperty({
    example: 'receiverId',
  })
  @IsString()
  readonly receiver: string;
  @ApiProperty({
    example: 10,
  })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  readonly amount: number;
}
