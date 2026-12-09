import * as mongoose from 'mongoose';
import { FilesPrivacy, FileTypes } from '../album-file.constants';
const FILES_MODEL = 'files';

const FilesSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
      minLength: 1,
    },
    type: {
      type: String,
      required: true,
      enum: FileTypes,
    },
    size: {
      type: String,
      required: false,
      default: null,
    },
    name: {
      type: String,
      required: false,
      default: null,
    },
    privacy: {
      type: String,
      required: false,
      enum: Object.values(FilesPrivacy),
      default: FilesPrivacy.PUBLIC,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  { timestamps: true, collection: FILES_MODEL },
);

export { FilesSchema, FILES_MODEL };
