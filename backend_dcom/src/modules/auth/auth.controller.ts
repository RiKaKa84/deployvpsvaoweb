import { Controller } from '@nestjs/common';
import { Body, Get, Headers, Post, Request, UseGuards } from '@nestjs/common/decorators';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CreateUserDto } from '../users/dtos/create-user.dto';
import { AuthService } from './auth.service';
import { ChangePasswordDto } from './dtos/change-password.dto';
import { ForgotPasswordDto } from './dtos/forgot-password.dto';
import { RefreshTokenDto } from './dtos/refresh-token.dto';
import { SendMailOtpDto } from './dtos/send-mail-otp.dto';
import { UserSigninDto } from './dtos/user-signin.dto';
import { JwtAuthGuard } from './guards/jwt-guards';
import { TokenService } from './token.service';
import {
  TwoFactorConfirmDto,
  TwoFactorEnableDto,
  TwoFactorLoginDto,
} from './dtos/two-factor.dto';
import { VerifyOtpDto } from '../otp/dtos/verify-otp.dto';
import { requestMeta } from 'src/common/logger/app-logger.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly tokenService: TokenService,
  ) {}

  @Post('/signup')
  async signup(
    @Body() createUserInPut: CreateUserDto,
    @Request() req: any,
    @Headers('x-provision-key') provisionKey?: string,
  ) {
    return await this.authService.signup(
      createUserInPut,
      requestMeta(req),
      provisionKey,
    );
  }

  @Post('/signin')
  async signin(@Body() userSigninInput: UserSigninDto, @Request() req: any) {
    return await this.authService.signin(userSigninInput, requestMeta(req));
  }

  /** Đăng xuất khỏi mọi thiết bị (vô hiệu mọi access/refresh token hiện có) */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/logout-all')
  async logoutAll(@Request() req: any) {
    return await this.authService.logoutAll(req.user._id, requestMeta(req));
  }

  @Post('/logout')
  async logout(@Request() req: any) {
    // return this.tokenService.refreshToken(refreshToken);
  }

  @Post('/refresh-token')
  async refreshToken(@Body() refreshToken: RefreshTokenDto) {
    return await this.tokenService.refreshToken(refreshToken);
  }
  @Post('/send-mail-otp')
  async sendMailOtp(
    @Body() sendMailOtpInput: SendMailOtpDto,
    @Request() req: any,
  ) {
    return await this.authService.sendMailOtp(sendMailOtpInput, requestMeta(req));
  }
  @Post('/forgot-password')
  async forgotPassword(
    @Body() forgotPasswordInput: ForgotPasswordDto,
    @Request() req: any,
  ) {
    return await this.authService.forgotPassword(
      forgotPasswordInput,
      requestMeta(req),
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/change-password')
  async changePassword(
    @Body() changePasswordInput: ChangePasswordDto,
    @Request() req: any,
  ) {
    return await this.authService.changePassword(
      req.user._id,
      changePasswordInput,
      requestMeta(req),
    );
  }

  @Post('/verify-otp')
  async verifyOtp(@Body() verifyOtpInput: VerifyOtpDto) {
    return this.authService.verifyOtp(verifyOtpInput);
  }

  // ---------- Xác thực 2 lớp (TOTP) ----------
  @Post('/2fa/login')
  async twoFactorLogin(@Body() dto: TwoFactorLoginDto, @Request() req: any) {
    return await this.authService.twoFactorLogin(dto, requestMeta(req));
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/2fa/status')
  async twoFactorStatus(@Request() req: any) {
    return await this.authService.twoFactorStatus(req.user._id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/2fa/setup')
  async twoFactorSetup(@Request() req: any) {
    return await this.authService.twoFactorSetup(req.user._id, requestMeta(req));
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/2fa/enable')
  async twoFactorEnable(@Body() dto: TwoFactorEnableDto, @Request() req: any) {
    return await this.authService.twoFactorEnable(req.user._id, dto, requestMeta(req));
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/2fa/disable')
  async twoFactorDisable(@Body() dto: TwoFactorConfirmDto, @Request() req: any) {
    return await this.authService.twoFactorDisable(req.user._id, dto, requestMeta(req));
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/2fa/recovery-codes')
  async twoFactorRegenerate(@Body() dto: TwoFactorConfirmDto, @Request() req: any) {
    return await this.authService.twoFactorRegenerate(req.user._id, dto, requestMeta(req));
  }
}
