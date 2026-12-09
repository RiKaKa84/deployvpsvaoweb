import * as mongoose from 'mongoose';
import { POST_MODEL } from '../post.schema';

const POST_SHARE_MODEL = 'post-shareds';

const PostShareSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Types.ObjectId,
      ref: POST_MODEL,
      required: true,
    },
    refPostId: {
      type: mongoose.Types.ObjectId,
      ref: POST_MODEL,
      required: true,
    },
    content: {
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
  {
    timestamps: true,
    collection: POST_SHARE_MODEL,
  },
);

export { POST_SHARE_MODEL, PostShareSchema };
