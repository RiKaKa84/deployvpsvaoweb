import {
  Body,
  Controller,
  FileTypeValidator,
  HttpStatus,
  MaxFileSizeValidator,
  ParseFilePipe,
  ParseFilePipeBuilder,
  Post,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UploadFilesService } from './upload-files.service';
import { ApiFiles } from 'src/common/decorator/decorator';
import { UploadFileDto } from './dtos/upload-file.dto';

@ApiTags('upload-files')
@Controller('upload-files')
export class UploadFilesController {
  constructor(private readonly uploadFilesService: UploadFilesService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload files to aws' })
  @ApiFiles('files',true)
  async uploadFile(
    @UploadedFiles() files:  Express.Multer.File[]) {
    return await this.uploadFilesService.uploadFilesToAws(files);
  } 
}
