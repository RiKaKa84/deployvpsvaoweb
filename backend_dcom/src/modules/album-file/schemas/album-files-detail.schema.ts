import * as mongoose from 'mongoose';
import { FILES_MODEL } from './file.schema';
import { ALBUM_MODEL } from './album.schema';

const ALBUM_FILE_DETAIL = 'album-file-details';

const AlbumFileDetailSchema = new mongoose.Schema(
  {
    fileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: FILES_MODEL,
      required: true,
    },
    albumId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: ALBUM_MODEL,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  { timestamps: true, collection: ALBUM_FILE_DETAIL },
);

export { ALBUM_FILE_DETAIL, AlbumFileDetailSchema };
