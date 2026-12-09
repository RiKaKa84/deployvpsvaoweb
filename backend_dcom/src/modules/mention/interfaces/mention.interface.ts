import { Document } from 'mongoose';
export interface IMention {
  userId: string;
  postId?: string;
  commentId?: string;
  isDeleted?: boolean;
}

export type MentionDocument = IMention & Document;
