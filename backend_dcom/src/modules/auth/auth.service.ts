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
      throw new HttpException(LOGIN_FAILED, HttpStatus.BAD_REQUEST);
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
      throw new HttpException(LOGIN_FAILED, HttpStatus.BAD_REQUEST);
    }
    if (await this.roleService.isBanned(String(userFound._id))) {
      AppLogger.audit('LOGIN_BLOCKED_BANNED', {
        ...meta,
        userId: userFound._id,
        email: userFound.email,
      });
      throw new HttpException('Tài khoản đã bị khóa.', HttpStatus.FORBIDDEN);
    }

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
}
