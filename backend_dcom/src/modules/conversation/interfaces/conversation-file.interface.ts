import { Document } from 'mongoose';

export interface IConversationFile {
  conversationUserId: string;
  url: string;
  name?: string;
  type?: string;
  size?: string;
  isDeleted?: boolean;
}

export type ConversationFileDocument = IConversationFile & Document;
