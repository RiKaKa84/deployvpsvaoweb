import { SetMetadata } from '@nestjs/common';
import { RoleEnum } from 'src/modules/role/enums/role.enum';

export const ROLES_KEY = 'roles';
/** Đánh dấu route chỉ cho phép các vai trò được liệt kê. VD: @Roles(RoleEnum.ADMIN) */
export const Roles = (...roles: RoleEnum[]) => SetMetadata(ROLES_KEY, roles);
