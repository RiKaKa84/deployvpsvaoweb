import {
  Controller,
  Post,
  UseGuards,
  Request,
  Body,
  Query,
  Get,
} from '@nestjs/common';
import { TokenUserService } from './token.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { DonateTokenDto } from './dtos/donate-token.dto';
import { StakeTokenDto } from './dtos/stake-token.dto';
import { GetTransactionTokenQueryDto } from './dtos/get-transaction-token.dto';

@ApiTags('token')
@Controller('token')
export class TokenController {
  constructor(private readonly tokenUserService: TokenUserService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/donate-token')
  async donateToken(
    @Request() req: any,
    @Body() donateTokenInput: DonateTokenDto,
  ) {
    return this.tokenUserService.donateToken(req.user._id, donateTokenInput);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/stake-token')
  async stakeToken(
    @Request() req: any,
    @Body() stakeTokenInput: StakeTokenDto,
  ) {
    return this.tokenUserService.stakeToken(req.user._id, stakeTokenInput);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/get-transaction-token')
  async getTransactionToken(
    @Request() req: any,
    @Query() getTransactionTokenQueryInput: GetTransactionTokenQueryDto,
  ) {
    return this.tokenUserService.getTransactionToken(
      req.user._id,
      getTransactionTokenQueryInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-token-by-user-id')
  async getUserToken(@Request() req: any) {
    return await this.tokenUserService.getUserToken(req.user._id);
  }
}
