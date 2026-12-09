import { Document } from 'mongoose';

export interface ITokenTransaction {
  postId: string;
  quantityToken: number;
  senderId: string;
  receiverId: string;
  isDeleted?: false;
}

export type TokenTransactionDocument = ITokenTransaction & Document;
