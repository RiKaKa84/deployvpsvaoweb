import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomInt, timingSafeEqual } from 'crypto';
import { Model } from 'mongoose';
import { OtpDocument } from './interfaces/otp.interface';
import { OTP_MODEL } from './schemas/otp.schema';
import { CommonReturn } from 'src/common/helpers';
import { EReturnStatus } from 'src/common/common.constant';
import { VerifyOtpDto } from './dtos/verify-otp.dto';

const normalizeEmail = (email: string) => String(email || '').trim().toLowerCase();

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export interface IssueOtpInput {
  email: string;
  type: string;
  userId?: string | null;
}

/**
 * Quản lý mã OTP (đăng ký / quên mật khẩu / rút tiền).
 *  - Mã 6 chữ số sinh bằng crypto.randomInt (không dùng Math.random).
 *  - Mỗi (email, loại) chỉ có 1 mã còn hiệu lực; xin mã mới phải chờ OTP_RESEND_SECONDS.
 *  - Mã hết hạn sau OTP_TTL_SECONDS; nhập sai quá OTP_MAX_ATTEMPTS lần thì mã bị huỷ.
 */
@Injectable()
export class OtpService {
  constructor(
    @InjectModel(OTP_MODEL) private readonly OtpModel: Model<OtpDocument>,
  ) {}

  get ttlSeconds() {
    return Number(process.env.OTP_TTL_SECONDS || 300);
  }
  get resendSeconds() {
    return Number(process.env.OTP_RESEND_SECONDS || 60);
  }
  get maxAttempts() {
    return Number(process.env.OTP_MAX_ATTEMPTS || 5);
  }

  randomOtp(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  /** Tạo mã OTP mới (huỷ mã cũ). Ném 429 nếu xin mã quá nhanh. */
  async issue(input: IssueOtpInput): Promise<OtpDocument> {
    const email = normalizeEmail(input.email);
    const { type } = input;
    const now = Date.now();

    const active: any = await this.OtpModel.findOne({
      email,
      type,
      isDeleted: false,
    })
      .sort({ createdAt: -1 })
      .lean();
    if (active) {
      const age = now - new Date(active.createdAt).getTime();
      const resendMs = this.resendSeconds * 1000;
      if (age < resendMs) {
        const wait = Math.ceil((resendMs - age) / 1000);
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            message: `Vui lòng đợi ${wait} giây trước khi yêu cầu mã mới.`,
            retryAfter: wait,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      await this.OtpModel.updateMany(
        { email, type, isDeleted: false },
        { isDeleted: true },
      );
    }

    return await this.OtpModel.create({
      email,
      type,
      userId: input.userId ?? null,
      otp: this.randomOtp(),
      attempts: 0,
      expiresAt: new Date(now + this.ttlSeconds * 1000),
    });
  }

  /** Huỷ một mã (dùng khi gửi email thất bại để người dùng xin lại ngay) */
  async invalidate(id: any) {
    await this.OtpModel.updateOne({ _id: id }, { isDeleted: true });
  }

  /**
   * Kiểm tra mã. consume=true → mã chỉ dùng được 1 lần (đánh dấu đã dùng).
   * Ném BadRequestException (message tiếng Việt) nếu sai / hết hạn / bị khoá.
   */
  async verify(
    input: { email: string; type: string; otp: string },
    consume = false,
  ): Promise<OtpDocument> {
    const email = normalizeEmail(input.email);
    const { type } = input;
    const otp = String(input.otp || '').trim();

    const doc = await this.OtpModel.findOne({ email, type, isDeleted: false }).sort({
      createdAt: -1,
    });
    if (!doc) {
      throw new BadRequestException('Mã OTP không đúng hoặc đã hết hạn.');
    }

    const created = new Date(doc.createdAt as Date).getTime();
    const expires = doc.expiresAt
      ? new Date(doc.expiresAt).getTime()
      : created + this.ttlSeconds * 1000;
    if (Date.now() > expires) {
      await this.invalidate(doc._id);
      throw new BadRequestException(
        'Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.',
      );
    }

    if ((doc.attempts || 0) >= this.maxAttempts) {
      await this.invalidate(doc._id);
      throw new BadRequestException(
        'Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã mới.',
      );
    }

    if (!safeEqual(otp, doc.otp)) {
      const updated = await this.OtpModel.findOneAndUpdate(
        { _id: doc._id, isDeleted: false },
        { $inc: { attempts: 1 } },
        { new: true },
      );
      const used = updated?.attempts ?? this.maxAttempts;
      if (used >= this.maxAttempts) {
        await this.invalidate(doc._id);
        throw new BadRequestException(
          'Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã mới.',
        );
      }
      throw new BadRequestException(
        `Mã OTP không đúng. Bạn còn ${this.maxAttempts - used} lần thử.`,
      );
    }

    if (consume) {
      // Đánh dấu đã dùng bằng thao tác nguyên tử: 2 request song song chỉ 1 request thắng
      const used = await this.OtpModel.findOneAndUpdate(
        { _id: doc._id, isDeleted: false },
        { isDeleted: true },
        { new: true },
      );
      if (!used) {
        throw new BadRequestException('Mã OTP không đúng hoặc đã hết hạn.');
      }
    }
    return doc;
  }

  /** Endpoint POST /auth/verify-otp — chỉ kiểm tra, KHÔNG huỷ mã */
  async verifyOtp(verifyOtpInput: VerifyOtpDto) {
    await this.verify(verifyOtpInput, false);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Verify Otp successfully',
    });
  }
}
