import {
  Injectable,
  HttpStatus,
  HttpException,
  forwardRef,
  Inject,
} from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EmitCommand } from 'src/common/common.emit.command';
import { UsersService } from '../users/users.service';
import { IUserJWT } from './interfaces/user-jwt.interface';
import { REFRESH_TOKEN_MODEL } from './schemas/refresh-token.schema';
import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';
import { RefreshTokenDto } from './dtos/refresh-token.dto';
import {
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common/exceptions';
import { AUTH_MESSAGES } from './auth.constant';
import { CommonReturn } from 'src/common/helpers';
import { EReturnStatus } from 'src/common/common.constant';
import { ForgotPasswordDto } from './dtos/forgot-password.dto';
import { RefreshTokenDocument } from './interfaces/refresh-token.interface';
@Injectable()
export class TokenService {
  constructor(
    @InjectModel(REFRESH_TOKEN_MODEL)
    private readonly RefreshTokenModel: Model<RefreshTokenDocument>,
    @Inject(forwardRef(() => UsersService))
    private readonly userService: UsersService,
    private jwtService: JwtService,
  ) {}
  async generateToken(payload: IUserJWT, options: JwtSignOptions) {
    return await this.jwtService.sign(payload, options);
  }

  async decode(token: string) {
    const decode = await this.jwtService.decode(token);
    if (!decode) {
      throw new UnauthorizedException(AUTH_MESSAGES.UNAUTHORIZED);
    }
    return decode;
  }

  decodeToken(token: string) {
    try {
      return this.jwtService.decode(token);
    } catch (err) {
      throw new BadRequestException('token invalid');
    }
  }

  async encryptedText(text: string) {
    const iv = randomBytes(16);
    const salt = randomBytes(16).toString('hex');
    const crypto_key = process.env.salt_crypto;
    const key = (await promisify(scrypt)(crypto_key, salt, 32)) as Buffer;
    const cipher = createCipheriv('aes-256-ctr', key, iv);
    const encryptedText = Buffer.concat([cipher.update(text), cipher.final()]);
    return {
      iv: iv.toString('hex'),
      salt,
      hashToken: encryptedText.toString('hex'),
    };
  }

  async decryptedText(hashToken: string, iv: string, salt: string) {
    const crypto_key = process.env.salt_crypto;
    const key = (await promisify(scrypt)(crypto_key, salt, 32)) as Buffer;
    const decipher = createDecipheriv(
      'aes-256-ctr',
      key,
      Buffer.from(iv, 'hex'),
    );
    const decryptedText = Buffer.concat([
      decipher.update(Buffer.from(hashToken, 'hex')),
      decipher.final(),
    ]);

    return decryptedText.toString();
  }

  @OnEvent(EmitCommand.USER_SIGN_IN_REFRESH_TOKEN, { async: true })
  async handleUpdateRefreshTokenWhenUserSignIn(refreshToken: string) {
    const decode = await this.decode(refreshToken);

    const { salt, iv, hashToken } = await this.encryptedText(refreshToken);
    const email = decode['email'];
    const userId = decode['_id'];

    const requirement = {
      email,
      userId,
      expiresTime: new Date(decode['exp'] * 1000),
      salt,
      iv,
      hashToken,
    };

    const checkRefreshTokenExisted = await this.RefreshTokenModel.findOne({
      isDeleted: { $ne: true },
      userId,
    });
    if (!checkRefreshTokenExisted) {
      return await this.RefreshTokenModel.create(requirement);
    }
    return await this.RefreshTokenModel.findOneAndUpdate(
      {
        isDeleted: { $ne: true },
        userId,
      },
      {
        expiresTime: new Date(decode['exp'] * 1000),
        hashToken,
        email,
        salt,
        iv,
      },
    );
  }

  /** Vô hiệu mọi refresh token của user */
  async revokeAll(userId: string) {
    return await this.RefreshTokenModel.updateMany(
      { userId, isDeleted: { $ne: true } },
      { $set: { isDeleted: true } },
    );
  }

  async refreshToken(refreshTokenInput: RefreshTokenDto) {
    const decode = await this.decode(refreshTokenInput.refreshToken);
    const userId = decode['_id'];
    const email = decode['email'];
    const exp = decode['exp'] * 1000;
    const userFound = await this.userService.findUserById(userId);
    if (!userFound) {
      throw new UnauthorizedException(AUTH_MESSAGES.UNAUTHORIZED);
    }
    const tokenFound = await this.RefreshTokenModel.findOne({
      isDeleted: { $ne: true },
      userId,
    });
    if (!tokenFound) {
      throw new UnauthorizedException(AUTH_MESSAGES.UNAUTHORIZED);
    }
    if (exp < new Date().getTime()) {
      throw new UnauthorizedException(AUTH_MESSAGES.UNAUTHORIZED);
    }
    const deRefreshTokenDb = await this.decryptedText(
      tokenFound.hashToken,
      tokenFound.iv,
      tokenFound.salt,
    );
    if (refreshTokenInput.refreshToken !== deRefreshTokenDb) {
      throw new UnauthorizedException(AUTH_MESSAGES.UNAUTHORIZED);
    }
    const jwtPayload: IUserJWT = {
      _id: userFound._id,
      username: userFound.username,
      email: userFound.email,
    };
    const refreshPayload = {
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

    const access_token = await this.generateToken(jwtPayload, jwtOptions);
    const refresh_token = await this.generateToken(
      refreshPayload,
      refreshOptions,
    );

    const { iv, salt, hashToken } = await this.encryptedText(refresh_token);
    await this.RefreshTokenModel.findOneAndUpdate(
      {
        userId,
        isDeleted: false,
      },
      {
        iv,
        salt,
        hashToken,
      },
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        access_token,
        refresh_token,
      },
    });
  }
}
