import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { USER_REPORT_TYPE } from '../user.constants';

export class CreateReportPostDto {
  @ApiProperty({
    example: 'postId',
  })
  @IsNotEmpty()
  @IsMongoId()
  readonly postId: string;

  @ApiProperty({
    example: 'description',
  })
  @IsOptional()
  @IsString()
  readonly name?: string;

  @ApiProperty({
    example: 'description',
  })
  @IsOptional()
  @IsString()
  readonly description?: string;
}
