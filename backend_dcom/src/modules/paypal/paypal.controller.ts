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
    return await this.paypalService.createPayment(
      createPaymentInput,
      req.user._id,
    );
  }

  @Get('/success')
  async paySuccess(@Request() req: any, @Res() res: any) {
    return this.paypalService.paySuccess(req, res);
  }

  @Get('/test')
  async test(@Request() req: any, @Res() res: any) {
    return res.redirect('http://localhost:3000/');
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
