import { Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { PAY_TYPE } from '../pay.constant';

export class CreatePayDto {
  @IsEnum(PAY_TYPE)
  @IsString()
  readonly type: string;

  @IsMongoId()
  @IsString()
  readonly ownerId: string;

  @IsString()
  // @IsEmail()
  readonly emailPayer: string;

  @IsString()
  // @IsEmail()
  readonly emailPayee: string;

  @IsNumber()
  @Type(() => Number)
  readonly amount: number;

  @IsNumber()
  @Type(() => Number)
  readonly transaction_fee: number;

  @IsString()
  readonly transactionId: string;

  @IsString()
  readonly state: string;

  @IsString()
  @IsOptional()
  readonly description?: string;
}
