import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({
    example:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJfaWQiOiI2M2ZiMTk3MzA4ZTUwMmI5ZmZjMzRkZGYiLCJ1c2VybmFtZSI6ImR1b25nMTMxMCIsImVtYWlsIjoiYWRtaW5AZ21haWwuY29tIiwiaWF0IjoxNjc3NjYwODg5LCJleHAiOjE2ODAyNTI4ODl9.itOhnaofMYupTbsA8QLpbzelZ3XFyVGOEmbThMbS9rY',
  })
  @IsString()
  @IsNotEmpty()
  readonly refreshToken: string;
}
