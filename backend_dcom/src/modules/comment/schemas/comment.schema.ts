import * as mongoose from 'mongoose';
import { FILES_MODEL } from 'src/modules/album-file/schemas/file.schema';
import { POST_MODEL } from 'src/modules/post/schemas/post.schema';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';
import { CommentOn } from '../comment.constants';

const COMMENT_MODEL = 'comments';

const CommentSchema = new mongoose.Schema(
  {
    on: {
      type: String,
      required: true,
      enum: Object.values(CommentOn),
    },
    content: {
      type: String,
      required: true,
      minLength: 1,
    },
    stickerUrl: {
      type: String,
      required: false,
      default: null,
    },
    parentId: {
      type: mongoose.Types.ObjectId,
      required: false,
      ref: COMMENT_MODEL,
      default: null,
    },
    ownerId: {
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
    fileId: {
      type: mongoose.Types.ObjectId,
      required: false,
      ref: FILES_MODEL,
      default: null,
    },
    fileUrl: {
      type: String,
      required: false,
      default: null,
    },
    isUpdated: {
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
  {
    timestamps: true,
    collection: COMMENT_MODEL,
  },
);

export { COMMENT_MODEL, CommentSchema };
