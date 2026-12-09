import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { STICKER_MODEL } from './schemas/sticker.schema';
import { Model } from 'mongoose';
import { IStickerDocument } from './interfaces/sticker.interface';
import { CreateStickerDto } from './dtos/create-sticker.dto';
import { ApiTags } from '@nestjs/swagger';


@Injectable()
export class StickerService {
  constructor(
    @InjectModel(STICKER_MODEL)
    private readonly StickerModel: Model<IStickerDocument>,
  ) {}

  async createSticker(createStickerInput: CreateStickerDto) {
    return await this.StickerModel.create(createStickerInput);
  }
  async getListSticker() {
    return await this.StickerModel.find({ isDeleted: false });
  }
}
