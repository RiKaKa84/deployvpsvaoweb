import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';
import { TOPUP_METHOD, TOPUP_STATUS } from '../wallet.constants';

/** Đơn nạp token (topup_orders) */
const TOPUP_ORDER_MODEL = 'topup-orders';
const TopupOrderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Types.ObjectId, ref: USER_MODEL, required: true, index: true },
    code: { type: String, required: true, unique: true },
    tokens: { type: Number, required: true, min: 1 },
    amountVnd: { type: Number, required: true, min: 0 },
    method: { type: String, enum: Object.values(TOPUP_METHOD), default: TOPUP_METHOD.VIETQR },
    status: { type: String, enum: Object.values(TOPUP_STATUS), default: TOPUP_STATUS.PENDING, index: true },
    expiresAt: { type: Date, required: true },
    paidAt: { type: Date, default: null },
    confirmedBy: { type: String, default: null }, // SANDBOX | ADMIN
    adminId: { type: mongoose.Types.ObjectId, ref: USER_MODEL, default: null },
    note: { type: String, default: null, maxlength: 200 },
  },
  { collection: TOPUP_ORDER_MODEL, timestamps: true },
);
TopupOrderSchema.index({ userId: 1, status: 1, createdAt: -1 });

export { TOPUP_ORDER_MODEL, TopupOrderSchema };
