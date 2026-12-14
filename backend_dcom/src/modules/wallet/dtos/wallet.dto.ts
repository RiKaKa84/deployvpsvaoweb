import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  DONATE_MAX,
  DONATE_MESSAGE_MAX,
  DONATE_MIN,
  TOPUP_MAX,
  TOPUP_METHOD,
  TOPUP_MIN,
  TOPUP_STATUS,
} from '../wallet.constants';

export class CreateTopupDto {
  @ApiProperty({ example: 50 })
  @Type(() => Number)
  @IsInt({ message: 'Số token phải là số nguyên.' })
  @Min(TOPUP_MIN, { message: `Nạp tối thiểu ${TOPUP_MIN} token.` })
  @Max(TOPUP_MAX, { message: `Nạp tối đa ${TOPUP_MAX} token mỗi lần.` })
  readonly tokens: number;

  @ApiProperty({ example: TOPUP_METHOD.VIETQR, required: false })
  @IsOptional()
  @IsIn(Object.values(TOPUP_METHOD))
  readonly method?: TOPUP_METHOD;
}

export class DonateDto {
  @ApiProperty()
  @IsMongoId({ message: 'Bài viết không hợp lệ.' })
  readonly postId: string;

  @ApiProperty({ example: 10 })
  @Type(() => Number)
  @IsInt({ message: 'Số token phải là số nguyên.' })
  @Min(DONATE_MIN, { message: `Tặng tối thiểu ${DONATE_MIN} token.` })
  @Max(DONATE_MAX, { message: `Tặng tối đa ${DONATE_MAX} token mỗi lần.` })
  readonly amount: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(DONATE_MESSAGE_MAX, { message: `Lời nhắn tối đa ${DONATE_MESSAGE_MAX} ký tự.` })
  readonly message?: string;

  /** Khóa chống gửi trùng (mỗi lần bấm "Tặng" sinh một khóa mới ở trình duyệt) */
  @ApiProperty()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{8,64}$/, { message: 'Khóa giao dịch không hợp lệ.' })
  readonly idempotencyKey: string;
}

export class WalletHistoryQueryDto {
  @IsOptional()
  @IsIn(['ALL', 'TOPUP', 'DONATE', 'RECEIVE'])
  readonly type?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  readonly page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  readonly limit?: number;
}

export class AdminTopupQueryDto {
  @IsOptional()
  @IsIn(['ALL', ...Object.values(TOPUP_STATUS)])
  readonly status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  readonly keyword?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  readonly page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  readonly limit?: number;
}

export class AdminTopupActionDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  readonly note?: string;
}

export class OrderCodeParam {
  @Matches(/^DC\d{8}[A-Z0-9]{4,6}$/, { message: 'Mã đơn không hợp lệ.' })
  readonly code: string;
}
