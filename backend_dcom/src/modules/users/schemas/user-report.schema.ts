import * as mongoose from 'mongoose';
import { USER_MODEL } from './user.schema';
import { POST_MODEL } from 'src/modules/post/schemas/post.schema';
import { USER_REPORT_TYPE } from '../user.constants';

const USER_REPORT_MODEL = 'user-reports';

const UserReportSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Types.ObjectId,
      ref: USER_MODEL,
      required: true,
    },
    postId: {
      type: mongoose.Types.ObjectId,
      ref: POST_MODEL,
      required: false,
      default: null,
    },
    name: {
      type: String,
      required: false,
      default: null,
    },
    type: {
      type: String,
      enum: Object.values(USER_REPORT_TYPE),
      required: true,
    },
    reportUserId: {
      type: mongoose.Types.ObjectId,
      ref: USER_MODEL,
      required: false,
      default: null,
    },
    description: {
      type: String,
      required: false,
      default: null,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  { collection: USER_REPORT_MODEL, timestamps: true },
);

export { USER_REPORT_MODEL, UserReportSchema };
