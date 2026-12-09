import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';

const REFRESH_TOKEN_MODEL = 'refresh-tokens';

const RefreshTokenSchema = new mongoose.Schema(
  {
    hashToken: {
      type: String,
      required: true,
    },
    expiresTime: {
      type: Date,
      required: true,
    },
    email: {
      type: String,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: USER_MODEL,
      required: true,
    },
    iv: {
      type: String,
      required: true,
    },
    salt: {
      type: String,
      required: true,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  { timestamps: true, collection: REFRESH_TOKEN_MODEL },
);

export { RefreshTokenSchema, REFRESH_TOKEN_MODEL };
