import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';

const TOKEN_MODEL = 'tokens';
const TokenSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Types.ObjectId,
      ref: USER_MODEL,
      required: true,
    },
    currentTotal: {
      type: Number,
      required: false,
      default: 0,
      min: 0,
    },
    total: {
      type: Number,
      required: false,
      default: 0,
      min: 0,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  { collection: TOKEN_MODEL, timestamps: true },
);
export { TokenSchema, TOKEN_MODEL };
