export interface IUserTask {
  _id: string;
  userId: string;
  taskId: string;
  isDeleted?: Boolean;
}

export type UserTaskDocument = IUserTask & Document;
