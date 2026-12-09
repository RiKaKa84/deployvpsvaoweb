import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';

export class EmailDto {
  @ApiProperty({
    example: 'duong19120@gmail.com',
  })
  @IsEmail()
  @IsNotEmpty()
  readonly email: string;
}
