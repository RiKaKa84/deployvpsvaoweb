import {
  BadRequestException,
  HttpStatus,
  Inject,
  Injectable,
  forwardRef,
} from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EmitCommand } from 'src/common/common.emit.command';
import {
  DEFAULT_USER_ALBUM,
  FilesPrivacy,
  MEDIA_ALBUM_SUCCESS_MESSAGES,
  MediaAlbumPrivacy,
  MediaAlbumType,
} from './album-file.constants';
import { FilesServices } from './files.service';
import { AlbumDocument } from './interfaces/album.interface';
import { FilesDocument } from './interfaces/files.interface';
import { ALBUM_MODEL } from './schemas/album.schema';
import { FILES_MODEL } from './schemas/file.schema';
import {
  GetAllMediaByUserDto,
  GetAllMediaQueryDto,
} from './dtos/get-all-media-by-user.dto';
import { USER_ERROR_MESSAGES } from '../users/user.constants';
import { UsersService } from '../users/users.service';
import { CommonReturn, paginating } from 'src/common/helpers';
import { UserRelationshipService } from '../user-relationship/user-relationship.service';
import { ALBUM_FILE_DETAIL } from './schemas/album-files-detail.schema';
import * as mongoose from 'mongoose';
import { EReturnStatus } from 'src/common/common.constant';

@Injectable()
export class AlbumFileService {
  constructor(
    @InjectModel(ALBUM_MODEL)
    private readonly AlbumModel: Model<AlbumDocument>,
    @InjectModel(FILES_MODEL)
    private readonly FileModel: Model<FilesDocument>,
    private readonly filesServices: FilesServices,
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
    private readonly userRelationshipService: UserRelationshipService,
  ) {}

  async getAllMediaByUserId(
    userId: string,
    getAllMediaByUserInput: GetAllMediaByUserDto,
    getAllMediaQueryDto: GetAllMediaQueryDto,
  ) {
    const { userParamId } = getAllMediaByUserInput;
    const [userFound, userParamFound] = await Promise.all([
      await this.usersService.findUserById(userId),
      await this.usersService.findUserById(userParamId),
    ]);
    let isOwner = false;
    if (userId.toString() === userParamId.toString()) {
      isOwner = true;
    }
    if (!userFound || !userParamFound) {
      throw new BadRequestException(USER_ERROR_MESSAGES.USER_NOT_FOUND);
    }
    const { limit, page } = getAllMediaQueryDto;
    const vLimit =
      limit && Number(limit) && Number(limit) > 0 ? Number(limit) : 10;
    const vPage = page && Number(page) && Number(page) > 0 ? Number(page) : 1;
    const offset = (vPage - 1) * vLimit;
    const query: Record<string, any> = {};
    query.isDeleted = false;
    const queryAlbum: Record<string, any> = {};
    if (userParamId.toString() !== userId.toString()) {
      const isCheckBeFriend = await this.userRelationshipService.checkBeFriend({
        userId1: userId,
        userId2: userParamId,
      });

      if (isCheckBeFriend) {
        query.privacy = { $ne: FilesPrivacy.ONLY_ME };
        queryAlbum.privacy = { $ne: MediaAlbumPrivacy.ONLY_ME };
      } else {
        query.privacy = FilesPrivacy.PUBLIC;
        queryAlbum.privacy = FilesPrivacy.PUBLIC;
      }

      const [{ files, totalCount }] = await this.FileModel.aggregate([
        {
          $facet: {
            totalCount: [
              {
                $match: query,
              },
              {
                $lookup: {
                  from: ALBUM_FILE_DETAIL,
                  localField: '_id',
                  foreignField: 'fileId',
                  as: 'albumFileDetail',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                    {
                      $lookup: {
                        from: ALBUM_MODEL,
                        localField: 'albumId',
                        foreignField: '_id',
                        as: 'album',
                        pipeline: [
                          {
                            $match: {
                              isDeleted: false,
                              ownerId: new mongoose.Types.ObjectId(userParamId),
                              ...queryAlbum,
                            },
                          },
                        ],
                      },
                    },
                    { $unwind: '$album' },
                  ],
                },
              },
              { $unwind: '$albumFileDetail' },
              {
                $count: 'totalCount',
              },
            ],
            files: [
              {
                $match: query,
              },
              {
                $lookup: {
                  from: ALBUM_FILE_DETAIL,
                  localField: '_id',
                  foreignField: 'fileId',
                  as: 'albumFileDetail',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                    {
                      $lookup: {
                        from: ALBUM_MODEL,
                        localField: 'albumId',
                        foreignField: '_id',
                        as: 'album',
                        pipeline: [
                          {
                            $match: {
                              isDeleted: false,
                              ownerId: new mongoose.Types.ObjectId(userParamId),
                              ...queryAlbum,
                            },
                          },
                        ],
                      },
                    },
                    { $unwind: '$album' },
                  ],
                },
              },
              { $unwind: '$albumFileDetail' },
              { $sort: { createdAt: -1 } },
              { $skip: offset },
              { $limit: vLimit },
            ],
          },
        },
      ]);
      const pageDetail = paginating(totalCount, page, limit);
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        data: { pageDetail, files },
        message: MEDIA_ALBUM_SUCCESS_MESSAGES.GET_ALL_MEDIA_SUCCESS,
      });
    } else {
      const [{ files, totalCount }] = await this.FileModel.aggregate([
        {
          $facet: {
            totalCount: [
              {
                $match: query,
              },
              {
                $lookup: {
                  from: ALBUM_FILE_DETAIL,
                  localField: '_id',
                  foreignField: 'fileId',
                  as: 'albumFileDetail',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                    {
                      $lookup: {
                        from: ALBUM_MODEL,
                        localField: 'albumId',
                        foreignField: '_id',
                        as: 'album',
                        pipeline: [
                          {
                            $match: {
                              isDeleted: false,
                              ownerId: new mongoose.Types.ObjectId(userParamId),
                            },
                          },
                        ],
                      },
                    },
                    { $unwind: '$album' },
                  ],
                },
              },
              { $unwind: '$albumFileDetail' },
              {
                $count: 'totalCount',
              },
            ],
            files: [
              {
                $match: query,
              },
              {
                $lookup: {
                  from: ALBUM_FILE_DETAIL,
                  localField: '_id',
                  foreignField: 'fileId',
                  as: 'albumFileDetail',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                    {
                      $lookup: {
                        from: ALBUM_MODEL,
                        localField: 'albumId',
                        foreignField: '_id',
                        as: 'album',
                        pipeline: [
                          {
                            $match: {
                              isDeleted: false,
                              ownerId: new mongoose.Types.ObjectId(userParamId),
                            },
                          },
                        ],
                      },
                    },
                    { $unwind: '$album' },
                  ],
                },
              },
              { $unwind: '$albumFileDetail' },
              { $sort: { createdAt: -1 } },
              { $skip: offset },
              { $limit: vLimit },
            ],
          },
        },
      ]);
      const pageDetail = paginating(totalCount, page, limit);
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        data: { pageDetail, isOwner, files },
        message: MEDIA_ALBUM_SUCCESS_MESSAGES.GET_ALL_MEDIA_SUCCESS,
      });
    }
  }
}
