import {
  Controller,
  Get,
  UseGuards,
  Request,
  Query,
  Delete,
  Body,
  Post,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { StatisticalUserDto } from './dto/statistical-user.dto';
import { GetListReportPostDto } from './dto/get-list-report-post.dto';
import { DeleteReportDto } from './dto/delete-report-port.dto';
import { DeletePostByIdDto } from './dto/delete-post-by-id.dto';
import { GetListUserReportDto } from './dto/get-list-user-report.dto';
import { DeleteUserDto } from './dto/delete-user.dto';
import { GetTransactionPayAdminDto } from './dto/get-transaction-pay.dto';
import { GetDeletedUserDto } from './dto/get-deleted-user.dto';
import { RestoreUserDto } from './dto/restore-user.dto';
import { DeletePayTransactionDto } from './dto/delete-transaction-pay.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/guards/roles.decorator';
import { RoleEnum } from '../role/enums/role.enum';

// Toàn bộ API quản trị: bắt buộc đăng nhập + vai trò ADMIN (kiểm tra ở tầng guard,
// trước khi vào service — service vẫn giữ kiểm tra cũ làm lớp bảo vệ thứ 2).
@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/statistical-user')
  async statisticalUser(
    @Request() req: any,
    @Query() statisticalUserInput: StatisticalUserDto,
  ) {
    return await this.adminService.statisticalUser(
      req.user._id,
      statisticalUserInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/list-report-post')
  async listReportPost(
    @Request() req: any,
    @Query() getListReportPostInput: GetListReportPostDto,
  ) {
    return await this.adminService.listReportPost(
      req.user._id,
      getListReportPostInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('/delete-user-report')
  async deleteUserReport(
    @Request() req: any,
    @Body() deleteReportInput: DeleteReportDto,
  ) {
    return await this.adminService.deleteUserReport(
      req.user._id,
      deleteReportInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('/delete-post-by-id')
  async deletePostById(
    @Request() req: any,
    @Body() deletePostByIdInput: DeletePostByIdDto,
  ) {
    return await this.adminService.deletePostById(
      req.user._id,
      deletePostByIdInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-list-user-report')
  async getListUserReport(
    @Request() req: any,
    @Query() getListUserReportInput: GetListUserReportDto,
  ) {
    return await this.adminService.getListUserReport(
      req.user._id,
      getListUserReportInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/revenue-statistical')
  async revenueStatistics(@Request() req: any) {
    return await this.adminService.revenueStatistics(req.user._id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('/delete-user')
  async deleteUser(
    @Request() req: any,
    @Body() deleteUserInput: DeleteUserDto,
  ) {
    return await this.adminService.deleteUser(req.user._id, deleteUserInput);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-transaction-pay')
  async getTransactionPay(
    @Request() req: any,
    @Query() getTransactionPayInput: GetTransactionPayAdminDto,
  ) {
    return await this.adminService.getTransactionPay(
      req.user._id,
      getTransactionPayInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-pie-chart')
  async pieChart(@Request() req: any) {
    return await this.adminService.pieChart(req.user._id);
  }
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-line-chart')
  async lineChart(@Request() req: any) {
    return await this.adminService.lineChart(req.user._id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-deleted-user')
  async getDeletedUser(
    @Request() req: any,
    @Query() getDeletedUserInput: GetDeletedUserDto,
  ) {
    return await this.adminService.getDeletedUser(
      req.user._id,
      getDeletedUserInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/restore-user')
  async restoreUser(
    @Request() req: any,
    @Body() restoreUserInput: RestoreUserDto,
  ) {
    return await this.adminService.restoreUser(req.user._id, restoreUserInput);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('/delete-transaction-pay')
  async deleteTransactionPay(
    @Request() req: any,
    @Body() deletePayTransactionInput: DeletePayTransactionDto,
  ) {
    return await this.adminService.deleteTransactionPay(
      req.user._id,
      deletePayTransactionInput,
    );
  }
}
