import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';

/** Lịch sử trò chuyện với trợ lý AI (chatbot_messages) */
const CHATBOT_MESSAGE_MODEL = 'chatbot-messages';
const ChatbotMessageSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Types.ObjectId, ref: USER_MODEL, required: true },
    conversationId: { type: String, required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 20000 },
  },
  { collection: CHATBOT_MESSAGE_MODEL, timestamps: true },
);
ChatbotMessageSchema.index({ userId: 1, createdAt: -1 });
ChatbotMessageSchema.index({ userId: 1, conversationId: 1, createdAt: -1 });

export { CHATBOT_MESSAGE_MODEL, ChatbotMessageSchema };
