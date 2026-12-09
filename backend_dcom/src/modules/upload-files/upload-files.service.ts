import { BadRequestException, Injectable } from '@nestjs/common';

import { InjectAwsService } from 'nest-aws-sdk';
import { S3 } from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class UploadFilesService {
  constructor(@InjectAwsService(S3) private readonly s3: S3) {}

  async uploadFilesToAws(file: Array<any>) {
    if (file && !file.length) {
      throw new BadRequestException('File not empty');
    }
    const time = new Date().getTime();
    const result = [];
    await Promise.all(
      file.map(async (el) => {
        let params = {
          Bucket: process.env.BUCKETS,
          Key: '',
          Body: '',
          ContentType: '',
        };
        // Làm sạch tên file: chỉ giữ ký tự an toàn, chống path traversal / ký tự lạ
        const safeName = String(el.originalname || 'file')
          .normalize('NFKD')
          .replace(/[^\w.\-]/g, '_')
          .replace(/\.{2,}/g, '.')
          .slice(-100);
        params.Key = `${time}-` + uuidv4() + '-' + safeName;
        params.Body = el.buffer;
        params.ContentType = el.mimetype;
        let dataUpload = await this.s3.upload(params).promise();
        const size = el.size / 1024;
        let textSize = '';
        if (size >= 1024) {
          const sizeMB = (size / 1024).toFixed(1);
          textSize = `${sizeMB} MB`;
        } else {
          textSize = `${size.toFixed(1)} KB`;
        }
        // Khi dùng MinIO trong Docker, Location trả về URL nội bộ (minio:9000).
        // AWS_S3_PUBLIC_URL dùng để thay thế bằng URL mà browser có thể truy cập.
        const rawUrl = dataUpload.Location;
        const url =
          process.env.AWS_S3_ENDPOINT && process.env.AWS_S3_PUBLIC_URL
            ? rawUrl.replace(process.env.AWS_S3_ENDPOINT, process.env.AWS_S3_PUBLIC_URL)
            : rawUrl;
        result.push({
          url,
          name: el.originalname,
          size: textSize,
        });
      }),
    );

    // params.Body = file.buffer;
    // params.ContentType = file.mimetype;
    // return await this.s3.upload(params).promise();
    return result;
  }

  async upload(params: any) {
    return await this.s3.upload(params).promise();
  }
}
