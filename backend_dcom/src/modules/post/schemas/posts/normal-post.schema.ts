import * as mongoose from 'mongoose';
import { POST_MODEL } from '../post.schema';

const POST_NORMAL_MODEL = 'post-normals';

const PostNormalSchema = new mongoose.Schema(
  {
    postId: {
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
    collection: POST_NORMAL_MODEL,
  },
);

export { POST_NORMAL_MODEL, PostNormalSchema };
