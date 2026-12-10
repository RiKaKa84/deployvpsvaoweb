import { Document } from 'mongoose';
export interface IUser {
  readonly _id: string;
  readonly email: string;
  readonly username: string;
  readonly firstName?: string;
  readonly lastName?: string;
  readonly fullname?: string;
  readonly avatar?: string;
  readonly coverImage: string;
  readonly password?: string;
  readonly gender?: string;
  readonly isDeleted?: boolean;
  readonly sessionsRevokedAt?: Date | null;
  readonly twoFactorEnabled?: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type UserDocument = IUser & Document;
