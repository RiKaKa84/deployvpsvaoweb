import { Body, Controller, Get, Param, Post, Query, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/guards/roles.decorator';
import { RoleEnum } from '../role/enums/role.enum';
import { requestMeta } from 'src/common/logger/app-logger.service';
import { WalletService } from './wallet.service';
import {
  AdminTopupActionDto,
  AdminTopupQueryDto,
  CreateTopupDto,
  DonateDto,
  OrderCodeParam,
  WalletHistoryQueryDto,
} from './dtos/wallet.dto';

/**
 * Ví token — mọi số dư, giá gói, cộng/trừ token đều tính ở server.
 * Xác thực bằng JWT trong header Authorization (không dùng cookie) nên không bị CSRF.
 */
@ApiTags('wallet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('/summary')
  summary(@Request() req: any) {
    return this.walletService.summary(req.user._id);
  }

  @Get('/history')
  history(@Request() req: any, @Query() q: WalletHistoryQueryDto) {
    return this.walletService.history(req.user._id, q);
  }

  @Get('/top-receivers')
  topReceivers() {
    return this.walletService.topReceivers(7, 10);
  }

  @Get('/post/:postId/donors')
  postDonors(@Param('postId') postId: string) {
    return this.walletService.postDonors(postId);
  }

  @Post('/topup')
  createTopup(@Request() req: any, @Body() dto: CreateTopupDto) {
    return this.walletService.createTopup(req.user._id, dto, requestMeta(req));
  }

  @Get('/topup/:code')
  getTopup(@Request() req: any, @Param() p: OrderCodeParam) {
    return this.walletService.getTopup(req.user._id, p.code);
  }

  @Post('/topup/:code/cancel')
  cancelTopup(@Request() req: any, @Param() p: OrderCodeParam) {
    return this.walletService.cancelTopup(req.user._id, p.code, requestMeta(req));
  }

  /** Chỉ hoạt động khi PAYMENT_MODE=sandbox */
  @Post('/topup/:code/simulate')
  simulate(@Request() req: any, @Param() p: OrderCodeParam) {
    return this.walletService.simulateTopup(req.user._id, p.code, requestMeta(req));
  }

  @Post('/donate')
  donate(@Request() req: any, @Body() dto: DonateDto) {
    return this.walletService.donate(req.user._id, dto, requestMeta(req));
  }

  // ---------------------------- Quản trị: đơn nạp ----------------------------
  @UseGuards(RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get('/admin/topups')
  adminList(@Query() q: AdminTopupQueryDto) {
    return this.walletService.adminListTopups(q);
  }

  @UseGuards(RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Post('/admin/topups/:code/approve')
  adminApprove(@Request() req: any, @Param() p: OrderCodeParam, @Body() dto: AdminTopupActionDto) {
    return this.walletService.adminApprove(req.user._id, p.code, dto.note, requestMeta(req));
  }

  @UseGuards(RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Post('/admin/topups/:code/reject')
  adminReject(@Request() req: any, @Param() p: OrderCodeParam, @Body() dto: AdminTopupActionDto) {
    return this.walletService.adminReject(req.user._id, p.code, dto.note, requestMeta(req));
  }
}
