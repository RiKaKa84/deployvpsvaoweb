import { Document } from 'mongoose';

export interface IFiles {
  _id?: string;
  url:string;
  name?: string;
  size?: string;
  type: string;
  privacy: string;
  //groupId: string;
  isDeleted?: string;
}

export type FilesDocument = Document & IFiles;
