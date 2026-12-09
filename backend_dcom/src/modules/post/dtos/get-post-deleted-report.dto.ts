import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsMongoId, IsNotEmpty } from 'class-validator';

export class GetPostDeletedReportDto {
  @ApiProperty({
    example: 'postId',
  })
  @IsMongoId()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  readonly postId: string;
}
