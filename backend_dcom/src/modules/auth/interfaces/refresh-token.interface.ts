import { Document } from 'mongoose';

export interface IRefreshToken {
  hashToken: string;
  expiresTime: Date;
  email: string;
  userId: string;
  iv: string;
  salt: string;
  isDeleted?: boolean;
}

export type RefreshTokenDocument = IRefreshToken & Document;
