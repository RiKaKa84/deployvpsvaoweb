import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';

const TOKEN_POST_MODEL = 'token-posts';
const TokenPostSchema = new mongoose.Schema(
  {},
  { collection: TOKEN_POST_MODEL, timestamps: true },
);
