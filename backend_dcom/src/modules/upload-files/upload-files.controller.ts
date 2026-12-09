import {
  BadRequestException,
  Controller,
  Post,
  Request,
  UploadedFiles,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UploadFilesService } from './upload-files.service';
import { ApiFiles } from 'src/common/decorator/decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import {
  ALLOWED_UPLOAD_EXT,
  ALLOWED_UPLOAD_MIME,
  MAX_UPLOAD_FILES,
  MAX_UPLOAD_SIZE,
} from 'src/common/validation/validation.constants';
import { AppLogger } from 'src/common/logger/app-logger.service';

@ApiTags('upload-files')
@Controller('upload-files')
export class UploadFilesController {
  constructor(private readonly uploadFilesService: UploadFilesService) {}

  // Bảo mật upload: bắt buộc đăng nhập, giới hạn số lượng/dung lượng,
  // chỉ chấp nhận định dạng trong whitelist (kiểm tra cả MIME và đuôi file).
  @Post('upload')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Upload files to storage' })
  @ApiFiles('files', true, MAX_UPLOAD_FILES, {
    limits: { fileSize: MAX_UPLOAD_SIZE, files: MAX_UPLOAD_FILES },
    fileFilter: (req, file, cb) => {
      const ok =
        ALLOWED_UPLOAD_MIME.includes(file.mimetype) &&
        ALLOWED_UPLOAD_EXT.test(file.originalname || '');
      if (!ok) {
        AppLogger.audit('UPLOAD_REJECTED', {
          userId: (req as any).user?._id,
          filename: file.originalname,
          mimetype: file.mimetype,
        });
        return cb(
          new BadRequestException(
            `Định dạng file không được phép: ${file.originalname}`,
          ),
          false,
        );
      }
      cb(null, true);
    },
  })
  async uploadFile(
    @UploadedFiles() files: Express.Multer.File[],
    @Request() req: any,
  ) {
    if (!files || !files.length) {
      throw new BadRequestException('File not empty');
    }
    AppLogger.audit('FILE_UPLOADED', {
      userId: req.user?._id,
      count: files.length,
      names: files.map((f) => f.originalname).slice(0, 10),
    });
    return await this.uploadFilesService.uploadFilesToAws(files);
  }
}
