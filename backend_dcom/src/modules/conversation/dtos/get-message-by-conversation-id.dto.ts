import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Min,
} from 'class-validator';

export class GetMessageByConversationId {
  @ApiProperty({
    example: 'conversationId',
  })
  @IsNotEmpty()
  @IsMongoId()
  readonly conversationId: string;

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
