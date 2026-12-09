import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';
import { CONVERSATION_USER_TYPE } from '../conversation.constant';
import { CONVERSATION_MODEL } from './conversation.schema';

const CONVERSATION_USER_MODEL = 'conversation-users';

const ConversationUserSchema = new mongoose.Schema(
  {
    userSenderId: {
      type: mongoose.Types.ObjectId,
      ref: USER_MODEL,
      required: true,
    },
    conversationId: {
      type: mongoose.Types.ObjectId,
      required: true,
      ref: CONVERSATION_MODEL,
    },
    message: {
      type: String,
      required: false,
      default: null,
    },
    stickerUrl: {
      type: String,
      required: false,
      default: null,
    },
    type: {
      type: String,
      enum: Object.values(CONVERSATION_USER_TYPE),
      required: false,
      default: CONVERSATION_USER_TYPE.TEXT,
    },
    isSeen: {
      type: Boolean,
      required: false,
      default: false,
    },
    isSeenOutSide: {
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
  { timestamps: true, collection: CONVERSATION_USER_MODEL },
);

export { CONVERSATION_USER_MODEL, ConversationUserSchema };
