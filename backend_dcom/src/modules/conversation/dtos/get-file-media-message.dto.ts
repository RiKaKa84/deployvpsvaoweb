import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsMongoId, IsNotEmpty, IsString } from 'class-validator';

export enum TypeMediaMessage {
  MEDIA = 'MEDIA',
  FILE = 'FILE',
}

export class GetFileMediaMessageDto {
  @ApiProperty({
    example: 'conversationId',
  })
  @IsNotEmpty()
  @IsMongoId()
  readonly conversationId: string;

  @ApiProperty({
    example: TypeMediaMessage.MEDIA,
    enum: TypeMediaMessage,
  })
  @IsString()
  @IsNotEmpty()
  @IsEnum(TypeMediaMessage)
  readonly type: string;
}
