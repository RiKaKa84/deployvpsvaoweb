import * as mongoose from 'mongoose';
import { POST_MODEL } from 'src/modules/post/schemas/post.schema';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';

import { MediaAlbumPrivacy, MediaAlbumType } from '../album-file.constants';

const ALBUM_MODEL = 'albums';

const AlbumSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      minLength: 1,
      maxLength: 255,
      trim: true,
    },
    on: {
      type: String,
      required: true,
      enum: Object.values(MediaAlbumType),
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: USER_MODEL,
      required: false,
      default: null,
    },
    isHighlight: {
      type: Boolean,
      required: false,
      default: false,
    },
    postId: {
      type: mongoose.Types.ObjectId,
      ref: POST_MODEL,
      required: false,
      default: null,
    },
    //TODO: Group
    // groupId: {
    //   type: mongoose.Schema.Types.ObjectId,
    // }
    //   ref: GROUP_MODEL,
    //   required: false,
    //   default: null,
    // },

    isDefault: {
      type: Boolean,
      required: false,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
    cover: {
      type: String,
      required: false,
      default: null,
    },
    privacy: {
      type: String,
      required: false,
      enum: Object.values(MediaAlbumPrivacy),
      default: MediaAlbumPrivacy.PUBLIC,
    },
  },
  { timestamps: true, collection: ALBUM_MODEL },
);

export { AlbumSchema, ALBUM_MODEL };
