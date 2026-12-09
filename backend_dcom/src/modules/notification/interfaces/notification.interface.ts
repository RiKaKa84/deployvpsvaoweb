import { Document } from 'mongoose';
export interface INotification {
  receiverId: string;
  senderId: string;
  type: string;
  postId?: string;
  isSeen?: boolean;
  isClicked?: boolean;
  isDeleted?: boolean;
}

export type NotificationDocument = INotification & Document;
