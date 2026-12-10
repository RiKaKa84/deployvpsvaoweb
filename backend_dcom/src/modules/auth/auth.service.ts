import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
  forwardRef,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createCipheriv, randomBytes, scrypt } from 'crypto';
import { Model } from 'mongoose';
import { EReturnStatus, GLOBAL_MESSAGES } from 'src/common/common.constant';
import { CommonReturn } from 'src/common/helpers';
import { CreateUserDto } from '../users/dtos/create-user.dto';
import { UsersService } from '../users/users.service';
import { UserSigninDto } from './dtos/user-signin.dto';
import { REFRESH_TOKEN_MODEL } from './schemas/refresh-token.schema';
import * as bcrypt from 'bcrypt';
import { IUserJWT } from './interfaces/user-jwt.interface';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { TokenService } from './token.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EmitCommand } from 'src/common/common.emit.command';
import { ForgotPasswordDto } from './dtos/forgot-password.dto';
import { SendMailOtpDto } from './dtos/send-mail-otp.dto';
import { MailService } from '../mail/mail.service';
import { OtpService } from '../otp/otp.service';
import { timingSafeEqual } from 'crypto';
import { OTP } from '../otp/enums/otp.enum';
import { ChangePasswordDto } from './dtos/change-password.dto';
import { RefreshTokenDocument } from './interfaces/refresh-token.interface';
import { VerifyOtpDto } from '../otp/dtos/verify-otp.dto';
import { RoleService } from '../role/role.service';
import { AppLogger } from 'src/common/logger/app-logger.service';
import {
  TwoFactorConfirmDto,
  TwoFactorEnableDto,
  TwoFactorLoginDto,
} from './dtos/two-factor.dto';
import {
  checkTotpCode,
  createTotpSetup,
  decryptTotpSecret,
  encryptTotpSecret,
  generateRecoveryCodes,
  hashRecoveryCode,
  isRecoveryCodeFormat,
} from './two-factor.util';

/** Khóa IP khi nhập sai mật khẩu liên tiếp (có thể đổi qua .env) */
const LOGIN_MAX_FAILS = Number(process.env.LOGIN_MAX_FAILS || 5);
const LOGIN_LOCK_MS = Number(process.env.LOGIN_LOCK_MINUTES || 5) * 60 * 1000;
const TFA_MAX_FAILS = 5;
const TFA_LOCK_MS = 10 * 60 * 1000;
const TFA_CHALLENGE_TTL = '5m';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(REFRESH_TOKEN_MODEL)
    private readonly RefreshTokenModel: Model<RefreshTokenDocument>,
    @Inject(forwardRef(() => UsersService))
    private readonly userService: UsersService,
    private readonly jwtService: JwtService,
    private readonly tokenService: TokenService,
    private readonly eventEmitter: EventEmitter2,
    private readonly mailService: MailService,
    private readonly otpService: OtpService,
    private readonly roleService: RoleService,
  ) {}

  /** Khoá cấp tài khoản (PROVISION_KEY) cho script triển khai/seed — bỏ qua OTP khi trùng khớp */
  private isProvisionKey(key?: string): boolean {
    const expected = process.env.PROVISION_KEY;
    if (!expected || !key) return false;
    const a = Buffer.from(String(key));
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  async signup(
    createUserInPut: CreateUserDto,
    meta: Record<string, any> = {},
    provisionKey?: string,
  ) {
    const { otp, ...userData } = createUserInPut;
    const provisioned = this.isProvisionKey(provisionKey);
    // Bắt buộc xác thực email bằng OTP ở SERVER (trước đây chỉ kiểm tra ở trình duyệt nên có thể bỏ qua)
    if (!provisioned && process.env.REQUIRE_SIGNUP_OTP !== 'false') {
      if (!otp) {
        throw new BadRequestException(
          'Vui lòng nhập mã OTP đã gửi tới email của bạn.',
        );
      }
      try {
        await this.otpService.verify(
          { email: userData.email, type: OTP.SIGNUP, otp },
          true,
        );
      } catch (err) {
        AppLogger.audit('SIGNUP_OTP_REJECTED', { ...meta, email: userData.email });
        throw err;
      }
    }
    const newUser = await this.userService.create(userData as CreateUserDto);
    if (!newUser || !newUser._id) {
      throw new HttpException('cannot create user !', HttpStatus.BAD_REQUEST);
    }
    AppLogger.audit('USER_SIGNUP', {
      ...meta,
      userId: newUser._id,
      email: newUser.email,
      provisioned,
    });
    // Không trả mật khẩu (dù đã hash) về client
    delete (newUser as any).password;
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { newUser },
    });
  }

  async signin(userSigninInput: UserSigninDto, meta: Record<string, any> = {}) {
    const ip = String(meta.ip || 'unknown');
    this.assertIpNotLocked(ip, meta, userSigninInput.email);
    const userFound = await this.userService.findUserByEmail(
      userSigninInput.email.trim().toLocaleLowerCase(),
    );
    // Dùng chung một thông báo để kẻ tấn công không dò được email nào tồn tại
    const LOGIN_FAILED = 'Email hoặc mật khẩu không đúng.';
    if (!userFound || !userFound._id) {
      AppLogger.audit('LOGIN_FAILED', {
        ...meta,
        email: userSigninInput.email,
        reason: 'EMAIL_NOT_FOUND',
      });
      this.registerLoginFail(ip, meta, userSigninInput.email, LOGIN_FAILED);
    }

    const isPassword = await bcrypt.compareSync(
      userSigninInput.password,
      userFound.password,
    );
    if (!isPassword) {
      AppLogger.audit('LOGIN_FAILED', {
        ...meta,
        email: userFound.email,
        userId: userFound._id,
        reason: 'WRONG_PASSWORD',
      });
      this.registerLoginFail(
        ip,
        { ...meta, userId: userFound._id },
        userFound.email,
        LOGIN_FAILED,
      );
    }
    if (await this.roleService.isBanned(String(userFound._id))) {
      AppLogger.audit('LOGIN_BLOCKED_BANNED', {
        ...meta,
        userId: userFound._id,
        email: userFound.email,
      });
      throw new HttpException('Tài khoản đã bị khóa.', HttpStatus.FORBIDDEN);
    }
    this.loginFails.delete(ip);

    // Bật 2FA → chưa cấp token, trả "thẻ thử thách" ngắn hạn để nhập mã 6 số ở bước 2
    if (userFound.twoFactorEnabled) {
      const twoFactorToken = this.jwtService.sign(
        { _id: String(userFound._id), purpose: '2fa-login' },
        { secret: this.twoFactorChallengeSecret(), expiresIn: TFA_CHALLENGE_TTL },
      );
      AppLogger.audit('LOGIN_2FA_REQUIRED', {
        ...meta,
        userId: userFound._id,
        email: userFound.email,
      });
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        data: { requiresTwoFactor: true, twoFactorToken },
      });
    }
    return this.issueSession(userFound, meta);
  }

  /** Cấp access/refresh token sau khi đã qua mọi bước xác thực */
  private async issueSession(userFound: any, meta: Record<string, any> = {}) {
    const jwtPayload: IUserJWT = {
      _id: userFound._id,
      username: userFound.username,
      email: userFound.email,
    };
    const jwtOptions: JwtSignOptions = {
      expiresIn: process.env.JWT_EXPIRES_IN,
      secret: process.env.JWT_SECRET,
    };
    const refreshOptions: JwtSignOptions = {
      expiresIn: process.env.JWT_REFRESH_TOKEN_EXPIRES_IN,
      secret: process.env.JWT_REFRESH_TOKEN_SECRET_KEY,
    };

    const refreshPayload = {
      _id: userFound._id,
      username: userFound.username,
      email: userFound.email,
    };
    const access_token = await this.tokenService.generateToken(
      jwtPayload,
      jwtOptions,
    );
    const refresh_token = await this.tokenService.generateToken(
      refreshPayload,
      refreshOptions,
    );
    this.eventEmitter.emit(
      EmitCommand.USER_SIGN_IN_REFRESH_TOKEN,
      refresh_token,
    );
    const checkRole = await this.roleService.checkRoleAdminByUserId(
      userFound._id,
    );
    let isAdmin = false;
    if (checkRole) {
      isAdmin = true;
    }
    AppLogger.audit('LOGIN_SUCCESS', {
      ...meta,
      userId: userFound._id,
      email: userFound.email,
      isAdmin,
    });
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        user: {
          _id: userFound._id,
          email: userFound.email,
          fullname: userFound.fullname,
        },
        access_token,
        refresh_token,
        isAdmin,
      },
    });
  }

  async forgotPassword(
    forgotPasswordInput: ForgotPasswordDto,
    meta: Record<string, any> = {},
  ) {
    const { email, otp, newPassword } = forgotPasswordInput;
    const userFound = await this.userService.findUserByEmail(email);
    if (!userFound || !userFound._id) {
      throw new BadRequestException('Email not exist.');
    }
    try {
      // consume = true: mã chỉ dùng được 1 lần, có hạn dùng và giới hạn số lần nhập sai
      await this.otpService.verify(
        { email: userFound.email, type: OTP.FORGOT, otp },
        true,
      );
    } catch (err) {
      AppLogger.audit('OTP_INCORRECT', { ...meta, userId: userFound._id, email: userFound.email });
      throw err;
    }
    const changePassword = await this.userService.updatePasswordByUserId(
      userFound._id,
      newPassword,
    );
    if (!changePassword) {
      throw new BadRequestException('Cannot forgot password.');
    }
    // Đặt lại mật khẩu → đăng xuất mọi thiết bị đang đăng nhập
    await this.userService.revokeSessions(userFound._id);
    await this.tokenService.revokeAll(userFound._id);
    AppLogger.audit('PASSWORD_RESET', { ...meta, userId: userFound._id, email: userFound.email });
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Forgot password successfully.',
    });
  }

  async sendMailOtp(
    sendMailOtpInput: SendMailOtpDto,
    meta: Record<string, any> = {},
  ) {
    const { type } = sendMailOtpInput;
    let email = sendMailOtpInput.email.trim().toLowerCase();
    let userId: string | null = null;

    const userFound = await this.userService.findUserByEmail(email);
    if (type === OTP.SIGNUP) {
      if (userFound) {
        throw new BadRequestException('Email này đã được đăng ký.');
      }
    } else {
      if (!userFound) {
        throw new BadRequestException('Email không tồn tại trong hệ thống.');
      }
      userId = userFound._id;
      email = userFound.email;
    }

    // Tạo mã (huỷ mã cũ, chặn xin mã dồn dập) rồi GỬI EMAIL THẬT
    const otpDoc = await this.otpService.issue({ email, userId, type });
    try {
      await this.mailService.sendOtpMail(
        email,
        otpDoc.otp,
        type,
        this.otpService.ttlSeconds,
      );
    } catch (err) {
      // Gửi lỗi → huỷ mã vừa tạo để người dùng xin lại ngay, không bị chặn 60 giây
      await this.otpService.invalidate(otpDoc._id);
      AppLogger.audit('OTP_SEND_FAILED', { ...meta, email, type });
      throw err;
    }
    AppLogger.audit('OTP_SENT', { ...meta, email, type });

    // TUYỆT ĐỐI không trả mã OTP về client (trước đây trả nguyên document chứa mã)
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        email,
        expiresInSeconds: this.otpService.ttlSeconds,
        resendAfterSeconds: this.otpService.resendSeconds,
      },
      message: 'Mã OTP đã được gửi tới email của bạn.',
    });
  }

  async changePassword(
    userId: string,
    changePasswordInput: ChangePasswordDto,
    meta: Record<string, any> = {},
  ) {
    const userFound = await this.userService.findUserById(userId);
    if (!userFound) {
      throw new BadRequestException('User not found.');
    }
    const { currentPassword, newPassword } = changePasswordInput;
    const checkPassword = bcrypt.compareSync(
      currentPassword,
      userFound['password'],
    );
    if (!checkPassword) {
      AppLogger.audit('CHANGE_PASSWORD_FAILED', { ...meta, userId, email: userFound.email });
      throw new BadRequestException('current password incorrect.');
    }
    const changePass = await this.userService.updatePasswordByUserId(
      userId,
      newPassword,
    );
    if (!changePass) {
      throw new BadRequestException('Changs password failed.');
    }
    // Đổi mật khẩu → đăng xuất mọi thiết bị khác
    await this.userService.revokeSessions(userId);
    await this.tokenService.revokeAll(userId);
    AppLogger.audit('PASSWORD_CHANGED', { ...meta, userId, email: userFound.email });
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { user: { _id: changePass['_id'], email: changePass['email'] } },
      message: 'Change password successully.',
    });
  }

  async logoutAll(userId: string, meta: Record<string, any> = {}) {
    const userFound = await this.userService.findUserById(userId);
    if (!userFound) {
      throw new BadRequestException('User not found.');
    }
    await this.userService.revokeSessions(userId);
    await this.tokenService.revokeAll(userId);
    AppLogger.audit('SESSIONS_REVOKED', { ...meta, userId, email: userFound.email });
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Đã đăng xuất khỏi mọi thiết bị.',
    });
  }

  async getUserbyRequest(req: any) {
    const token = req.headers?.authorization;
    if (!token) {
      return null;
      // throw new UnauthorizedException(GLOBAL_MESSAGES.UNAUTHORIZED);
    }
    const user = this.tokenService.decodeToken(token.replace(/^Bearer\s/, ''));
    if (!user) {
      throw new UnauthorizedException(GLOBAL_MESSAGES.UNAUTHORIZED);
    }
    const userId = user['_id'];
    return await this.userService.findUserById(userId);
  }

  async verifyOtp(verifyOtpInput: VerifyOtpDto) {
    return this.otpService.verifyOtp(verifyOtpInput);
  }

  // ============ Khóa IP khi sai mật khẩu nhiều lần ============
  private loginFails = new Map<string, { n: number; until: number; last: number }>();

  private lockResponse(until: number) {
    const seconds = Math.max(1, Math.ceil((until - Date.now()) / 1000));
    const mins = Math.ceil(seconds / 60);
    return new HttpException(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message: `Bạn đã nhập sai mật khẩu quá ${LOGIN_MAX_FAILS} lần. Địa chỉ IP này bị tạm khóa đăng nhập, vui lòng thử lại sau ${mins} phút.`,
        retryAfterSeconds: seconds,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  /** Dọn các mục đã hết hạn để Map không phình to */
  private cleanupLoginFails(now: number) {
    if (this.loginFails.size < 5000) return;
    for (const [k, v] of this.loginFails) {
      if (v.until < now && now - v.last > LOGIN_LOCK_MS) this.loginFails.delete(k);
    }
  }

  private assertIpNotLocked(ip: string, meta: Record<string, any>, email?: string) {
    const e = this.loginFails.get(ip);
    if (e && e.until > Date.now()) {
      AppLogger.audit('LOGIN_BLOCKED_IP', { ...meta, email, until: new Date(e.until) });
      throw this.lockResponse(e.until);
    }
  }

  /** Ghi nhận 1 lần sai; đủ LOGIN_MAX_FAILS lần thì khóa IP trong LOGIN_LOCK_MS */
  private registerLoginFail(
    ip: string,
    meta: Record<string, any>,
    email: string,
    message: string,
  ): never {
    const now = Date.now();
    this.cleanupLoginFails(now);
    let e = this.loginFails.get(ip);
    // Hết khóa, hoặc lần sai trước đã quá lâu → đếm lại từ đầu
    if (!e || (e.until && e.until <= now) || now - e.last > LOGIN_LOCK_MS) {
      e = { n: 0, until: 0, last: now };
    }
    e.n += 1;
    e.last = now;
    this.loginFails.set(ip, e);
    if (e.n >= LOGIN_MAX_FAILS) {
      e.until = now + LOGIN_LOCK_MS;
      AppLogger.audit('LOGIN_IP_LOCKED', {
        ...meta,
        email,
        fails: e.n,
        lockMinutes: LOGIN_LOCK_MS / 60000,
      });
      throw this.lockResponse(e.until);
    }
    const left = LOGIN_MAX_FAILS - e.n;
    throw new HttpException(
      {
        statusCode: HttpStatus.BAD_REQUEST,
        message: `${message} Bạn còn ${left} lần thử trước khi bị tạm khóa ${LOGIN_LOCK_MS / 60000} phút.`,
        attemptsLeft: left,
      },
      HttpStatus.BAD_REQUEST,
    );
  }

  // ===================== 2FA (TOTP) =====================
  private tfaFails = new Map<string, { n: number; until: number }>();

  /** Khóa riêng cho "thẻ thử thách" 2FA — không dùng được làm access token */
  private twoFactorChallengeSecret() {
    return `${process.env.JWT_SECRET}:2fa-challenge`;
  }

  private assertNotLocked(userId: string) {
    const e = this.tfaFails.get(userId);
    if (e && e.until > Date.now()) {
      const mins = Math.ceil((e.until - Date.now()) / 60000);
      throw new HttpException(
        `Nhập sai quá nhiều lần. Vui lòng thử lại sau ${mins} phút.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private registerFail(userId: string, meta: Record<string, any>) {
    const e = this.tfaFails.get(userId) || { n: 0, until: 0 };
    if (e.until && e.until <= Date.now()) {
      e.n = 0;
      e.until = 0;
    }
    e.n += 1;
    if (e.n >= TFA_MAX_FAILS) {
      e.until = Date.now() + TFA_LOCK_MS;
      e.n = 0;
      AppLogger.audit('TWO_FACTOR_LOCKED', { ...meta, userId });
    }
    this.tfaFails.set(userId, e);
  }

  /** Kiểm tra mã 6 số (TOTP) hoặc mã khôi phục của một tài khoản. Trả true nếu hợp lệ. */
  private async verifySecondFactor(user: any, code: string): Promise<boolean> {
    const raw = String(code || '').trim();
    if (/^\d{6}$/.test(raw)) {
      if (!user.twoFactorSecret) return false;
      const step = checkTotpCode(decryptTotpSecret(user.twoFactorSecret), raw);
      if (step === null) return false;
      return this.userService.markTwoFactorStepUsed(String(user._id), step);
    }
    if (isRecoveryCodeFormat(raw)) {
      return this.userService.consumeTwoFactorRecoveryCode(
        String(user._id),
        hashRecoveryCode(raw),
      );
    }
    return false;
  }

  private async newRecoveryCodes(userId: string) {
    const codes = generateRecoveryCodes(8);
    await this.userService.setTwoFactorRecoveryCodes(
      userId,
      codes.map(hashRecoveryCode),
    );
    return codes;
  }

  async twoFactorStatus(userId: string) {
    const u: any = await this.userService.findUserWithTwoFactorSecrets(userId);
    if (!u) throw new BadRequestException('User not found.');
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        enabled: !!u.twoFactorEnabled,
        recoveryCodesLeft: (u.twoFactorRecoveryCodes || []).length,
      },
    });
  }

  async twoFactorSetup(userId: string, meta: Record<string, any> = {}) {
    const u: any = await this.userService.findUserWithTwoFactorSecrets(userId);
    if (!u) throw new BadRequestException('User not found.');
    if (u.twoFactorEnabled) {
      throw new BadRequestException('2FA đã được bật. Hãy tắt trước khi cài lại.');
    }
    let setup;
    try {
      setup = await createTotpSetup(u.email);
      await this.userService.saveTwoFactorPendingSecret(
        userId,
        encryptTotpSecret(setup.secret),
      );
    } catch (err) {
      if (err instanceof HttpException) throw err;
      AppLogger.audit('TWO_FACTOR_SETUP_ERROR', { ...meta, userId, error: String(err?.message || err) });
      throw new HttpException(
        'Máy chủ chưa cấu hình khóa 2FA (TOTP_ENCRYPTION_KEY).',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { secret: setup.secret, qrCodeDataUrl: setup.qrCodeDataUrl },
    });
  }

  async twoFactorEnable(
    userId: string,
    dto: TwoFactorEnableDto,
    meta: Record<string, any> = {},
  ) {
    this.assertNotLocked(userId);
    const u: any = await this.userService.findUserWithTwoFactorSecrets(userId);
    if (!u) throw new BadRequestException('User not found.');
    if (u.twoFactorEnabled) throw new BadRequestException('2FA đã được bật.');
    if (!u.twoFactorPendingSecret) {
      throw new BadRequestException('Hãy tạo mã QR trước khi xác nhận.');
    }
    const step = checkTotpCode(decryptTotpSecret(u.twoFactorPendingSecret), dto.code);
    if (step === null) {
      this.registerFail(userId, meta);
      AppLogger.audit('TWO_FACTOR_ENABLE_FAILED', { ...meta, userId });
      throw new BadRequestException('Mã xác thực không đúng hoặc đã hết hạn.');
    }
    const codes = generateRecoveryCodes(8);
    await this.userService.activateTwoFactor(
      userId,
      u.twoFactorPendingSecret,
      codes.map(hashRecoveryCode),
      step,
    );
    this.tfaFails.delete(userId);
    AppLogger.audit('TWO_FACTOR_ENABLED', { ...meta, userId, email: u.email });
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { recoveryCodes: codes },
      message: 'Đã bật xác thực 2 lớp.',
    });
  }

  /** Dùng chung cho tắt 2FA / tạo lại mã khôi phục: cần mật khẩu + mã 2FA */
  private async reauthenticate(
    userId: string,
    dto: TwoFactorConfirmDto,
    meta: Record<string, any>,
  ) {
    this.assertNotLocked(userId);
    const u: any = await this.userService.findUserWithTwoFactorSecrets(userId);
    if (!u) throw new BadRequestException('User not found.');
    if (!u.twoFactorEnabled) throw new BadRequestException('2FA chưa được bật.');
    const okPass = bcrypt.compareSync(dto.password, u.password);
    const okCode = okPass && (await this.verifySecondFactor(u, dto.code));
    if (!okPass || !okCode) {
      this.registerFail(userId, meta);
      AppLogger.audit('TWO_FACTOR_REAUTH_FAILED', { ...meta, userId });
      throw new BadRequestException('Mật khẩu hoặc mã xác thực không đúng.');
    }
    this.tfaFails.delete(userId);
    return u;
  }

  async twoFactorDisable(
    userId: string,
    dto: TwoFactorConfirmDto,
    meta: Record<string, any> = {},
  ) {
    const u = await this.reauthenticate(userId, dto, meta);
    await this.userService.disableTwoFactor(userId);
    AppLogger.audit('TWO_FACTOR_DISABLED', { ...meta, userId, email: u.email });
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Đã tắt xác thực 2 lớp.',
    });
  }

  async twoFactorRegenerate(
    userId: string,
    dto: TwoFactorConfirmDto,
    meta: Record<string, any> = {},
  ) {
    const u = await this.reauthenticate(userId, dto, meta);
    const codes = await this.newRecoveryCodes(userId);
    AppLogger.audit('TWO_FACTOR_RECOVERY_REGENERATED', { ...meta, userId, email: u.email });
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { recoveryCodes: codes },
    });
  }

  /** Bước 2 của đăng nhập: nhập mã 6 số (hoặc mã khôi phục) → cấp token */
  async twoFactorLogin(dto: TwoFactorLoginDto, meta: Record<string, any> = {}) {
    let payload: any;
    try {
      payload = this.jwtService.verify(dto.twoFactorToken, {
        secret: this.twoFactorChallengeSecret(),
      });
    } catch {
      throw new UnauthorizedException(
        'Phiên xác thực đã hết hạn, vui lòng đăng nhập lại.',
      );
    }
    if (payload?.purpose !== '2fa-login' || !payload._id) {
      throw new UnauthorizedException('Phiên xác thực không hợp lệ.');
    }
    const userId = String(payload._id);
    this.assertNotLocked(userId);
    const u: any = await this.userService.findUserWithTwoFactorSecrets(userId);
    if (!u || !u.twoFactorEnabled) {
      throw new UnauthorizedException('Phiên xác thực không hợp lệ.');
    }
    if (await this.roleService.isBanned(userId)) {
      throw new HttpException('Tài khoản đã bị khóa.', HttpStatus.FORBIDDEN);
    }
    const ok = await this.verifySecondFactor(u, dto.code);
    if (!ok) {
      this.registerFail(userId, meta);
      AppLogger.audit('LOGIN_2FA_FAILED', { ...meta, userId, email: u.email });
      throw new HttpException('Mã xác thực không đúng.', HttpStatus.BAD_REQUEST);
    }
    this.tfaFails.delete(userId);
    AppLogger.audit('LOGIN_2FA_SUCCESS', { ...meta, userId, email: u.email });
    return this.issueSession(u, meta);
  }
}
