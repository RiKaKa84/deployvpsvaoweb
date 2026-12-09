import { Document } from 'mongoose';

export interface IAlbumFileDetail {
  fileId: string;
  albumId: string;
  isDeleted?: boolean;
}

export type AlbumFileDetailDocument = Document & IAlbumFileDetail;
