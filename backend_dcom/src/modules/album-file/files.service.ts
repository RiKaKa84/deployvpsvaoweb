import {
  BadRequestException,
  HttpStatus,
  Inject,
  Injectable,
  forwardRef,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  EReturnStatus,
  FILE_TYPES,
  GLOBAL_MESSAGES,
} from 'src/common/common.constant';
import { FilePayload } from '../post/dtos/create-normal-post.dto';
import {
  FileTypes,
  FilesPrivacy,
  MEDIA_ALBUM_ERROR_MESSAGES,
  MEDIA_ALBUM_SUCCESS_MESSAGES,
  MediaAlbumType,
} from './album-file.constants';
import { AlbumFileDetailDocument } from './interfaces/album-file-detail.interface';
import { AlbumDocument } from './interfaces/album.interface';
import { FilesDocument, IFiles } from './interfaces/files.interface';
import { ALBUM_FILE_DETAIL } from './schemas/album-files-detail.schema';
import { ALBUM_MODEL } from './schemas/album.schema';
import { FILES_MODEL } from './schemas/file.schema';
import { DeleteFilesUserDto } from './dtos/delete-files-user.dto';
import * as mongoose from 'mongoose';
import { UsersService } from '../users/users.service';
import { USER_ERROR_MESSAGES } from '../users/user.constants';
import * as _ from 'lodash';
import { PostService } from '../post/post.service';
import { CommonReturn } from 'src/common/helpers';

@Injectable()
export class FilesServices {
  constructor(
    @InjectModel(ALBUM_MODEL)
    private readonly AlbumModel: Model<AlbumDocument>,
    @InjectModel(FILES_MODEL)
    private readonly FileModel: Model<FilesDocument>,
    @InjectModel(ALBUM_FILE_DETAIL)
    private readonly AlbumFileDetail: Model<AlbumFileDetailDocument>,
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
    @Inject(forwardRef(() => PostService))
    private readonly postService: PostService,
  ) {}

  async createFilesName(filePayloadInput: FilePayload[]) {
    const requirements = filePayloadInput.map((item) => {
      if (!item.url.length) return;
      const splited = item.url.split('.');
      const tailFile = splited[splited.length - 1];
      let fileTypes: string;
      let dem = 0;
      if (FILE_TYPES.IMAGE_TYPES.includes(tailFile.toLowerCase())) {
        fileTypes = FileTypes.IMAGE;
        dem++;
      }
      if (FILE_TYPES.VIDEO_TYPES.includes(tailFile.toLowerCase())) {
        fileTypes = FileTypes.VIDEO;
        dem++;
      }
      if (FILE_TYPES.AUDIO_TYPES.includes(tailFile.toLowerCase())) {
        fileTypes = FileTypes.AUDIO;
        dem++;
      }
      if (FILE_TYPES.DOCS_TYPES.includes(tailFile.toLowerCase())) {
        fileTypes = FileTypes.DOCS;
        dem++;
      }
      if (dem === 0) {
        throw new BadRequestException(
          MEDIA_ALBUM_ERROR_MESSAGES.TYPE_FILE_ERROR,
        );
      }
      const requirement: Record<string, unknown> = {
        url: item.url,
        type: fileTypes,
        size: item.size,
        name: item.name,
      };

      return requirement;
    });

    return await this.FileModel.insertMany(requirements);
  }

  async createAlbumFileDetails(albumId: string, files: any) {
    console.log(files);
    const requirements = files.map((file) => {
      return {
        fileId: file._id,
        albumId,
      };
    });
    return await this.AlbumFileDetail.insertMany(requirements);
  }

  async findAllFile(ids: string[]) {
    return await this.FileModel.find({ isDeleted: false, _id: { $in: ids } });
  }

  async findFileByAlbumId(albumId: string) {
    return await this.AlbumFileDetail.find({ isDeleted: false, albumId });
  }

  async deleteManyFileId(fileIds: string[]) {
    await this.AlbumFileDetail.updateMany(
      { fileId: { $in: fileIds }, isDeleted: false },
      { isDeleted: true },
      { new: true },
    );
    return await this.FileModel.updateMany(
      { _id: { $in: fileIds }, isDeleted: false },
      { isDeleted: true },
      { new: true },
    );
  }

  async deleteFilesUser(
    userId: string,
    deleteFilesUserInput: DeleteFilesUserDto,
  ) {
    const userFound = await this.usersService.findUserById(userId);
    if (!userFound) {
      throw new BadRequestException(USER_ERROR_MESSAGES.USER_NOT_FOUND);
    }
    const { listFilesDelete } = deleteFilesUserInput;
    const uniListFilesDelete = _.uniqWith(listFilesDelete, _.isEqual);
    const albumIds = [];
    const fileIds = [];
    uniListFilesDelete.map((el) => {
      albumIds.push(new mongoose.Types.ObjectId(el.albumId));
      fileIds.push(new mongoose.Types.ObjectId(el.fileId));
    });
    const listAlbumFoundByUser = await this.AlbumModel.find({
      _id: { $in: albumIds },
      isDeleted: false,
      ownerId: userId,
    });
    if (listAlbumFoundByUser.length !== albumIds.length) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    //
    console.log(fileIds, albumIds);
    const albumFileDetailDeleted = await this.AlbumFileDetail.updateMany(
      {
        fileId: { $in: fileIds },
        isDeleted: false,
      },
      {
        isDeleted: true,
      },
      { new: true },
    );
    await this.FileModel.updateMany(
      {
        _id: { $in: fileIds },
        isDeleted: false,
      },
      {
        isDeleted: true,
      },
      { new: true },
    );
    //tim album de check xem co album cua post khong
    const listAlbums = await this.AlbumModel.aggregate([
      {
        $match: {
          _id: { $in: albumIds },
          isDeleted: false,
          ownerId: new mongoose.Types.ObjectId(userId),
        },
      },
      {
        $lookup: {
          from: ALBUM_FILE_DETAIL,
          localField: '_id',
          foreignField: 'albumId',
          as: 'albumFileDetail',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
    ]);

    const albumIdMap = [];
    listAlbums.map((item) => {
      if (!item.albumFileDetail.length && item.on === MediaAlbumType.POST) {
        albumIdMap.push(item.postId);
      }
    });
    if (albumIdMap.length) {
      await Promise.all(
        albumIdMap.map(async (item) => {
          await this.postService.checkDeletePostNoContentById(item);
        }),
      );
      await this.AlbumModel.updateMany(
        {
          _id: { $in: albumIdMap },
          isDeleted: false,
        },
        { isDeleted: true },
      );
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: MEDIA_ALBUM_SUCCESS_MESSAGES.DELETE_FILES_SUCCESS,
    });
  }

  async createAlbumDefaultUserInfo({ userId, file, name, type }) {
    const newAlbum = await this.AlbumModel.create({
      ownerId: userId,
      name,
      on: type,
      isDefault: true,
      privacy: FilesPrivacy.PUBLIC,
    });
    if (!newAlbum) {
      throw new BadRequestException(
        MEDIA_ALBUM_ERROR_MESSAGES.CREATE_MEDIA_ALBUM_ERROR,
      );
    }
    const newFile = await this.FileModel.create({
      url: file,
      type: FileTypes.IMAGE,
      privacy: FilesPrivacy.PUBLIC,
      albumId: newAlbum._id,
    });
    if (!newFile) {
      throw new BadRequestException(
        MEDIA_ALBUM_ERROR_MESSAGES.CREATE_FILE_ERROR,
      );
    }
    const newAlbumFileDetail = await this.AlbumFileDetail.create({
      fileId: newFile._id,
      albumId: newAlbum._id,
    });
    if (!newAlbumFileDetail) {
      throw new BadRequestException(
        MEDIA_ALBUM_ERROR_MESSAGES.CREATE_ALBUM_FILE_DETAIL_ERROR,
      );
    }

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Create album default user info successfully.',
    });
  }

  async updateAlbumDefaultUserInfo({ albumId, file }) {
    const newFile = await this.FileModel.create({
      url: file,
      type: FileTypes.IMAGE,
      privacy: FilesPrivacy.PUBLIC,
      albumId,
    });
    if (!newFile) {
      throw new BadRequestException(
        MEDIA_ALBUM_ERROR_MESSAGES.CREATE_FILE_ERROR,
      );
    }
    const newAlbumFileDetail = await this.AlbumFileDetail.create({
      fileId: newFile._id,
      albumId,
    });
    if (!newAlbumFileDetail) {
      throw new BadRequestException(
        MEDIA_ALBUM_ERROR_MESSAGES.CREATE_ALBUM_FILE_DETAIL_ERROR,
      );
    }

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Create album default user info successfully.',
    });
  }
}
