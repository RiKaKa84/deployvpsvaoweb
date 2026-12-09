import { Body, Controller, Get, Post } from '@nestjs/common';
import { StickerService } from './sticker.service';
import { CreateStickerDto } from './dtos/create-sticker.dto';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('sticker')
@Controller('sticker')
export class StickerController {
  constructor(private readonly stickerService: StickerService) {}

  @Post()
  async createSticker(@Body() createStickerInput: CreateStickerDto) {
    return await this.stickerService.createSticker(createStickerInput);
  }

  @Get('/get-list-sticker')
  async getListSticker() {
    return await this.stickerService.getListSticker();
  }
}
