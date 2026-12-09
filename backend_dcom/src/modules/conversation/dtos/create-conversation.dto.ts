import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMinSize, IsArray, IsMongoId, IsNotEmpty } from 'class-validator';

export class CreateConversationDto {
  @ApiProperty({
    example: ['642d8b9e69ad9f52970f004b','6439085f184e0898c52c18c0'],
  })
  @IsArray()
  @ArrayMinSize(1)
  readonly userIds: string[];
}
