import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { SECURITY_EVENT_TYPES } from '../security.constants';

export class PageDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  readonly page?: number = 1;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  readonly limit?: number = 20;
}

export class AdminSecurityQueryDto extends PageDto {
  @ApiPropertyOptional({ enum: SECURITY_EVENT_TYPES })
  @IsOptional()
  @IsIn(SECURITY_EVENT_TYPES)
  readonly event?: string;

  @ApiPropertyOptional({ example: 'admin@dcomm.vn' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  readonly email?: string;

  @ApiPropertyOptional({ example: '1.2.3.4' })
  @IsOptional()
  @Matches(/^[0-9a-fA-F:.]{2,45}$/, { message: 'IP không hợp lệ.' })
  readonly ip?: string;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsDateString()
  readonly from?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  readonly to?: string;
}

export class StatsQueryDto {
  @ApiPropertyOptional({ example: 24, description: 'Số giờ gần nhất (1-720)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(720)
  readonly hours?: number = 24;
}
