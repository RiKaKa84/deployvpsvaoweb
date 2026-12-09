import * as mongoose from 'mongoose';
import { FILES_MODEL } from 'src/modules/album-file/schemas/file.schema';
import { COMMENT_MODEL } from 'src/modules/comment/schemas/comment.schema';
import { POST_MODEL } from 'src/modules/post/schemas/post.schema';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';
import { ReactionOn, ReactionTypes } from '../reaction.constants';

const REACTION_MODEL = 'reactions';

const ReactionSchema = new mongoose.Schema(
  {
    on: {
      type: String,
      required: true,
      enum: Object.values(ReactionOn),
    },
    type: {
      type: String,
      required: true,
      enum: Object.values(ReactionTypes),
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
    collection: REACTION_MODEL,
  },
);

export { REACTION_MODEL, ReactionSchema };
