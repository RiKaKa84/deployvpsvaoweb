import { IsEnum, IsMongoId, IsNumber, IsString } from 'class-validator';
import { TOKEN_TRANSACTION_TYPE } from '../token.constant';
import { Type } from 'class-transformer';

export class DepositTokenDto {
  @IsString()
  @IsMongoId()
  payId: string;

  @IsString()
  @IsMongoId()
  receiverId: string;

  @IsString()
  @IsEnum(TOKEN_TRANSACTION_TYPE)
  readonly type: string;

  @IsNumber()
  @Type(() => Number)
  readonly quantityToken: number;
}
