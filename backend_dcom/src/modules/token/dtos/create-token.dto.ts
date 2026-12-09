import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';

export class CreateTokenDto {
  @ApiProperty({
    example: 'ownerId',
  })
  @IsMongoId()
  @IsNotEmpty()
  readonly ownerId: string;
}
