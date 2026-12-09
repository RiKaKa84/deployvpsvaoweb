import * as mongoose from 'mongoose';
import { TaskAction } from '../task.constant';

const TASK_MODEL = 'tasks';
const TaskSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      enum: Object.values(TaskAction),
      unique: true,
    },
    numberTask: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
      required: false,
      default: null,
    },
    quantityToken: {
      type: Number,
      min: 1,
      required: true,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  { collection: TASK_MODEL, timestamps: true },
);

export { TaskSchema, TASK_MODEL };
