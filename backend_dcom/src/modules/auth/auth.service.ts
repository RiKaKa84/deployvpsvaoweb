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
import { CreateOtpDto } from '../otp/dtos/create-otp.dto';
import { OTP } from '../otp/enums/otp.enum';
import { ChangePasswordDto } from './dtos/change-password.dto';
import { RefreshTokenDocument } from './interfaces/refresh-token.interface';
import { VerifyOtpDto } from '../otp/dtos/verify-otp.dto';
import { RoleService } from '../role/role.service';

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

  async signup(createUserInPut: CreateUserDto) {
    const newUser = await this.userService.create(createUserInPut);
    if (!newUser || !newUser._id) {
      throw new HttpException('cannot create user !', HttpStatus.BAD_REQUEST);
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { newUser },
    });
  }

  async signin(userSigninInput: UserSigninDto) {
    const userFound = await this.userService.findUserByEmail(
      userSigninInput.email.trim().toLocaleLowerCase(),
    );
    if (!userFound || !userFound._id) {
      throw new HttpException(
        'Email not found .',
        HttpStatus.PRECONDITION_FAILED,
      );
    }

    const isPassword = await bcrypt.compareSync(
      userSigninInput.password,
      userFound.password,
    );
    if (!isPassword) {
      throw new HttpException('Password incorrect.', HttpStatus.BAD_REQUEST);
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

  async forgotPassword(forgotPasswordInput: ForgotPasswordDto) {
    const { email, otp, newPassword } = forgotPasswordInput;
    const userFound = await this.userService.findUserByEmail(email);
    if (!userFound || !userFound._id) {
      throw new BadRequestException('Email not exist.');
    }
    const otpFound = await this.otpService.findOtpByUserId(
      userFound._id,
      OTP.FORGOT,
    );
    if (!otpFound) {
      throw new BadRequestException('Cannot found otp.');
    }
    if (otp !== otpFound.otp) {
      throw new BadRequestException('Otp incorrect.');
    }
    const otpDate = new Date(otpFound['createdAt']).getTime();
    const currentDate = new Date().getTime();
    if (currentDate - otpDate > 5 * 1000 * 60) {
      throw new BadRequestException('Otp has expired');
    }
    const changePassword = await this.userService.updatePasswordByUserId(
      userFound._id,
      newPassword,
    );
    if (!changePassword) {
      throw new BadRequestException('Cannot forgot password.');
    }
    await this.otpService.deleteOtpByUserId(userFound._id, OTP.FORGOT, otp);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Forgot password successfully.',
    });
  }

  async sendMailOtp(sendMailOtpInput: SendMailOtpDto) {
    const { email, type } = sendMailOtpInput;
    if (type === OTP.SIGNUP) {
      const userFound = await this.userService.findUserByEmail(email);
      if (userFound) {
        throw new BadRequestException('Email existed.');
      }
      const otp = this.otpService.randomOtp();
      const newOtpDoc: CreateOtpDto = {
        email,
        otp,
        type,
      };
      const createOtpDoc = await this.otpService.create(newOtpDoc);
      if (!createOtpDoc) {
        throw new BadRequestException('Cannot create otp.');
      }
      const isSendmail = await this.mailService.sendMailForgotPass(
        { email },
        otp,
      );
      if (isSendmail && isSendmail.accepted && !isSendmail.accepted.length) {
        throw new BadRequestException('cannot send otp.');
      }
      return createOtpDoc;
    }
    const userFound = await this.userService.findUserByEmail(email);
    if (!userFound) {
      throw new BadRequestException('Email not existed.');
    }
    const otp = this.otpService.randomOtp();
    const newOtpDoc: CreateOtpDto = {
      userId: userFound._id,
      email: userFound.email,
      otp,
      type,
    };
    const createOtpDoc = await this.otpService.create(newOtpDoc);
    if (!createOtpDoc) {
      throw new BadRequestException('Cannot create otp.');
    }
    const isSendmail = await this.mailService.sendMailForgotPass(
      { email },
      otp,
    );
    if (isSendmail && isSendmail.accepted && !isSendmail.accepted.length) {
      throw new BadRequestException('cannot send otp.');
    }
    return createOtpDoc;
  }

  async changePassword(userId: string, changePasswordInput: ChangePasswordDto) {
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
      throw new BadRequestException('current password incorrect.');
    }
    const changePass = await this.userService.updatePasswordByUserId(
      userId,
      newPassword,
    );
    if (!changePass) {
      throw new BadRequestException('Changs password failed.');
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { user: changePass },
      message: 'Change password successully.',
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
