import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { PAY_TYPE } from 'src/modules/paypal/pay.constant';

export class GetTransactionPayByAdmin {
  @ApiProperty({
    example: PAY_TYPE.DEPOSIT,
    enum: PAY_TYPE,
  })
  @IsEnum(PAY_TYPE)
  @IsString()
  readonly type: string;

  @ApiProperty({
    example: 'YPY8JF5TQBQ6Q',
  })
  @IsString()
  @IsOptional()
  readonly transactionId: string;

  @ApiProperty({
    example: 1,
    default: 1,
    minimum: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  readonly page?: number;

  @ApiProperty({
    example: 10,
    default: 10,
    minimum: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  readonly limit?: number;
}
