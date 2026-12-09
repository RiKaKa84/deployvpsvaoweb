import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { CommentOn } from '../comment.constants';

export class CreateCommentDto {
  @ApiProperty({
    example: CommentOn.POST,
    enum: CommentOn,
  })
  @IsString()
  @IsNotEmpty()
  @IsEnum(CommentOn)
  on: string;

  @ApiProperty({
    example: 'content comment ',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value.toString().trim())
  content?: string;

  // @ApiProperty({
  //   example:
  //     'https://scontent.xx.fbcdn.net/v/t39.1997-6/17636433_1747086842269234_2741005990383058944_n.webp?_nc_cat=1&ccb=1-7&_nc_sid=0572db&_nc_ohc=rPCvNGAXAa4AX8SnGhH&_nc_ad=z-m&_nc_cid=0&_nc_ht=scontent.xx&oh=00_AfAYnZ7anY9ykH-TOnit6zli6uJy5ALbG3IuatKa8XZX8g&oe=6415DCC1',
  // })
  // @IsString()
  // @IsOptional()
  // @Transform(({ value }) => value.toString().trim())
  // stickerUrl?: string;

  @ApiProperty({
    example: 'parentId',
  })
  @IsString()
  @IsMongoId()
  @IsOptional()
  @Transform(({ value }) => value.toString().trim())
  parentId?: string;

  @ApiProperty({
    example: 'postId',
  })
  @IsString()
  @IsMongoId()
  @IsOptional()
  @Transform(({ value }) => value.toString().trim())
  postId?: string;

  @ApiProperty({
    example:
      'https://sl-dev-01.s3.ap-southeast-1.amazonaws.com/1680231878000-1ebf3921-ad07-4c34-b09c-7bfc2da5b30c-493dfdd86b9ab7c4ee8b.jpg',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value.toString().trim())
  fileUrl?: string;
  
  @ApiProperty({ example: ['6417df465cc55a631dfa5100'] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @Transform(({ value }) => value.map((el) => el.toString().trim()))
  readonly userMentions?: string[];

}
