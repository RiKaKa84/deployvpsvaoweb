import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/guards/roles.decorator';
import { AppLogger } from 'src/common/logger/app-logger.service';
import { RoleService } from './role.service';
import { RoleEnum } from './enums/role.enum';
import { SetRoleDto } from './dtos/set-role.dto';

/**
 * Quản lý & phân quyền người dùng — chỉ ADMIN.
 * (Trước đây POST /role không cần đăng nhập và GET /role ai đăng nhập cũng xem được.)
 */
@ApiTags('role')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN)
@Controller('role')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Get()
  async findAll() {
    return await this.roleService.findAll();
  }

  @Get('/user/:userId')
  async getRolesOfUser(@Param('userId') userId: string) {
    return { userId, roles: await this.roleService.getRolesByUserId(userId) };
  }

  @Put('/set-role')
  async setRole(@Body() input: SetRoleDto, @Request() req: any) {
    if (String(input.userId) === String(req.user?._id) && input.role === RoleEnum.BANNED) {
      throw new BadRequestException('Không thể tự khóa tài khoản của chính mình.');
    }
    if (String(input.userId) === String(req.user?._id) && input.role === RoleEnum.ADMIN && !input.enabled) {
      throw new BadRequestException('Không thể tự gỡ quyền ADMIN của chính mình.');
    }
    const result = await this.roleService.setRole(
      input.userId,
      input.role,
      input.enabled,
    );
    AppLogger.audit('ROLE_CHANGED', {
      by: req.user?._id,
      target: input.userId,
      role: input.role,
      enabled: input.enabled,
    });
    return result;
  }
}
