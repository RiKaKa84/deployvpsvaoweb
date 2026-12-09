import { Document } from 'mongoose';

export interface IOtp {
  otp: string;
  userId: string;
  type: string;
  isDeleted?: boolean;
}

export type OtpDocument = IOtp & Document;
