import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsString } from 'class-validator';

export class DeletePayTransactionDto {
  @ApiProperty({
    example: 'payId',
  })
  @IsString()
  @IsMongoId()
  readonly payId: string;
}
