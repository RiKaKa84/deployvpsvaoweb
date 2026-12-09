import * as mongoose from 'mongoose';

const STICKER_MODEL = 'sticker';

const StickerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: false,
      default: null,
    },
    url: {
      type: String,
      required: true,
    },
    isDeleted: { type: Boolean, required: false, default: false },
  },
  { timestamps: true, collection: STICKER_MODEL },
);
export { STICKER_MODEL, StickerSchema };
