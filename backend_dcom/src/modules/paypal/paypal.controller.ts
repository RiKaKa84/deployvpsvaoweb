import { HttpException, HttpStatus } from '@nestjs/common';
import {
  Body,
  Controller,
  Get,
  Request,
  Post,
  Res,
  UseGuards,
  Query,
} from '@nestjs/common';
import { PaypalService } from './paypal.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { CreatePaymentDto } from './dtos/create-payment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { GetTransactionPayDto } from './dtos/get-transaction.dto';
import { CreatePayoutDto } from './dtos/create-payout.dto';

@ApiTags('paypal')
@Controller('paypal')
export class PaypalController {
  constructor(private readonly paypalService: PaypalService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/create-payment')
  async createPayment(
    @Body() createPaymentInput: CreatePaymentDto,
    @Request() req: any,
  ) {
    // Đã ngừng nạp qua PayPal (tỉ giá cũ 1 USD = 100 token). Dùng /wallet/topup (VietQR, 1 token = 5.000đ).
    throw new HttpException(
      'Nạp token qua PayPal đã ngừng. Vui lòng nạp bằng mã QR trong trang Ví token.',
      HttpStatus.GONE,
    );
  }

  @Get('/success')
  async paySuccess(@Request() req: any, @Res() res: any) {
    throw new HttpException('Nạp token qua PayPal đã ngừng.', HttpStatus.GONE);
  }

  @Get('/test')
  async test(@Request() req: any, @Res() res: any) {
    return res.redirect((process.env.FE_URL || 'http://localhost:3000').split(',')[0].trim());
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-transition-pay')
  async getTransactionPay(
    @Query() getTransactionPayInput: GetTransactionPayDto,
    @Request() req: any,
  ) {
    return this.paypalService.getTransactionPay(
      req.user._id,
      getTransactionPayInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/create-payout')
  async createPayout(
    @Body() createPayoutInput: CreatePayoutDto,
    @Request() req: any,
  ) {
    return await this.paypalService.createPayout(
      req.user._id,
      createPayoutInput,
    );
  }
  // @Get('/test')
  // async payout(@Request() req: any, @Res() res: any) {
  //   return res.redirect('http://localhost:3000/');
  // }
}
