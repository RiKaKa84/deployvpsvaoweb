import * as mongoose from 'mongoose';
import { CONVERSATION_USER_MODEL } from './conversation-user.schema';

const CONVERSATION_FILE_MODEL = 'conversation-files';

const ConversationFileSchema = new mongoose.Schema(
  {
    conversationUserId: {
      type: mongoose.Types.ObjectId,
      ref: CONVERSATION_USER_MODEL,
      required: true,
    },
    type: {
      type: String,
      required: false,
      default: null,
    },
    url: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      default: null,
      required: false,
    },
    size: {
      type: String,
      required: false,
      default: null,
    },
    isDeleted: { type: Boolean, required: false, default: false },
  },
  { timestamps: true, collection: CONVERSATION_FILE_MODEL },
);
export { CONVERSATION_FILE_MODEL, ConversationFileSchema };
