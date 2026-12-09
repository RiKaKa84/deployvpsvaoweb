import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleService } from 'src/modules/role/role.service';
import { RoleEnum } from 'src/modules/role/enums/role.enum';
import { AppLogger, clientIp } from '../logger/app-logger.service';
import { ROLES_KEY } from './roles.decorator';

/**
 * Phân quyền theo vai trò (RBAC). Dùng sau JwtAuthGuard:
 *   @UseGuards(JwtAuthGuard, RolesGuard) @Roles(RoleEnum.ADMIN)
 * Vai trò được đọc từ collection `roles` trong MongoDB (không tin dữ liệu từ client/JWT).
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly roleService: RoleService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<RoleEnum[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || !required.length) return true;

    const req = context.switchToHttp().getRequest();
    const userId = req.user?._id;
    const roles = userId ? await this.roleService.getRolesByUserId(userId) : [];
    const ok = required.some((r) => roles.includes(r));

    AppLogger.audit(ok ? 'PRIVILEGED_ACCESS' : 'PRIVILEGE_DENIED', {
      userId,
      ip: clientIp(req),
      method: req.method,
      url: req.originalUrl,
      required,
    });
    if (!ok) throw new ForbiddenException('Permission denied.');
    return true;
  }
}
