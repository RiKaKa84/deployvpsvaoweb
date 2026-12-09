import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';

const CONVERSATION_MODEL = 'conversations';

const ConversationSchema = new mongoose.Schema(
  {
    userIds: {
      type: [mongoose.Types.ObjectId],
      ref: USER_MODEL,
      required: true,
      maxLength: 2,
      minLength: 2,
    },
    creatorId: {
      type: mongoose.Types.ObjectId,
      ref: USER_MODEL,
      required: true,
    },
    isMute: {
      type: Boolean,
      required: false,
      default: false,
    },
    isBlocked: {
      type: Boolean,
      required: false,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: CONVERSATION_MODEL,
  },
);

export { CONVERSATION_MODEL, ConversationSchema };
