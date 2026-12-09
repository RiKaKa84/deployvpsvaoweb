import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { SORT_TYPE } from './statistical-user.dto';
import { PAY_TYPE } from 'src/modules/paypal/pay.constant';

export enum PAY_TYPE_ADMIN {
  DEPOSIT = 'DEPOSIT',
  WITHDRAW = 'WITHDRAW',
  ALL = 'ALL',
}
export class GetTransactionPayAdminDto {
  @ApiProperty({
    example: PAY_TYPE_ADMIN.ALL,
    enum: PAY_TYPE_ADMIN,
  })
  @IsEnum(PAY_TYPE_ADMIN)
  @IsString()
  readonly payType?: string;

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

  @ApiProperty({
    example: SORT_TYPE.DESC,
    required: false,
    enum: SORT_TYPE,
  })
  @IsOptional()
  @IsEnum(SORT_TYPE)
  @IsString()
  readonly sort?: string;

  @ApiProperty({
    example: 'transactionId',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.trim())
  readonly transactionId?: string;

  @ApiProperty({
    example: 'emailPayer',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.trim())
  readonly emailPayer?: string;

  @ApiProperty({
    example: 'emailPayee',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.trim())
  readonly emailPayee?: string;
}
