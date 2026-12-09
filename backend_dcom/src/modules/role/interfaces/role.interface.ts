import { Document } from 'mongoose';

export interface IRole {
  name: string;
  userId: string;
  isDeleted?: boolean;
}

export type RoleDocument = IRole & Document;
