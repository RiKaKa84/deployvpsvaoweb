import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, Min } from 'class-validator';

export class GetListConversationDto {
  @ApiProperty({
    example: 1,
    required: false,
    minimum: 1,
  })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  @Min(1)
  readonly page?: number;

  @ApiProperty({
    example: 10,
    required: false,
    minimum: 1,
  })
  @IsNumber()
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  readonly limit?: number;
}
