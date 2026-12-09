import { Document } from 'mongoose';

export interface IComment {
  on: string;
  content: string;
  stickerUrl?: string;
  parentId?: string;
  ownerId: string;
  postId?: string;
  fileId?: string;
  fileUrl?: string;
  isDeleted?: boolean;
  isUpdated?: boolean;
}

export type CommentDocument = Document & IComment;
