import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsMongoId, IsNumber, IsString, Min } from 'class-validator';

export class DonateTokenDto {
  @ApiProperty({
    example: 'postId',
  })
  @IsString()
  @IsMongoId()
  readonly postId: string;

  @ApiProperty({
    example: 1,
    default: 1,
  })
  @Min(1)
  @Type(() => Number)
  @IsNumber()
  readonly quantityToken: number;
}
