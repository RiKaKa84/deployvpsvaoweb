import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ReportUserDto {
  @ApiProperty({
    example: 'reportUserId',
  })
  @IsNotEmpty()
  @IsMongoId()
  readonly reportUserId: string;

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
