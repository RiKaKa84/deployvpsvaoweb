import { Document } from 'mongoose';

export interface IAlbum {
  name: string;
  type: string;
  ownerId: string;
  isDeleted?: boolean;
  isDefault?: boolean;
  cover?: string;
  privacy: string;
}

export type AlbumDocument = Document & IAlbum;
