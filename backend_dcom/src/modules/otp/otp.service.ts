import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateOtpDto, CreateOtpForgotDto } from './dtos/create-otp.dto';
import { OtpDocument } from './interfaces/otp.interface';
import { OTP_MODEL } from './schemas/otp.schema';
import { OTP } from './enums/otp.enum';
import { CommonReturn } from 'src/common/helpers';
import { EReturnStatus } from 'src/common/common.constant';
import { VerifyOtpDto } from './dtos/verify-otp.dto';

@Injectable()
export class OtpService {
  constructor(
    @InjectModel(OTP_MODEL) private readonly OtpModel: Model<OtpDocument>,
  ) {}

  randomOtp() {
    const digits = '0123qwertyui678913opas32dfg112hjklzx45313cvbnm';
    let OTP = '';
    for (let i = 0; i < 6; i++) {
      OTP += digits[Math.floor(Math.random() * digits.length)];
    }
    return OTP;
  }

  async create(createOtpInput: CreateOtpDto) {
    const { type, userId, email } = createOtpInput;
    if (type === OTP.SIGNUP) {
      const otpFound = await this.OtpModel.findOne({
        email,
        type,
        isDeleted: false,
      }).lean();
      if (otpFound) {
        const currentDate = new Date().getTime();
        const otpCreatedAt = new Date(otpFound['createdAt']).getTime();
        if (currentDate - otpCreatedAt < 2 * 60 * 1000) {
          throw new BadRequestException(
            'Please wait 2 minutes to request the next code',
          );
        }
        await this.OtpModel.findOneAndUpdate(
          { email, type, isDeleted: false },
          { isDeleted: true },
          { new: true },
        );
        return await this.OtpModel.create({ ...createOtpInput });
      }
    }
    const otpFound = await this.OtpModel.findOne({
      userId,
      type,
      isDeleted: false,
    }).lean();
    if (otpFound) {
      const currentDate = new Date().getTime();
      const otpCreatedAt = new Date(otpFound['createdAt']).getTime();
      if (currentDate - otpCreatedAt < 2 * 60 * 1000) {
        throw new BadRequestException(
          'Please wait 2 minutes to request the next code',
        );
      }
      await this.OtpModel.findOneAndUpdate(
        { userId, type, isDeleted: false },
        { isDeleted: true },
        { new: true },
      );
    }
    return await this.OtpModel.create({ ...createOtpInput });
  }
  async findOtpByUserId(userId: string, type: string) {
    return await this.OtpModel.findOne({
      isDeleted: false,
      userId,
      type,
    });
  }
  createOtpForgotPassword(createOtpForgotInput: CreateOtpForgotDto) {
    return createOtpForgotInput.email;
  }

  async deleteOtpByUserId(userId: string, type: string, otp: string) {
    return await this.OtpModel.findOneAndUpdate(
      {
        isDeleted: false,
        userId,
        otp,
        type,
      },
      {
        isDeleted: true,
      },
      { new: true },
    );
  }
  async verifyOtp(verifyOtpInput: VerifyOtpDto) {
    const { email, otp, type } = verifyOtpInput;
    const otpFound = await this.OtpModel.findOne({
      email,
      otp,
      type,
      isDeleted: false,
    });
    if (!otpFound) {
      throw new BadRequestException('Otp incorrect.');
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Verify Otp successfully',
    });
  }
}
