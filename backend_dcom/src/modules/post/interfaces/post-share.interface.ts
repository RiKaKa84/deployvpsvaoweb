import { Document } from 'mongoose';
export interface IPostShare {
  postId: string;
  refPostId: string;
  content?: string;
  isDeleted?: boolean;
}

export type PostShareDocument = IPostShare & Document;
