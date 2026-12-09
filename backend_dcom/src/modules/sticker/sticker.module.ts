import { Module } from '@nestjs/common';
import { StickerService } from './sticker.service';
import { StickerController } from './sticker.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { STICKER_MODEL, StickerSchema } from './schemas/sticker.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: STICKER_MODEL, schema: StickerSchema }]),
  ],
  controllers: [StickerController],
  providers: [StickerService],
  exports: [StickerService],
})
export class StickerModule {}
