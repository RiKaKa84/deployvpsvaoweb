import { Document } from 'mongoose';
export interface ISticker {
  url: string;
  name?: string;
  isDeleted?: boolean;
}

export type IStickerDocument = ISticker & Document;
