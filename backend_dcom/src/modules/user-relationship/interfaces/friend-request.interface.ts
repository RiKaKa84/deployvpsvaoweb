import { Document } from 'mongoose';

export interface IFriendRequest {
  senderId: string;
  receiverId: string;
  isDeleted?: boolean;
}

export type FriendRequestDocument = IFriendRequest & Document;
