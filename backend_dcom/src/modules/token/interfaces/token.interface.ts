import { Document } from 'mongoose';

export interface IToken {
  ownerId: string;
  currentTotal: number;
  total: number;
  isDeleted?: boolean;
}

export type TokenDocument = IToken & Document;
