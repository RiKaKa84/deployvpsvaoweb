import * as mongoose from 'mongoose';
import { POST_MODEL } from 'src/modules/post/schemas/post.schema';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';
import { TOKEN_TRANSACTION_TYPE } from '../token.constant';
import { USER_TASK_MODEL } from 'src/modules/users/schemas/user-task.schema';
import { PAY_MODEL } from 'src/modules/paypal/schemas/pay.schema';

const TOKEN_TRANSACTION_MODEL = 'token-transactions';
const TokenTransactionSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Types.ObjectId,
      ref: POST_MODEL,
      required: false,
      default: null,
    },
    type: {
      type: String,
      enum: Object.values(TOKEN_TRANSACTION_TYPE),
      required: false,
      default: TOKEN_TRANSACTION_TYPE.DONATE,
    },
    payId: {
      type: mongoose.Types.ObjectId,
      ref: PAY_MODEL,
      required: false,
      default: null,
    },
    senderId: {
      type: mongoose.Types.ObjectId,
      ref: USER_MODEL,
      required: false,
      default: null,
    },
    receiverId: {
      type: mongoose.Types.ObjectId,
      ref: USER_MODEL,
      required: false,
      default: null,
    },
    userTaskId: {
      type: mongoose.Types.ObjectId,
      ref: USER_TASK_MODEL,
      required: false,
      default: null,
    },
    quantityToken: {
      type: Number,
      required: false,
      default: 0,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
    // ---- Ví token (nạp VietQR / tặng token) ----
    message: { type: String, required: false, default: null, maxlength: 100 },
    orderCode: { type: String, required: false, default: null },
    // Chống gửi trùng: mỗi lần bấm "Tặng" có một khóa riêng
    idempotencyKey: { type: String, required: false },
    // pending (đang xử lý) | success; bản ghi cũ không có trường này = thành công
    status: { type: String, required: false, default: 'success' },
  },
  { collection: TOKEN_TRANSACTION_MODEL, timestamps: true },
);
TokenTransactionSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
TokenTransactionSchema.index({ type: 1, receiverId: 1, createdAt: -1 });
TokenTransactionSchema.index({ type: 1, senderId: 1, createdAt: -1 });
export { TOKEN_TRANSACTION_MODEL, TokenTransactionSchema };
