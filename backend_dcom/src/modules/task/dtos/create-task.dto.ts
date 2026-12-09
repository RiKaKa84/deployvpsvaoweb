import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { TaskAction, TaskName } from '../task.constant';

export class CreateTaskDto {
  @ApiProperty({
    example: TaskAction.CREATE_POST,
  })
  @IsString()
  @IsNotEmpty()
  @IsEnum(TaskAction)
  @Transform(({ value }) => value.trim())
  readonly action: string;

  @ApiProperty({
    example: 'name',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value.trim())
  readonly description?: string;

  @ApiProperty({
    example: 10,
  })
  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  readonly quantityToken: number;

  @ApiProperty({
    example: 10,
  })
  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  readonly numberTask: number;
}
