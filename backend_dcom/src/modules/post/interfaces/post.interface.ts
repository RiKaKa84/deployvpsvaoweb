import { Document } from 'mongoose';

export interface IPost {
  on: string;
  ownerId: string;
  type: string;
  privacy?: string;
  communityId?: string;
  tags?: string[];
  isPinned?: boolean;
  isDefault?: boolean;
  isReport?: boolean;
  isDeleted?: boolean;
}

export type PostDocument = Document & IPost;
