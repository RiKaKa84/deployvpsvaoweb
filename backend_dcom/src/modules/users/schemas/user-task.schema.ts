import * as mongoose from 'mongoose';
import { USER_MODEL } from './user.schema';
import { TASK_MODEL } from 'src/modules/task/schemas/task.schema';
const USER_TASK_MODEL = 'user-tasks';

const UserTaskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Types.ObjectId,
      ref: USER_MODEL,
      required: true,
    },
    taskId: {
      type: mongoose.Types.ObjectId,
      ref: TASK_MODEL,
      required: true,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  { collection: USER_TASK_MODEL, timestamps: true },
);

export { UserTaskSchema, USER_TASK_MODEL };
