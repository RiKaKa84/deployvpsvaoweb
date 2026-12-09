import { Document } from 'mongoose';
import { type } from 'os';

export interface IPostNormal {
  postId: string;
  content?: string;
  isDeleted?: string;
}

export type PostNormalDocument = IPostNormal & Document