import {
  Controller,
  Param,
  Query,
  UseGuards,
  Request,
  Get,
  Delete,
  Body,
} from '@nestjs/common';
import { AlbumFileService } from './album-file.service';
import { FilesServices } from './files.service';
import { AlbumServices } from './album.service';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import {
  GetAllMediaByUserDto,
  GetAllMediaQueryDto,
} from './dtos/get-all-media-by-user.dto';
import { DeleteFilesUserDto } from './dtos/delete-files-user.dto';

@ApiTags('Album-file')
@Controller('album-file')
export class AlbumFileController {
  constructor(
    private readonly albumFileService: AlbumFileService,
    private readonly fileServices: FilesServices,
    private readonly albumService: AlbumServices,
  ) {}

  @ApiOperation({
    summary: 'Get all media by user',
    description: 'Get all media by user',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-all-media-by-user/:userParamId')
  async getAllMediaByUserId(
    @Request() req: any,
    @Param() getAllMediaByUserInput: GetAllMediaByUserDto,
    @Query() getAllMediaQueryDto: GetAllMediaQueryDto,
  ) {
    return await this.albumFileService.getAllMediaByUserId(
      req.user._id,
      getAllMediaByUserInput,
      getAllMediaQueryDto,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('/delete-files-user')
  async deleteFilesUser(
    @Request() req: any,
    @Body() deleteFilesUserInput: DeleteFilesUserDto,
  ) {
    return await this.fileServices.deleteFilesUser(
      req.user._id,
      deleteFilesUserInput,
    );
  }
}
