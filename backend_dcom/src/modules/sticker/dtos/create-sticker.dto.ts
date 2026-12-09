import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateStickerDto {
  @ApiProperty({
    example: 'url',
  })
  @IsString()
  @IsNotEmpty()
  readonly url: string;

  @ApiProperty({
    example: 'name',
  })
  @IsString()
  @IsOptional()
  readonly name?: string;
}
