import { Document } from 'mongoose';

export interface IConversationUser {
  userSenderId: string;
  conversationId: string;
  message?: string;
  type: string;
  stickerUrl?: string;
  isSeen: boolean;
  isSeenOutSide?: boolean;
  isDeleted?: boolean;
}
export type ConversationUserDocument = IConversationUser & Document;
