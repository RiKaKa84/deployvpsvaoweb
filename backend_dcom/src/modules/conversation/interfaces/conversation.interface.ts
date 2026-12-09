import { Document } from 'mongoose';
export interface IConversation {
  userIds: string[];
  creatorId: string;
  isMute?: boolean;
  isDeleted?: boolean;
}

export type ConversationDocument = IConversation & Document;
