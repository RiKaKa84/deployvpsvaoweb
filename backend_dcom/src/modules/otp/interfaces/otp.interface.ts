import { Document } from 'mongoose';

export interface IOtp {
  otp: string;
  userId?: string | null;
  email?: string | null;
  type: string;
  isDeleted?: boolean;
  attempts?: number;
  expiresAt?: Date;
  createdAt?: Date;
}

export type OtpDocument = IOtp & Document;
