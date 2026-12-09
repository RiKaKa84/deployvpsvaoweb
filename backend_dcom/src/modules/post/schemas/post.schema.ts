import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';
import { PostActionOn, PostPrivacies, PostTypes } from '../post.constants';

const POST_MODEL = 'posts';

const PostSchema = new mongoose.Schema(
  {
    on: {
      type: String,
      enum: Object.values(PostActionOn),
      required: true,
    },
    ownerId: {
      type: mongoose.Types.ObjectId,
      required: true,
      ref: USER_MODEL,
    },
    originPostId:{
      type: mongoose.Types.ObjectId,
      required: false,
      ref: POST_MODEL,
      default: null,
    },
    // groupId: {
    //   type: mongoose.Types.ObjectId,
    //   requried: false,
    //   ref: GROUP_MODEL,
    //   default: null,
    // },
    type: {
      type: String,
      enum: Object.values(PostTypes),
      required: true,
    },
    privacy: {
      type: String,
      required: false,
      enum: Object.values(PostPrivacies),
    },
    tags: [
      {
        type: String,
        required: false,
        default: null,
      },
    ],
    isPinned: {
      type: Boolean,
      required: false,
      default: false,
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
    isReport: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: POST_MODEL,
  },
);

export { POST_MODEL, PostSchema };
