import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';
import { NOTIFICATION_TYPE } from '../notification.constant';
import { POST_MODEL } from 'src/modules/post/schemas/post.schema';
import { COMMENT_MODEL } from 'src/modules/comment/schemas/comment.schema';

const NOTIFICATION_MODEL = 'notifications';

const NotificationSchema = new mongoose.Schema(
  {
    receiverId: {
      type: mongoose.Types.ObjectId,
      required: true,
      ref: USER_MODEL,
    },
    senderId: {
      type: mongoose.Types.ObjectId,
      required: true,
      ref: USER_MODEL,
    },
    type: {
      type: String,
      required: true,
      enum: Object.values(NOTIFICATION_TYPE),
    },
    postId: {
      type: mongoose.Types.ObjectId,
      required: false,
      ref: POST_MODEL,
      default: null,
    },
    commentId: {
      type: mongoose.Types.ObjectId,
      required: false,
      ref: COMMENT_MODEL,
      default: null,
    },
    // Số token (thông báo DONATE_TOKEN)
    quantity: {
      type: Number,
      required: false,
      default: null,
    },
    isSeen: {
      type: Boolean,
      required: false,
      default: false,
    },
    isClicked: {
      type: Boolean,
      required: false,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  { collection: NOTIFICATION_MODEL, timestamps: true },
);

export { NOTIFICATION_MODEL, NotificationSchema };
