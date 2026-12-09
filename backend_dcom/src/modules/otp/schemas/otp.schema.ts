import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';
import { OTP } from '../enums/otp.enum';

const OTP_MODEL = 'otps';

const OtpSchema = new mongoose.Schema(
  {
    otp: { type: String, required: true },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: USER_MODEL,
      required: false,
      default: null,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      required: false,
      default: null,
    },
    type: {
      type: String,
      enum: OTP,
      required: true,
    },
    // Số lần nhập sai — vượt OTP_MAX_ATTEMPTS thì mã bị huỷ (chống dò mã)
    attempts: { type: Number, required: false, default: 0 },
    // Thời điểm hết hạn — MongoDB tự xoá document sau mốc này (TTL index)
    expiresAt: { type: Date, required: false },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: OTP_MODEL,
  },
);

OtpSchema.index({ email: 1, type: 1, isDeleted: 1 });
OtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export { OTP_MODEL, OtpSchema };
