import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';
import { PAY_TYPE } from '../pay.constant';
const PAY_MODEL = 'pays';
const PaySchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Types.ObjectId,
      ref: USER_MODEL,
      required: true,
    },
    type: {
      type: String,
      enum: Object.values(PAY_TYPE),
      required: true,
    },
    emailPayee: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    emailPayer: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      required: false,
      default: 'USD',
    },
    transactionId: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: false,
      default: null,
    },
    transaction_fee: {
      type: Number,
      required: false,
    },
    state: {
      type: String,
      required: false,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  { timestamps: true, collection: PAY_MODEL },
);

export { PaySchema, PAY_MODEL };
