import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsMongoId, IsNotEmpty } from 'class-validator';
import { RoleEnum } from '../enums/role.enum';

export class SetRoleDto {
  @ApiProperty({ example: '63fb197308e502b9ffc34ddf' })
  @IsNotEmpty()
  @IsMongoId()
  readonly userId: string;

  @ApiProperty({ enum: [RoleEnum.ADMIN, RoleEnum.BANNED], example: RoleEnum.BANNED })
  @IsEnum(RoleEnum)
  readonly role: RoleEnum;

  @ApiProperty({ example: true, description: 'true = cấp quyền, false = thu hồi' })
  @IsBoolean()
  readonly enabled: boolean;
}
