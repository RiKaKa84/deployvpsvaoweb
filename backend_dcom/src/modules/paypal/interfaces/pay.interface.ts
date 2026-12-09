import { Document } from 'mongoose';

export interface IPay {
  ownerId: string;
  emailPayer: string;
  emailPayee: string;
  description?: string;
  amount: number;
  transaction_fee?: number;
  currency: string;
  transactionId: string;
  state: string;
  isDeleted?: boolean;
}

export type PayDocument = IPay & Document;
