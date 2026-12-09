import * as mongoose from 'mongoose';
import { COMMENT_MODEL } from 'src/modules/comment/schemas/comment.schema';
import { POST_MODEL } from 'src/modules/post/schemas/post.schema';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';


const MENTION_MODEL = 'mentions';

const MentionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Types.ObjectId,
      required: true,
      ref: USER_MODEL,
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
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: MENTION_MODEL,
  },
);

export { MENTION_MODEL, MentionSchema };
