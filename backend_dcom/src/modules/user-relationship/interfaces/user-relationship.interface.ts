import { Document } from 'mongoose';

export interface IUserRelationship {
  users: string[];
  relationship: string;
  actorId?: string;
  isDeleted?: boolean;
}

export type UserRelationshipDocument = IUserRelationship & Document;
