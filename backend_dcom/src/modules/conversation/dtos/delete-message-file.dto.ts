import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';

export class DeleteMessageFileDto {
  @ApiProperty({
    example: 'conversationFileId',
  })
  @IsMongoId()
  @IsNotEmpty()
  @IsString()
  readonly conversationFileId: string;
}
