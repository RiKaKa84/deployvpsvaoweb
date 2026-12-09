import { Document } from 'mongoose';

export interface IReaction {
  on: string;
  type: string;
  ownerId: string;
  postId?: string;
  commentId?: string;
  fileId?: string;
  isDeleted?: string;
}

export type ReactionDocument = IReaction & Document;
