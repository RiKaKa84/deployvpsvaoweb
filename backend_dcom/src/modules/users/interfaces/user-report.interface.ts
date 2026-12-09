import { Document } from 'mongoose';

export interface IUserReport {
  senderId: string;
  postId: string;
  description?: string;
  isDeleted?: boolean;
}

export type UserReportDocument = IUserReport & Document;
