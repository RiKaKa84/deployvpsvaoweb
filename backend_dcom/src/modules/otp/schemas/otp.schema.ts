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
export { OTP_MODEL, OtpSchema };
