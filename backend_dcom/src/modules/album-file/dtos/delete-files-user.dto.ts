import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsMongoId,
  IsNotEmpty,
  ValidateNested,
} from 'class-validator';

class Payload {
  @ApiProperty({
    example: 'albumId',
  })
  @IsNotEmpty()
  @IsMongoId()
  @Transform(({ value }) => value.trim())
  readonly albumId: string;

  @ApiProperty({
    example: 'fileId',
  })
  @IsNotEmpty()
  @IsMongoId()
  @Transform(({ value }) => value.trim())
  readonly fileId: string;
}

export class DeleteFilesUserDto {
  @ApiProperty({
    example: [
      {
        fileId: '6424111bbb7ea323f2d0bc85',
        albumId: '6417df105cc55a631dfa50ca',
      },
    ],
    required: true,
  })
  @IsArray()
  @ValidateNested({
    each: true,
  })
  @Type(() => Payload)
  readonly listFilesDelete: Payload[];
}
