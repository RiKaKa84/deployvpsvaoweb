import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';

export const SECURITY_EVENT_MODEL = 'security_events';

/**
 * Nhật ký bảo mật lưu trong MongoDB (song song với file audit.log)
 * để hiển thị lịch sử đăng nhập cho người dùng và trang Nhật ký bảo mật cho Admin.
 * Tự xóa sau 180 ngày (TTL index).
 */
export const SecurityEventSchema = new mongoose.Schema(
  {
    event: { type: String, required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: USER_MODEL, index: true },
    email: { type: String, index: true },
    ip: { type: String, index: true },
    userAgent: { type: String },
    country: { type: String },
    method: { type: String },
    url: { type: String },
    meta: { type: mongoose.Schema.Types.Mixed },
    createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 180 },
  },
  { collection: SECURITY_EVENT_MODEL, versionKey: false },
);
SecurityEventSchema.index({ event: 1, createdAt: -1 });
SecurityEventSchema.index({ userId: 1, createdAt: -1 });

export interface SecurityEvent {
  _id?: any;
  event: string;
  userId?: any;
  email?: string;
  ip?: string;
  userAgent?: string;
  country?: string;
  method?: string;
  url?: string;
  meta?: Record<string, any>;
  createdAt?: Date;
}
export type SecurityEventDocument = SecurityEvent & mongoose.Document;
