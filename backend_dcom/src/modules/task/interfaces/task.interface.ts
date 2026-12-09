import { Document } from 'mongoose';

export class ITask {
  action: string;
  numberTask: number;
  description: string;
  quantityToken: number;
  isDeleted?: boolean;
}

export type TaskDocument = ITask & Document;
