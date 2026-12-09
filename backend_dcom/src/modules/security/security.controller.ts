import { Controller, Get, Query, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/guards/roles.decorator';
import { RoleEnum } from '../role/enums/role.enum';
import { RoleService } from '../role/role.service';
import { UsersService } from '../users/users.service';
import { SecurityService } from './security.service';
import {
  AdminSecurityQueryDto,
  PageDto,
  StatsQueryDto,
} from './dtos/query-security.dto';

@ApiTags('security')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('security')
export class SecurityController {
  constructor(
    private readonly securityService: SecurityService,
    private readonly roleService: RoleService,
    private readonly usersService: UsersService,
  ) {}

  // ----- Bảo mật tài khoản (người dùng tự xem) -----

  @Get('/me/summary')
  async mySummary(@Request() req: any) {
    const user: any = await this.usersService.findUserById(req.user._id);
    return this.securityService.mySummary(req.user._id, user?.sessionsRevokedAt);
  }

  @Get('/me/events')
  async myEvents(@Request() req: any, @Query() q: PageDto) {
    return this.securityService.myEvents(req.user._id, q);
  }

  // ----- Nhật ký bảo mật (chỉ ADMIN) -----

  @UseGuards(RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get('/admin/events')
  async adminEvents(@Query() q: AdminSecurityQueryDto) {
    return this.securityService.adminEvents(q);
  }

  @UseGuards(RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get('/admin/stats')
  async adminStats(@Query() q: StatsQueryDto) {
    return this.securityService.adminStats(q.hours || 24);
  }

  @UseGuards(RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get('/admin/system')
  async system() {
    return this.securityService.systemStatus();
  }

  @UseGuards(RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get('/admin/banned')
  async banned() {
    return this.roleService.listUsersByRole(RoleEnum.BANNED);
  }
}
