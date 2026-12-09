import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsOptional } from 'class-validator';

export class DeleteReportDto {
  @ApiProperty({
    example: 'reportId',
  })
  @IsMongoId()
  @IsNotEmpty()
  @IsOptional()
  readonly reportId: string;
}
