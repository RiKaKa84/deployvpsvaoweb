import * as mongoose from 'mongoose';
import { USER_MODEL } from './user.schema';

/**
 * Bí mật 2FA để ở bảng RIÊNG (không nằm trong document người dùng):
 * các truy vấn aggregate/$lookup tới "users" ở khắp hệ thống không tôn trọng
 * select:false, nên nếu để chung sẽ có nguy cơ gửi kèm ra trình duyệt.
 */
const USER_TWO_FACTOR_MODEL = 'user-two-factors';
const UserTwoFactorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Types.ObjectId, ref: USER_MODEL, required: true, unique: true },
    secret: { type: String, default: null }, // AES-256-GCM (two-factor.util.ts)
    pendingSecret: { type: String, default: null },
    recoveryCodes: { type: [String], default: [] }, // SHA-256
    lastStep: { type: Number, default: 0 }, // bước TOTP đã dùng gần nhất (chống dùng lại mã)
  },
  { collection: USER_TWO_FACTOR_MODEL, timestamps: true },
);

export { USER_TWO_FACTOR_MODEL, UserTwoFactorSchema };
