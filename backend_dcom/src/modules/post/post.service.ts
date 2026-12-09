import {
  BadRequestException,
  HttpStatus,
  Inject,
  Injectable,
  forwardRef,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EReturnStatus, GLOBAL_MESSAGES } from 'src/common/common.constant';
import { CommonReturn, paginating, paginatingFind } from 'src/common/helpers';
import {
  MediaAlbumType,
  MEDIA_ALBUM_ERROR_MESSAGES,
} from '../album-file/album-file.constants';
import { AlbumFileService } from '../album-file/album-file.service';
import { AlbumServices } from '../album-file/album.service';
import { MediaAlbumPayloadDto } from '../album-file/dtos/create-media-album.dto';
import { FilesServices } from '../album-file/files.service';
import { USER_ERROR_MESSAGES } from '../users/user.constants';
import { UsersService } from '../users/users.service';
import { CreateNormalPostDto } from './dtos/create-normal-post.dto';
import { CreateSharePostDto } from './dtos/create-share-post.dto';
import { DeletePostByIdDto } from './dtos/delete-post-by-id.dto';
import { PostDocument } from './interfaces/post.interface';
import {
  PostActionOn,
  PostPrivacies,
  PostTypes,
  POST_ERROR_MESSAGES,
  POST_SUCCESS_MESSAGES,
} from './post.constants';
import { POST_MODEL } from './schemas/post.schema';
import { POST_NORMAL_MODEL } from './schemas/posts/normal-post.schema';
import { PostNormalDocument } from './interfaces/post-normal.interface';
import { PostShareDocument } from './interfaces/post-share.interface';
import { POST_SHARE_MODEL } from './schemas/posts/shared-post.schema';
import * as mongoose from 'mongoose';
import { UpdatePostShareDto } from './dtos/update-post-share.dto';
import { PostIdParamDto, UpdatePostDto } from './dtos/update-post-normal.dto';
import * as _ from 'lodash';
import { MentionService } from '../mention/mention.service';
import { CreateMentionDto } from '../mention/dtos/create-mention.dto';
import { MENTION_ERROR_MESSAGES } from '../mention/mention.constant';
import { UpdateMentionDto } from '../mention/dtos/update-mention.dto';
import { UserParamDto } from '../user-relationship/dtos/get-list-friend.dto';
import {
  GET_POST_FEED,
  GetPostsInUserFeedDto,
  SORT_TYPE_POST_FEED,
} from './dtos/get-posts-in-feed.dto';
import { UserRelationshipService } from '../user-relationship/user-relationship.service';
import { USER_MODEL } from '../users/schemas/user.schema';
import { MENTION_MODEL } from '../mention/schemas/mention.schema';
import { ALBUM_MODEL } from '../album-file/schemas/album.schema';
import { ALBUM_FILE_DETAIL } from '../album-file/schemas/album-files-detail.schema';
import { FILES_MODEL } from '../album-file/schemas/file.schema';
import { COMMENT_MODEL } from '../comment/schemas/comment.schema';
import { REACTION_MODEL } from '../reaction/schemas/reaction.schema';
import { ReactionOn, ReactionTypes } from '../reaction/reaction.constants';
import { AuthService } from '../auth/auth.service';
import { SearchGlobalDto } from '../users/dtos/search-global.dto';
import { TOKEN_TRANSACTION_MODEL } from '../token/schemas/token-transaction.schema';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EmitCommand } from 'src/common/common.emit.command';
import { GetPostDeletedReportDto } from './dtos/get-post-deleted-report.dto';
import { RoleService } from '../role/role.service';
import { CreateNotificationDto } from '../notification/dtos/create-notification.dto';
import { NOTIFICATION_TYPE } from '../notification/notification.constant';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class PostService {
  constructor(
    @InjectModel(POST_MODEL)
    private readonly PostModel: Model<PostDocument>,
    @InjectModel(POST_NORMAL_MODEL)
    private readonly PostNormalModel: Model<PostNormalDocument>,
    @InjectModel(POST_SHARE_MODEL)
    private readonly PostShareModel: Model<PostShareDocument>,
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
    @Inject(forwardRef(() => AlbumFileService))
    private readonly albumFileService: AlbumFileService,
    @Inject(forwardRef(() => AlbumServices))
    private readonly albumServices: AlbumServices,
    @Inject(forwardRef(() => FilesServices))
    private readonly filesServices: FilesServices,
    @Inject(forwardRef(() => MentionService))
    private readonly mentionService: MentionService,
    private readonly userRelationshipService: UserRelationshipService,
    private readonly authService: AuthService,
    private readonly eventEmit: EventEmitter2,
    private readonly roleService: RoleService,
    private readonly notificationService: NotificationService,
  ) {}

  async findPostByPostId(postId) {
    return await this.PostModel.findOne({ _id: postId, isDeleted: false });
  }

  async createNormalPost(
    ownerId: string,
    createNormalPostInput: CreateNormalPostDto,
  ) {
    const userFound = await this.usersService.findUserById(ownerId);
    if (!userFound) {
      throw new BadRequestException(USER_ERROR_MESSAGES.USER_NOT_FOUND);
    }
    const { on, type, privacy, tags, payloadPost, userMentions } =
      createNormalPostInput;
    const requirements: Record<string, any> = {};
    if (privacy) {
      requirements.privacy = privacy;
    }
    if (tags && tags.length) {
      requirements.tags = tags;
    }
    const { content, album } = payloadPost;

    if (!content && !album) {
      throw new BadRequestException(
        POST_ERROR_MESSAGES.CONTENT_AND_FILES_EMPTY,
      );
    }

    if (type !== PostTypes.NORMAL) {
      throw new BadRequestException(POST_ERROR_MESSAGES.TYPE_NORMAL_ERROR);
    }
    requirements.type = type;
    if (on === PostActionOn.PERSONAL) {
      const createPost = await this.PostModel.create({
        ...requirements,
        on,
        ownerId,
      });
      if (!createPost) {
        throw new BadRequestException(POST_ERROR_MESSAGES.CREATE_POST_ERROR);
      }
      if (userMentions && userMentions.length) {
        const uniMention = _.uniqBy(userMentions);
        uniMention.forEach((el: any) => {
          if (!mongoose.Types.ObjectId.isValid(el)) {
            throw new BadRequestException(
              USER_ERROR_MESSAGES.USER_MENTION_ID_ERROR,
            );
          }
        });
        await this.usersService.checkListUserExited(uniMention);
        const mentionParams: CreateMentionDto = {
          userId: uniMention,
          senderId: ownerId,
          postId: createPost._id,
        };
        const isCreateMention = await this.mentionService.createMention(
          mentionParams,
        );
        if (!isCreateMention) {
          await this.PostModel.findByIdAndDelete(createPost._id);
          throw new BadRequestException(
            MENTION_ERROR_MESSAGES.CREATE_MENTION_ERROR,
          );
        }
      }
      const createNormalPost = await this.PostNormalModel.create({
        postId: createPost._id,
        content,
      });
      if (!createNormalPost) {
        await this.PostModel.findByIdAndDelete(createPost._id);
        throw new BadRequestException(
          POST_ERROR_MESSAGES.CREATE_NORMAL_POST_ERROR,
        );
      }
      if (album) {
        const { files } = album;
        const defaultName = `POST-${createPost._id}`;
        const mediaAlbumPayload: MediaAlbumPayloadDto = {
          name: defaultName,
          on: MediaAlbumType.POST,
        };
        const createMediaAlbum = await this.albumServices.createPostMediaAlbum(
          ownerId,
          mediaAlbumPayload,
          createPost._id,
        );
        if (!createMediaAlbum) {
          await this.PostModel.findByIdAndDelete(createPost._id);
          throw new BadRequestException(
            MEDIA_ALBUM_ERROR_MESSAGES.CREATE_MEDIA_ALBUM_ERROR,
          );
        }
        const createFiles = await this.filesServices.createFilesName(files);
        if (!createFiles) {
          await this.PostModel.findByIdAndDelete(createPost._id);
          await this.albumServices.deleteAlbumById(createMediaAlbum._id);
          throw new BadRequestException(
            MEDIA_ALBUM_ERROR_MESSAGES.CREATE_FILE_ERROR,
          );
        }
        const createAlbumFileDetail =
          await this.filesServices.createAlbumFileDetails(
            createMediaAlbum._id,
            createFiles,
          );
        if (!createAlbumFileDetail) {
          await this.PostModel.findByIdAndDelete(createPost._id);
          await this.albumServices.deleteAlbumById(createMediaAlbum._id);
          throw new BadRequestException(
            MEDIA_ALBUM_ERROR_MESSAGES.CREATE_ALBUM_FILE_DETAIL_ERROR,
          );
        }
        const getPost = await this.getDetailPostById(createPost._id, ownerId);
        return CommonReturn({
          status: EReturnStatus.SUCCESS,
          statusCode: HttpStatus.CREATED,
          data: { post: getPost },
          message: POST_SUCCESS_MESSAGES.CREATE_POST_NORMAL_SUCCESS,
        });
      }
      const getPost = await this.getDetailPostById(createPost._id, ownerId);
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.CREATED,
        data: { post: getPost },
        message: POST_SUCCESS_MESSAGES.CREATE_POST_NORMAL_SUCCESS,
      });
    } else {
      throw new BadRequestException('chua lam toi');
    }
  }

  async createSharePost(
    ownerId: string,
    createSharePostInput: CreateSharePostDto,
  ) {
    const userFound = await this.usersService.findUserById(ownerId);
    if (!userFound) {
      throw new BadRequestException(USER_ERROR_MESSAGES.USER_NOT_FOUND);
    }
    const { type, privacy, tags, payloadPost, userMentions, originPostId } =
      createSharePostInput;

    const { on } = createSharePostInput;
    if (type !== PostTypes.SHARE) {
      throw new BadRequestException(POST_ERROR_MESSAGES.TYPE_SHARE_ERROR);
    }
    const requirements: Record<string, any> = {};
    const originPostFound = await this.PostModel.findOne({
      _id: originPostId,
      isDeleted: false,
    });
    if (!originPostFound) {
      throw new BadRequestException(POST_ERROR_MESSAGES.ORIGIN_POST_NOT_FOUND);
    }
    if (originPostFound.privacy !== PostPrivacies.PUBLIC) {
      throw new BadRequestException(
        POST_ERROR_MESSAGES.SHARE_POST_NOT_PUBLIC_ERROR,
      );
    }
    requirements.originPostId = originPostId;
    if (privacy) {
      requirements.privacy = privacy;
    }
    if (tags && tags.length) {
      requirements.tags = tags;
    }
    requirements.type = type;
    const { content, refPostId } = payloadPost;
    if (on === PostActionOn.PERSONAL) {
      const refPostFound = await this.PostModel.findOne({
        _id: refPostId,
        isDeleted: false,
      });
      if (!refPostFound) {
        throw new BadRequestException(POST_ERROR_MESSAGES.REF_POST__NOT_FOUND);
      }
      const createPost = await this.PostModel.create({
        ...requirements,
        on,
        ownerId,
      });
      if (!createPost) {
        throw new BadRequestException(POST_ERROR_MESSAGES.CREATE_POST_ERROR);
      }
      if (userMentions && userMentions.length) {
        const uniMention = _.uniqBy(userMentions);
        uniMention.forEach((el: any) => {
          if (!mongoose.Types.ObjectId.isValid(el)) {
            throw new BadRequestException(
              USER_ERROR_MESSAGES.USER_MENTION_ID_ERROR,
            );
          }
        });
        await this.usersService.checkListUserExited(uniMention);
        const mentionParams: CreateMentionDto = {
          userId: uniMention,
          senderId: ownerId,
          postId: createPost._id,
        };
        const isCreateMention = await this.mentionService.createMention(
          mentionParams,
        );
        if (!isCreateMention) {
          await this.PostModel.findByIdAndDelete(createPost._id);
          throw new BadRequestException(
            MENTION_ERROR_MESSAGES.CREATE_MENTION_ERROR,
          );
        }
      }
      const postShareParam: Record<string, any> = {};
      if (content) {
        postShareParam.content = content;
      }
      postShareParam.refPostId = refPostId;
      postShareParam.postId = createPost._id;

      const createPostShare = await this.PostShareModel.create({
        ...postShareParam,
      });
      if (!createPostShare) {
        await this.PostModel.findByIdAndDelete(createPost._id);
        throw new BadRequestException(
          POST_ERROR_MESSAGES.CREATE_POST_SHARE_ERROR,
        );
      }
      const getPost = await this.getDetailPostById(createPost._id, ownerId);
      if (ownerId.toString() !== originPostFound.ownerId.toString()) {
        const notificationInput: CreateNotificationDto = {
          senderId: ownerId,
          receiverId: originPostFound.ownerId,
          type: NOTIFICATION_TYPE.SHARE_POST,
          postId: originPostFound._id,
        };
        await this.notificationService.createNotification(notificationInput);
      }
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.CREATED,
        data: { post: getPost },
        message: POST_SUCCESS_MESSAGES.CREATE_POST_SHARE_SUCCESS,
      });
    }
  }

  async checkPermissionsPost(postId: string, ownerId: string) {
    return await this.PostModel.findOne({
      _id: postId,
      ownerId,
      isDeleted: false,
    });
  }
  async deletePostById(userId: string, deletePostByIdInput: DeletePostByIdDto) {
    const { postId } = deletePostByIdInput;
    const userFound = await this.usersService.findUserById(userId);
    if (!userFound) {
      throw new BadRequestException(USER_ERROR_MESSAGES.USER_NOT_FOUND);
    }
    const postFound = await this.PostModel.findOne({
      _id: postId,
      isDeleted: false,
    });
    if (!postFound) {
      throw new BadRequestException(POST_ERROR_MESSAGES.POST_NOT_FOUND);
    }
    const checkPermissionPost = await this.checkPermissionsPost(postId, userId);
    if (!checkPermissionPost) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const deletedPost = await this.PostModel.findOneAndUpdate(
      { _id: postId, isDeleted: false },
      { isDeleted: true },
      { new: true },
    );
    if (!deletedPost) {
      throw new BadRequestException(POST_ERROR_MESSAGES.DELETE_POST_ERROR);
    }
    if (postFound.type === PostTypes.NORMAL) {
      await this.albumServices.deleteAlbumByPostId(postId);
    }
    this.eventEmit.emit(
      EmitCommand.DELETE_NOTIFICATION_WHEN_DELETED_POST,
      postId,
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: POST_SUCCESS_MESSAGES.DELETE_POST_SUCCESS,
    });
  }

  async updateSharePost(
    userId: string,
    updatePostShareInput: UpdatePostShareDto,
    postIdParam: PostIdParamDto,
  ) {
    const { postId } = postIdParam;
    const postFound = await this.PostModel.findOne({
      _id: postId,
      isDeleted: false,
    });
    if (!postFound) {
      throw new BadRequestException(POST_ERROR_MESSAGES.POST_NOT_FOUND);
    }
    if (postFound.type !== PostTypes.SHARE) {
      throw new BadRequestException(POST_ERROR_MESSAGES.POST_SHARE_TYPE_ERROR);
    }
    const checkPermission = await this.PostModel.findOne({
      _id: postId,
      ownerId: userId,
      isDeleted: false,
    });
    if (!checkPermission) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    if (!Object.keys(updatePostShareInput).length) {
      throw new BadRequestException(POST_ERROR_MESSAGES.UPDATE_SHARE_EMPTY);
    }
    const { privacy, tags, isPinned, userMentions } = updatePostShareInput;
    const requirements: Record<string, any> = {};
    if (privacy) {
      requirements.privacy = privacy;
    }
    if (tags && tags.length) {
      requirements.tags = tags;
    }
    if (isPinned) {
      requirements.isPinned = isPinned;
      await this.PostModel.findByIdAndUpdate(
        {
          ownerId: userId,
          isPinned: true,
          isDeleted: false,
          privacy: { $ne: PostPrivacies.GROUP },
        },
        { isPinned: false },
      );
    }
    const postUpdate = await this.PostModel.findOneAndUpdate(
      {
        _id: postId,
        isDeleted: false,
      },
      {
        ...requirements,
      },
      { new: true },
    );
    if (!postUpdate) {
      throw new BadRequestException(POST_ERROR_MESSAGES.UPDATE_POST_ERROR);
    }

    //mentions
    if (userMentions && Object.keys(userMentions).length) {
      const { addUserMentions, removeUserMentions } = userMentions;
      let uniAddUserMentions = [];
      let uniRemoveUserMentions = [];
      if (addUserMentions && addUserMentions.length) {
        uniAddUserMentions = _.uniqBy(addUserMentions);
        uniAddUserMentions.forEach((el) => {
          if (!mongoose.Types.ObjectId.isValid(el)) {
            throw new BadRequestException(
              USER_ERROR_MESSAGES.USER_MENTION_ID_ERROR,
            );
          }
        });
        await this.usersService.checkListUserExited(uniAddUserMentions);
      }
      if (removeUserMentions && removeUserMentions.length) {
        uniRemoveUserMentions = _.uniqBy(removeUserMentions);
        uniRemoveUserMentions.forEach((el) => {
          if (!mongoose.Types.ObjectId.isValid(el)) {
            throw new BadRequestException(
              USER_ERROR_MESSAGES.USER_MENTION_ID_ERROR,
            );
          }
        });
        await this.usersService.checkListUserExited(uniRemoveUserMentions);
      }

      const mentionParams: UpdateMentionDto = {
        addUserMentions: uniAddUserMentions,
        removeUserMentions: uniRemoveUserMentions,
        postId,
      };
      const isCreateMention = await this.mentionService.updateMention(
        mentionParams,
      );
      if (!isCreateMention) {
        await this.PostModel.findByIdAndDelete(postId);
        throw new BadRequestException(
          MENTION_ERROR_MESSAGES.CREATE_MENTION_ERROR,
        );
      }
    }
    //update post share

    const { updatePostShare } = updatePostShareInput;
    if (updatePostShare && !Object.keys(updatePostShare).length) {
      throw new BadRequestException(POST_ERROR_MESSAGES.UPDATE_NORMAL_EMPTY);
    }
    if (updatePostShare) {
      const { content } = updatePostShare;
      const updateDocShare = await this.PostShareModel.findOneAndUpdate(
        {
          postId: postFound._id,
          isDeleted: false,
        },
        {
          content,
        },
      );
    }
    const getPost = await this.getDetailPostById(postUpdate._id, userId);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { post: getPost },
      message: POST_SUCCESS_MESSAGES.UPDATE_POST_SUCCESS,
    });
  }

  async updatePostNormal(
    userId: string,
    updatePostInput: UpdatePostDto,
    postIdParam: PostIdParamDto,
  ) {
    const { postId } = postIdParam;
    const postFound = await this.PostModel.findOne({
      _id: postId,
      isDeleted: false,
    });
    if (!postFound) {
      throw new BadRequestException(POST_ERROR_MESSAGES.POST_NOT_FOUND);
    }
    if (postFound.type !== PostTypes.NORMAL) {
      throw new BadRequestException(POST_ERROR_MESSAGES.POST_NORMAL_TYPE_ERROR);
    }
    const checkPermission = await this.PostModel.findOne({
      _id: postId,
      ownerId: userId,
      isDeleted: false,
    });
    if (!checkPermission) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    if (!Object.keys(updatePostInput).length) {
      throw new BadRequestException(POST_ERROR_MESSAGES.UPDATE_NORMAL_EMPTY);
    }
    const { privacy, tags, isPinned, userMentions } = updatePostInput;
    const requirements: Record<string, any> = {};
    if (privacy) {
      requirements.privacy = privacy;
    }
    if (tags && tags.length) {
      requirements.tags = tags;
    }
    if (isPinned) {
      requirements.isPinned = isPinned;
      await this.PostModel.findByIdAndUpdate(
        {
          ownerId: userId,
          isPinned: true,
          isDeleted: false,
          privacy: { $ne: PostPrivacies.GROUP },
        },
        { isPinned: false },
      );
    }
    const postUpdate = await this.PostModel.findOneAndUpdate(
      {
        _id: postId,
        isDeleted: false,
      },
      {
        ...requirements,
      },
      { new: true },
    );
    if (!postUpdate) {
      throw new BadRequestException(POST_ERROR_MESSAGES.UPDATE_POST_ERROR);
    }

    if (userMentions && Object.keys(userMentions).length) {
      const { addUserMentions, removeUserMentions } = userMentions;
      let uniAddUserMentions = [];
      let uniRemoveUserMentions = [];
      if (addUserMentions && addUserMentions.length) {
        uniAddUserMentions = _.uniqBy(addUserMentions);
        uniAddUserMentions.forEach((el) => {
          if (!mongoose.Types.ObjectId.isValid(el)) {
            throw new BadRequestException(
              USER_ERROR_MESSAGES.USER_MENTION_ID_ERROR,
            );
          }
        });
        await this.usersService.checkListUserExited(uniAddUserMentions);
      }
      if (removeUserMentions && removeUserMentions.length) {
        uniRemoveUserMentions = _.uniqBy(removeUserMentions);
        uniRemoveUserMentions.forEach((el) => {
          if (!mongoose.Types.ObjectId.isValid(el)) {
            throw new BadRequestException(
              USER_ERROR_MESSAGES.USER_MENTION_ID_ERROR,
            );
          }
        });
        await this.usersService.checkListUserExited(uniRemoveUserMentions);
      }

      const mentionParams: UpdateMentionDto = {
        addUserMentions: uniAddUserMentions,
        removeUserMentions: uniRemoveUserMentions,
        postId,
      };
      const isCreateMention = await this.mentionService.updateMention(
        mentionParams,
      );
      if (!isCreateMention) {
        await this.PostModel.findByIdAndDelete(postId);
        throw new BadRequestException(
          MENTION_ERROR_MESSAGES.CREATE_MENTION_ERROR,
        );
      }
    }

    const { updatePostNormal } = updatePostInput;
    if (updatePostNormal && !Object.keys(updatePostNormal).length) {
      throw new BadRequestException(POST_ERROR_MESSAGES.UPDATE_NORMAL_EMPTY);
    }
    if (updatePostNormal) {
      const { content, album } = updatePostNormal;
      const postNormalFound = await this.PostNormalModel.findOne({
        postId: postFound._id,
        isDeleted: false,
      });
      const albumPostFound = await this.albumServices.findOneAlbumByPostId(
        postFound._id,
      );
      if (content === '' && !albumPostFound) {
        throw new BadRequestException(
          POST_ERROR_MESSAGES.CONTENT_AND_ALBUM_IN_POST_EMPTY,
        );
      }
      let uniRemoveFile = [];
      if (album && album['removeFiles']) {
        uniRemoveFile = _.uniqBy(album['removeFiles']);
        uniRemoveFile.forEach((el) => {
          if (!mongoose.Types.ObjectId.isValid(el)) {
            throw new BadRequestException('Id in removeFile invalid.');
          }
        });
        const checkPermissionFile = await this.filesServices.findAllFile(
          uniRemoveFile,
        );
        if (checkPermissionFile.length !== uniRemoveFile.length) {
          throw new BadRequestException(POST_ERROR_MESSAGES.PERMISSION_IN_FILE);
        }
      }
      if (albumPostFound) {
        const fileFound = await this.filesServices.findFileByAlbumId(
          albumPostFound._id,
        );
        if (
          !postNormalFound.content &&
          !content &&
          album &&
          (!album['addFiles'] || !album['addFiles'].length) &&
          uniRemoveFile.length &&
          uniRemoveFile.length === fileFound.length
        ) {
          throw new BadRequestException(
            POST_ERROR_MESSAGES.CONTENT_AND_ALBUM_IN_POST_EMPTY,
          );
        }
      }
      const updateDoc = await this.PostNormalModel.findOneAndUpdate(
        {
          postId: postFound._id,
          isDeleted: false,
        },
        {
          content,
        },
      );

      if (album && (album['addFiles'] || album['removeFiles'])) {
        const { removeFiles, addFiles } = album;
        const defaultName = `POST-${postFound._id}`;
        if (addFiles && addFiles.length) {
          let albumId = null;
          if (!albumPostFound) {
            const mediaAlbumPayload: MediaAlbumPayloadDto = {
              name: defaultName,
              on: MediaAlbumType.POST,
            };
            const createMediaAlbum =
              await this.albumServices.createPostMediaAlbum(
                userId,
                mediaAlbumPayload,
                postId,
              );
            if (!createMediaAlbum) {
              throw new BadRequestException(
                MEDIA_ALBUM_ERROR_MESSAGES.CREATE_MEDIA_ALBUM_ERROR,
              );
            }
            albumId = createMediaAlbum._id;
          }
          if (!albumId) {
            albumId = albumPostFound._id;
            await this.albumServices.findByAlbumIdAndUpdate(albumId, {
              name: defaultName,
            });
          }

          const createFiles = await this.filesServices.createFilesName(
            addFiles,
          );
          if (!createFiles) {
            throw new BadRequestException(
              MEDIA_ALBUM_ERROR_MESSAGES.CREATE_FILE_ERROR,
            );
          }
          const createAlbumFileDetail =
            await this.filesServices.createAlbumFileDetails(
              albumId,
              createFiles,
            );
          if (!createAlbumFileDetail) {
            throw new BadRequestException(
              MEDIA_ALBUM_ERROR_MESSAGES.CREATE_ALBUM_FILE_DETAIL_ERROR,
            );
          }
        }
        if (removeFiles && removeFiles.length) {
          const removeFiled = await this.filesServices.deleteManyFileId(
            uniRemoveFile,
          );
          if (removeFiled.modifiedCount === 0) {
            throw new BadRequestException('Remove file failed.');
          }
        }
        const getPost = await this.getDetailPostById(postUpdate._id, userId);
        return CommonReturn({
          status: EReturnStatus.SUCCESS,
          statusCode: HttpStatus.OK,
          data: { post: getPost },
          message: POST_SUCCESS_MESSAGES.UPDATE_POST_SUCCESS,
        });
      }
    }
    const getPost = await this.getDetailPostById(postUpdate._id, userId);

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { post: getPost },
      message: POST_SUCCESS_MESSAGES.UPDATE_POST_SUCCESS,
    });
  }

  async getPostByUserId(
    userId: string,
    userParamInput: UserParamDto,
    getPostsInUserFeedDto: GetPostsInUserFeedDto,
  ) {
    const { userParamId } = userParamInput;
    const { limit, page } = getPostsInUserFeedDto;
    const vLimit =
      limit && Number(limit) && Number(limit) > 0 ? Number(limit) : 10;
    const vPage = page && Number(page) && Number(page) > 0 ? Number(page) : 1;
    const offset = (vPage - 1) * vLimit;
    const userParamFound = await this.usersService.findUserById(userParamId);
    const userFound = await this.usersService.findUserById(userId);
    if (!userParamFound || !userFound) {
      throw new BadRequestException(USER_ERROR_MESSAGES.USER_NOT_FOUND);
    }
    const postPinnedAggregate = await this.PostModel.aggregate([
      {
        $match: {
          ownerId: new mongoose.Types.ObjectId(userParamId),
          isDeleted: false,
          isPinned: true,
        },
      },
      {
        $lookup: {
          from: TOKEN_TRANSACTION_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'token',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $group: {
                _id: '$postId',
                totalToken: { $sum: '$quantityToken' },
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'ownerId',
          foreignField: '_id',
          as: 'owner',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'ownerId',
          foreignField: '_id',
          as: 'isOwner',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                _id: new mongoose.Types.ObjectId(userId),
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: POST_NORMAL_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'normal',
        },
      },
      //post share
      {
        $lookup: {
          from: POST_SHARE_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'shared',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: POST_MODEL,
                localField: 'refPostId',
                foreignField: '_id',
                as: 'refPost',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'ownerId',
                      foreignField: '_id',
                      as: 'owner',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  //normal
                  {
                    $lookup: {
                      from: POST_NORMAL_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'normal',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  //mention
                  {
                    $lookup: {
                      from: MENTION_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'mentions',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: USER_MODEL,
                            localField: 'userId',
                            foreignField: '_id',
                            as: 'userDetail',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                            ],
                          },
                        },
                        { $unwind: '$userDetail' },
                      ],
                    },
                  },
                  {
                    $lookup: {
                      from: ALBUM_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'albums',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: ALBUM_FILE_DETAIL,
                            localField: '_id',
                            foreignField: 'albumId',
                            as: 'albumFileDetails',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                              {
                                $lookup: {
                                  from: FILES_MODEL,
                                  localField: 'fileId',
                                  foreignField: '_id',
                                  as: 'file',
                                  pipeline: [{ $match: { isDeleted: false } }],
                                },
                              },
                              {
                                $unwind: {
                                  path: '$file',
                                  preserveNullAndEmptyArrays: true,
                                },
                              },
                            ],
                          },
                        },
                      ],
                    },
                  },
                  //unwind
                  {
                    $unwind: {
                      path: '$normal',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $unwind: {
                      path: '$owner',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $unwind: {
                      path: '$albums',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $project: {
                      on: 1,
                      ownerId: 1,
                      communityId: 1,
                      type: 1,
                      privacy: 1,
                      owner: 1,
                      tags: 1,
                      isPinned: 1,
                      mentions: 1,
                      albums: {
                        $cond: {
                          if: '$albums',
                          then: '$albums',
                          else: null,
                        },
                      },
                      // reactions: 1,
                      isUpdated: 1,
                      isDeleted: 1,
                      createdAt: 1,
                      updatedAt: 1,
                      normal: {
                        $cond: {
                          if: '$normal',
                          then: '$normal',
                          else: null,
                        },
                      },
                    },
                  },
                ],
              },
            },
            {
              $unwind: {
                path: '$refPost',
                preserveNullAndEmptyArrays: true,
              },
            },
          ],
        },
      },
      //originPost
      {
        $lookup: {
          from: POST_MODEL,
          localField: 'originPostId',
          foreignField: '_id',
          as: 'originPost',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'ownerId',
                foreignField: '_id',
                as: 'owner',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            //normal
            {
              $lookup: {
                from: POST_NORMAL_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'normal',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            //mention
            {
              $lookup: {
                from: MENTION_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'mentions',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'userId',
                      foreignField: '_id',
                      as: 'userDetail',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  { $unwind: '$userDetail' },
                ],
              },
            },
            {
              $lookup: {
                from: ALBUM_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'albums',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: ALBUM_FILE_DETAIL,
                      localField: '_id',
                      foreignField: 'albumId',
                      as: 'albumFileDetails',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: FILES_MODEL,
                            localField: 'fileId',
                            foreignField: '_id',
                            as: 'file',
                            pipeline: [{ $match: { isDeleted: false } }],
                          },
                        },
                        {
                          $unwind: {
                            path: '$file',
                            preserveNullAndEmptyArrays: true,
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
            //unwind
            {
              $unwind: {
                path: '$normal',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$owner',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$poster',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$albums',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                on: 1,
                ownerId: 1,
                communityId: 1,
                type: 1,
                privacy: 1,
                owner: 1,
                tags: 1,
                isPinned: 1,
                mentions: 1,
                albums: {
                  $cond: {
                    if: '$albums',
                    then: '$albums',
                    else: null,
                  },
                },
                // reactions: 1,
                isUpdated: 1,
                isDeleted: 1,
                createdAt: 1,
                updatedAt: 1,
                normal: {
                  $cond: {
                    if: '$normal',
                    then: '$normal',
                    else: null,
                  },
                },
                poster: {
                  $cond: {
                    if: '$poster',
                    then: '$poster',
                    else: null,
                  },
                },
              },
            },
          ],
        },
      },
      //mention
      {
        $lookup: {
          from: MENTION_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'mentions',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'userId',
                foreignField: '_id',
                as: 'userDetail',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            { $unwind: '$userDetail' },
          ],
        },
      },
      {
        $lookup: {
          from: COMMENT_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'comments',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: REACTION_MODEL,
                localField: '_id',
                foreignField: 'commentId',
                as: 'reactions',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'ownerId',
                      foreignField: '_id',
                      as: 'owner',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $project: {
                            fullName: 1,
                            shortName: 1,
                            lastName: 1,
                            firstName: 1,
                            email: 1,
                            gender: 1,
                            avatar: 1,
                          },
                        },
                      ],
                    },
                  },
                  {
                    $unwind: '$owner',
                  },

                  {
                    $group: {
                      _id: '$type',
                      documents: { $push: '$$ROOT' },
                      count: { $sum: 1 },
                    },
                  },
                  {
                    $sort: {
                      count: -1,
                    },
                  },
                ],
              },
            },
            {
              $addFields: {
                countReaction: {
                  $size: '$reactions',
                },
              },
            },
            { $sort: { countReaction: -1 } },
            { $limit: 1 },
          ],
        },
      },
      //count share
      {
        $lookup: {
          from: POST_SHARE_MODEL,
          localField: '_id',
          foreignField: 'refPostId',
          as: 'sharedPost',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      //reaction
      {
        $lookup: {
          from: REACTION_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'reactions',
          pipeline: [{ $match: { isDeleted: false, on: ReactionOn.POST } }],
        },
      },
      //isReaction
      {
        $lookup: {
          from: REACTION_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'isReactions',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                on: ReactionOn.POST,
                ownerId: userId,
              },
            },
          ],
        },
      },
      //countComments
      {
        $lookup: {
          from: COMMENT_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'cComments',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      //album
      {
        $lookup: {
          from: ALBUM_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'albums',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: ALBUM_FILE_DETAIL,
                localField: '_id',
                foreignField: 'albumId',
                as: 'albumFileDetails',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: FILES_MODEL,
                      localField: 'fileId',
                      foreignField: '_id',
                      as: 'file',
                      pipeline: [{ $match: { isDeleted: false } }],
                    },
                  },
                  {
                    $unwind: {
                      path: '$file',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                ],
              },
            },
          ],
        },
      },
      {
        $unwind: {
          path: '$isReactions',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$token',
          preserveNullAndEmptyArrays: true,
        },
      },
      //addfields
      {
        $addFields: {
          countReaction: { $size: '$reactions' },
        },
      },
      {
        $addFields: {
          countShared: { $size: '$sharedPost' },
        },
      },
      {
        $addFields: {
          countComment: { $size: '$cComments' },
        },
      },
      {
        $unwind: {
          path: '$owner',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$isOwner',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$normal',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$originPost',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$shared',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$albums',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          totalToken: {
            $cond: {
              if: '$token',
              then: '$token.totalToken',
              else: 0,
            },
          },
        },
      },
      //project
      {
        $project: {
          on: 1,
          ownerId: 1,
          communityId: 1,
          totalToken: 1,
          type: 1,
          privacy: 1,
          owner: 1,
          tags: 1,
          mentions: 1,
          comments: 1,
          countShared: 1,
          countComment: 1,
          countReaction: 1,
          // Cảm xúc của người đang xem (OK, LOVE_IT, U_FUNNY, WOW, SAD, NOT_OK) hoặc null
          myReaction: { $ifNull: ['$isReactions.type', null] },
          // Số lượng từng loại cảm xúc để hiển thị biểu tượng nổi bật
          reactionStats: {
            $arrayToObject: {
              $map: {
                input: Object.values(ReactionTypes),
                as: 't',
                in: {
                  k: '$$t',
                  v: {
                    $size: {
                      $filter: {
                        input: { $ifNull: ['$reactions', []] },
                        as: 'r',
                        cond: { $eq: ['$$r.type', '$$t'] },
                      },
                    },
                  },
                },
              },
            },
          },
          isReactions: {
            $cond: {
              if: '$isReactions',
              then: '$isReactions',
              else: null,
            },
          },
          isOwner: {
            $cond: {
              if: '$isOwner',
              then: true,
              else: false,
            },
          },
          isPinned: 1,
          albums: {
            $cond: {
              if: '$albums',
              then: '$albums',
              else: null,
            },
          },
          originPostId: 1,
          originPost: {
            $cond: {
              if: '$originPost',
              then: '$originPost',
              else: null,
            },
          },
          isDeleted: 1,
          isUpdated: 1,
          createdAt: 1,
          updatedAt: 1,
          normal: {
            $cond: {
              if: '$normal',
              then: '$normal',
              else: null,
            },
          },
          shared: {
            $cond: {
              if: '$shared',
              then: '$shared',
              else: null,
            },
          },
        },
      },
    ]);
    let postPinned = null;
    if (postPinnedAggregate && postPinnedAggregate.length) {
      postPinned = postPinnedAggregate[0];
    }
    const query: Record<string, any> = {};
    query.isDeleted = false;
    query.ownerId = new mongoose.Types.ObjectId(userParamId);
    if (postPinned) {
      query._id = { $ne: new mongoose.Types.ObjectId(postPinned._id) };
    }
    if (userId.toString() !== userParamId.toString()) {
      const isCheckBlocked =
        await this.userRelationshipService.checkFriendBlocked({
          userId1: userId,
          userId2: userParamId,
        });
      if (isCheckBlocked) {
        throw new BadRequestException(USER_ERROR_MESSAGES.USER_BLOCKED);
      }
      const isCheckBeFriend = await this.userRelationshipService.checkBeFriend({
        userId1: userId,
        userId2: userParamId,
      });
      if (isCheckBeFriend) {
        query['$and'] = [
          {
            $or: [
              { privacy: { $eq: PostPrivacies.PUBLIC } },
              { privacy: { $eq: PostPrivacies.FRIENDS } },
            ],
          },
          {
            privacy: { $ne: PostPrivacies.GROUP },
          },
        ];
      } else {
        query.privacy = PostPrivacies.PUBLIC;
      }
    } else {
      query.privacy = { $ne: PostPrivacies.GROUP };
    }

    const [{ posts, totalCount }] = await this.PostModel.aggregate([
      {
        $facet: {
          totalCount: [
            {
              $match: query,
            },
            {
              $count: 'totalCount',
            },
          ],
          posts: [
            {
              $match: query,
            },
            {
              $sort: { createdAt: -1 },
            },
            {
              $skip: offset,
            },
            {
              $limit: vLimit,
            },
            {
              $lookup: {
                from: TOKEN_TRANSACTION_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'token',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $group: {
                      _id: '$postId',
                      totalToken: { $sum: '$quantityToken' },
                    },
                  },
                ],
              },
            },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'ownerId',
                foreignField: '_id',
                as: 'owner',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'ownerId',
                foreignField: '_id',
                as: 'isOwner',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                      _id: new mongoose.Types.ObjectId(userId),
                    },
                  },
                ],
              },
            },
            {
              $lookup: {
                from: POST_NORMAL_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'normal',
              },
            },
            //post share
            {
              $lookup: {
                from: POST_SHARE_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'shared',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: POST_MODEL,
                      localField: 'refPostId',
                      foreignField: '_id',
                      as: 'refPost',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: USER_MODEL,
                            localField: 'ownerId',
                            foreignField: '_id',
                            as: 'owner',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                            ],
                          },
                        },
                        //normal
                        {
                          $lookup: {
                            from: POST_NORMAL_MODEL,
                            localField: '_id',
                            foreignField: 'postId',
                            as: 'normal',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                            ],
                          },
                        },
                        //mention
                        {
                          $lookup: {
                            from: MENTION_MODEL,
                            localField: '_id',
                            foreignField: 'postId',
                            as: 'mentions',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                              {
                                $lookup: {
                                  from: USER_MODEL,
                                  localField: 'userId',
                                  foreignField: '_id',
                                  as: 'userDetail',
                                  pipeline: [
                                    {
                                      $match: {
                                        isDeleted: false,
                                      },
                                    },
                                  ],
                                },
                              },
                              { $unwind: '$userDetail' },
                            ],
                          },
                        },
                        {
                          $lookup: {
                            from: ALBUM_MODEL,
                            localField: '_id',
                            foreignField: 'postId',
                            as: 'albums',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                              {
                                $lookup: {
                                  from: ALBUM_FILE_DETAIL,
                                  localField: '_id',
                                  foreignField: 'albumId',
                                  as: 'albumFileDetails',
                                  pipeline: [
                                    {
                                      $match: {
                                        isDeleted: false,
                                      },
                                    },
                                    {
                                      $lookup: {
                                        from: FILES_MODEL,
                                        localField: 'fileId',
                                        foreignField: '_id',
                                        as: 'file',
                                        pipeline: [
                                          { $match: { isDeleted: false } },
                                        ],
                                      },
                                    },
                                    {
                                      $unwind: {
                                        path: '$file',
                                        preserveNullAndEmptyArrays: true,
                                      },
                                    },
                                  ],
                                },
                              },
                            ],
                          },
                        },
                        //unwind
                        {
                          $unwind: {
                            path: '$normal',
                            preserveNullAndEmptyArrays: true,
                          },
                        },
                        {
                          $unwind: {
                            path: '$owner',
                            preserveNullAndEmptyArrays: true,
                          },
                        },
                        {
                          $unwind: {
                            path: '$albums',
                            preserveNullAndEmptyArrays: true,
                          },
                        },
                        {
                          $project: {
                            on: 1,
                            ownerId: 1,
                            communityId: 1,
                            type: 1,
                            privacy: 1,
                            owner: 1,
                            tags: 1,
                            isPinned: 1,
                            mentions: 1,
                            albums: {
                              $cond: {
                                if: '$albums',
                                then: '$albums',
                                else: null,
                              },
                            },
                            // reactions: 1,
                            isUpdated: 1,
                            isDeleted: 1,
                            createdAt: 1,
                            updatedAt: 1,
                            normal: {
                              $cond: {
                                if: '$normal',
                                then: '$normal',
                                else: null,
                              },
                            },
                          },
                        },
                      ],
                    },
                  },
                  {
                    $unwind: {
                      path: '$refPost',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                ],
              },
            },
            //originPost
            {
              $lookup: {
                from: POST_MODEL,
                localField: 'originPostId',
                foreignField: '_id',
                as: 'originPost',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'ownerId',
                      foreignField: '_id',
                      as: 'owner',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  //normal
                  {
                    $lookup: {
                      from: POST_NORMAL_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'normal',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  //mention
                  {
                    $lookup: {
                      from: MENTION_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'mentions',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: USER_MODEL,
                            localField: 'userId',
                            foreignField: '_id',
                            as: 'userDetail',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                            ],
                          },
                        },
                        { $unwind: '$userDetail' },
                      ],
                    },
                  },
                  {
                    $lookup: {
                      from: ALBUM_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'albums',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: ALBUM_FILE_DETAIL,
                            localField: '_id',
                            foreignField: 'albumId',
                            as: 'albumFileDetails',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                              {
                                $lookup: {
                                  from: FILES_MODEL,
                                  localField: 'fileId',
                                  foreignField: '_id',
                                  as: 'file',
                                  pipeline: [{ $match: { isDeleted: false } }],
                                },
                              },
                              {
                                $unwind: {
                                  path: '$file',
                                  preserveNullAndEmptyArrays: true,
                                },
                              },
                            ],
                          },
                        },
                      ],
                    },
                  },
                  //unwind
                  {
                    $unwind: {
                      path: '$normal',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $unwind: {
                      path: '$owner',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $unwind: {
                      path: '$poster',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $unwind: {
                      path: '$albums',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $project: {
                      on: 1,
                      ownerId: 1,
                      communityId: 1,
                      type: 1,
                      privacy: 1,
                      owner: 1,
                      tags: 1,
                      isPinned: 1,
                      mentions: 1,
                      albums: {
                        $cond: {
                          if: '$albums',
                          then: '$albums',
                          else: null,
                        },
                      },
                      // reactions: 1,
                      isUpdated: 1,
                      isDeleted: 1,
                      createdAt: 1,
                      updatedAt: 1,
                      normal: {
                        $cond: {
                          if: '$normal',
                          then: '$normal',
                          else: null,
                        },
                      },
                      poster: {
                        $cond: {
                          if: '$poster',
                          then: '$poster',
                          else: null,
                        },
                      },
                    },
                  },
                ],
              },
            },
            //mention
            {
              $lookup: {
                from: MENTION_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'mentions',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'userId',
                      foreignField: '_id',
                      as: 'userDetail',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  { $unwind: '$userDetail' },
                ],
              },
            },
            //comment
            {
              $lookup: {
                from: COMMENT_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'comments',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                      parentId: null,
                    },
                  },
                  {
                    $lookup: {
                      from: REACTION_MODEL,
                      localField: '_id',
                      foreignField: 'commentId',
                      as: 'reactions',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: USER_MODEL,
                            localField: 'ownerId',
                            foreignField: '_id',
                            as: 'owner',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                              {
                                $project: {
                                  fullName: 1,
                                  shortName: 1,
                                  lastName: 1,
                                  firstName: 1,
                                  email: 1,
                                  gender: 1,
                                  avatar: 1,
                                },
                              },
                            ],
                          },
                        },
                        {
                          $unwind: '$owner',
                        },

                        {
                          $group: {
                            _id: '$type',
                            documents: { $push: '$$ROOT' },
                            count: { $sum: 1 },
                          },
                        },
                        {
                          $sort: {
                            count: -1,
                          },
                        },
                      ],
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'ownerId',
                      foreignField: '_id',
                      as: 'owner',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'ownerId',
                      foreignField: '_id',
                      as: 'checkIsOwner',
                      pipeline: [
                        {
                          $match: {
                            _id: new mongoose.Types.ObjectId(userId),
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  {
                    $lookup: {
                      from: REACTION_MODEL,
                      localField: '_id',
                      foreignField: 'commentId',
                      as: 'isReaction',
                      pipeline: [
                        {
                          $match: {
                            ownerId: new mongoose.Types.ObjectId(userId),
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  {
                    $lookup: {
                      from: REACTION_MODEL,
                      localField: '_id',
                      foreignField: 'commentId',
                      as: 'countTotalReaction',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        { $count: 'count' },
                      ],
                    },
                  },
                  {
                    $unwind: {
                      path: '$isReaction',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $addFields: {
                      isReaction: {
                        $cond: {
                          if: '$isReaction',
                          then: true,
                          else: false,
                        },
                      },
                    },
                  },
                  {
                    $unwind: {
                      path: '$checkIsOwner',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $addFields: {
                      isOwner: {
                        $cond: {
                          if: '$checkIsOwner',
                          then: true,
                          else: false,
                        },
                      },
                    },
                  },
                  {
                    $unwind: {
                      path: '$countTotalReaction',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $addFields: {
                      countReaction: {
                        $cond: {
                          if: '$countTotalReaction',
                          then: '$countTotalReaction.count',
                          else: 0,
                        },
                      },
                    },
                  },
                  {
                    $unwind: {
                      path: '$owner',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  // {
                  //   $addFields: {
                  //     countReaction: {
                  //       $size: '$reactions',
                  //     },
                  //   },
                  // },
                  { $sort: { countReaction: -1, createdAt: -1 } },
                  { $limit: 1 },
                  {
                    $project: {
                      countTotalReaction: 0,
                    },
                  },
                ],
              },
            },
            //count share
            {
              $lookup: {
                from: POST_SHARE_MODEL,
                localField: '_id',
                foreignField: 'refPostId',
                as: 'sharedPost',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            //reaction
            {
              $lookup: {
                from: REACTION_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'reactions',
                pipeline: [
                  { $match: { isDeleted: false, on: ReactionOn.POST } },
                ],
              },
            },
            //isReaction
            {
              $lookup: {
                from: REACTION_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'isReactions',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                      on: ReactionOn.POST,
                      ownerId: new mongoose.Types.ObjectId(userId),
                    },
                  },
                ],
              },
            },
            //countComments
            {
              $lookup: {
                from: COMMENT_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'cComments',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            //album
            {
              $lookup: {
                from: ALBUM_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'albums',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: ALBUM_FILE_DETAIL,
                      localField: '_id',
                      foreignField: 'albumId',
                      as: 'albumFileDetails',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: FILES_MODEL,
                            localField: 'fileId',
                            foreignField: '_id',
                            as: 'file',
                            pipeline: [{ $match: { isDeleted: false } }],
                          },
                        },
                        {
                          $unwind: {
                            path: '$file',
                            preserveNullAndEmptyArrays: true,
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
            {
              $unwind: {
                path: '$isReactions',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$token',
                preserveNullAndEmptyArrays: true,
              },
            },
            //addfields
            {
              $addFields: {
                countReaction: { $size: '$reactions' },
              },
            },
            {
              $addFields: {
                countShared: { $size: '$sharedPost' },
              },
            },
            {
              $addFields: {
                countComment: { $size: '$cComments' },
              },
            },
            {
              $unwind: {
                path: '$owner',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$isOwner',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$normal',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$originPost',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$shared',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$albums',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $addFields: {
                totalToken: {
                  $cond: {
                    if: '$token',
                    then: '$token.totalToken',
                    else: 0,
                  },
                },
              },
            },
            //project
            {
              $project: {
                on: 1,
                ownerId: 1,
                communityId: 1,
                totalToken: 1,
                type: 1,
                privacy: 1,
                owner: 1,
                tags: 1,
                mentions: 1,
                comments: 1,
                countShared: 1,
                countComment: 1,
                countReaction: 1,
                // Cảm xúc của người đang xem (OK, LOVE_IT, U_FUNNY, WOW, SAD, NOT_OK) hoặc null
                myReaction: { $ifNull: ['$isReactions.type', null] },
                // Số lượng từng loại cảm xúc để hiển thị biểu tượng nổi bật
                reactionStats: {
                  $arrayToObject: {
                    $map: {
                      input: Object.values(ReactionTypes),
                      as: 't',
                      in: {
                        k: '$$t',
                        v: {
                          $size: {
                            $filter: {
                              input: { $ifNull: ['$reactions', []] },
                              as: 'r',
                              cond: { $eq: ['$$r.type', '$$t'] },
                            },
                          },
                        },
                      },
                    },
                  },
                },
                isReactions: {
                  $cond: {
                    if: '$isReactions',
                    then: true,
                    else: false,
                  },
                },
                isOwner: {
                  $cond: {
                    if: '$isOwner',
                    then: true,
                    else: false,
                  },
                },
                isPinned: 1,
                albums: {
                  $cond: {
                    if: '$albums',
                    then: '$albums',
                    else: null,
                  },
                },
                originPostId: 1,
                originPost: {
                  $cond: {
                    if: '$originPost',
                    then: '$originPost',
                    else: null,
                  },
                },
                isDeleted: 1,
                isUpdated: 1,
                createdAt: 1,
                updatedAt: 1,
                normal: {
                  $cond: {
                    if: '$normal',
                    then: '$normal',
                    else: null,
                  },
                },
                shared: {
                  $cond: {
                    if: '$shared',
                    then: '$shared',
                    else: null,
                  },
                },
              },
            },
          ],
        },
      },
    ]);
    const result = [];
    if (postPinned && vPage === 1) {
      result.push(postPinned, ...posts);
    } else {
      result.push(...posts);
    }
    const pageDetail = paginating(totalCount, vPage, vLimit);

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { pageDetail, posts: result },
      message: POST_SUCCESS_MESSAGES.GET_POSTS_BY_ID_SUCCESS,
    });
  }

  async getDetailPostById(postId: string, userId: string) {
    const userIdMongo = userId ? new mongoose.Types.ObjectId(userId) : userId;
    const post = await this.PostModel.aggregate([
      {
        $match: {
          isDeleted: false,
          _id: new mongoose.Types.ObjectId(postId),
        },
      },
      //token
      {
        $lookup: {
          from: TOKEN_TRANSACTION_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'token',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $group: {
                _id: '$postId',
                totalToken: { $sum: '$quantityToken' },
              },
            },
          ],
        },
      },
      //user
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'ownerId',
          foreignField: '_id',
          as: 'owner',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'ownerId',
          foreignField: '_id',
          as: 'isOwner',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                _id: new mongoose.Types.ObjectId(userId),
              },
            },
          ],
        },
      },
      //post share
      {
        $lookup: {
          from: POST_SHARE_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'shared',
          pipeline: [
            {
              $lookup: {
                from: POST_MODEL,
                localField: 'refPostId',
                foreignField: '_id',
                as: 'refPost',
                pipeline: [
                  { $match: { isDeleted: false } },
                  //user
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'ownerId',
                      foreignField: '_id',
                      as: 'owner',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  //normal
                  {
                    $lookup: {
                      from: POST_NORMAL_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'normal',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  //mention
                  {
                    $lookup: {
                      from: MENTION_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'mentions',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: USER_MODEL,
                            localField: 'userId',
                            foreignField: '_id',
                            as: 'userDetail',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                            ],
                          },
                        },
                        { $unwind: '$userDetail' },
                      ],
                    },
                  },
                  //album
                  {
                    $lookup: {
                      from: ALBUM_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'albums',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: ALBUM_FILE_DETAIL,
                            localField: '_id',
                            foreignField: 'albumId',
                            as: 'albumFileDetails',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                              {
                                $lookup: {
                                  from: FILES_MODEL,
                                  localField: 'fileId',
                                  foreignField: '_id',
                                  as: 'file',
                                  pipeline: [{ $match: { isDeleted: false } }],
                                },
                              },
                              {
                                $unwind: {
                                  path: '$file',
                                  preserveNullAndEmptyArrays: true,
                                },
                              },
                              // {
                              //   $addFields: {
                              //     type: '$file.type',
                              //   },
                              // },
                              // {
                              //   $group: {
                              //     _id: '$type',
                              //     files: { $push: { url: '$file.url' } },
                              //   },
                              // },
                            ],
                          },
                        },
                      ],
                    },
                  },
                  //unwind
                  {
                    $unwind: {
                      path: '$normal',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $unwind: {
                      path: '$owner',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $unwind: {
                      path: '$albums',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $project: {
                      on: 1,
                      ownerId: 1,
                      communityId: 1,
                      type: 1,
                      privacy: 1,
                      owner: 1,
                      mention: 1,
                      tags: 1,
                      isPinned: 1,
                      albums: {
                        $cond: {
                          if: '$albums',
                          then: '$albums',
                          else: null,
                        },
                      },
                      // reactions: 1,
                      isUpdated: 1,
                      isDeleted: 1,
                      createdAt: 1,
                      updatedAt: 1,
                      normal: {
                        $cond: {
                          if: '$normal',
                          then: '$normal',
                          else: null,
                        },
                      },
                    },
                  },
                ],
              },
            },
            { $unwind: '$refPost' },
          ],
        },
      },
      //originPost
      {
        $lookup: {
          from: POST_MODEL,
          localField: 'originPostId',
          foreignField: '_id',
          as: 'originPost',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'ownerId',
                foreignField: '_id',
                as: 'owner',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            //normal
            {
              $lookup: {
                from: POST_NORMAL_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'normal',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            //mention
            {
              $lookup: {
                from: MENTION_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'mentions',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'userId',
                      foreignField: '_id',
                      as: 'userDetail',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  { $unwind: '$userDetail' },
                ],
              },
            },
            {
              $lookup: {
                from: ALBUM_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'albums',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: ALBUM_FILE_DETAIL,
                      localField: '_id',
                      foreignField: 'albumId',
                      as: 'albumFileDetails',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: FILES_MODEL,
                            localField: 'fileId',
                            foreignField: '_id',
                            as: 'file',
                            pipeline: [{ $match: { isDeleted: false } }],
                          },
                        },
                        {
                          $unwind: {
                            path: '$file',
                            preserveNullAndEmptyArrays: true,
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
            //unwind
            {
              $unwind: {
                path: '$normal',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$owner',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$poster',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$albums',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                on: 1,
                ownerId: 1,
                communityId: 1,
                type: 1,
                privacy: 1,
                owner: 1,
                tags: 1,
                isPinned: 1,
                mentions: 1,
                albums: {
                  $cond: {
                    if: '$albums',
                    then: '$albums',
                    else: null,
                  },
                },
                // reactions: 1,
                isUpdated: 1,
                isDeleted: 1,
                createdAt: 1,
                updatedAt: 1,
                normal: {
                  $cond: {
                    if: '$normal',
                    then: '$normal',
                    else: null,
                  },
                },
                poster: {
                  $cond: {
                    if: '$poster',
                    then: '$poster',
                    else: null,
                  },
                },
              },
            },
          ],
        },
      },
      //normal
      {
        $lookup: {
          from: POST_NORMAL_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'normal',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      //mention
      {
        $lookup: {
          from: MENTION_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'mentions',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'userId',
                foreignField: '_id',
                as: 'userDetail',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            { $unwind: '$userDetail' },
          ],
        },
      },
      //comment
      {
        $lookup: {
          from: COMMENT_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'comments',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: REACTION_MODEL,
                localField: '_id',
                foreignField: 'commentId',
                as: 'reactions',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'ownerId',
                      foreignField: '_id',
                      as: 'owner',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $project: {
                            fullName: 1,
                            shortName: 1,
                            lastName: 1,
                            firstName: 1,
                            email: 1,
                            gender: 1,
                            avatar: 1,
                          },
                        },
                      ],
                    },
                  },
                  {
                    $unwind: '$owner',
                  },

                  {
                    $group: {
                      _id: '$type',
                      documents: { $push: '$$ROOT' },
                      count: { $sum: 1 },
                    },
                  },
                  {
                    $sort: {
                      count: -1,
                    },
                  },
                ],
              },
            },
            {
              $addFields: {
                countReaction: {
                  $size: '$reactions',
                },
              },
            },
            { $sort: { countReaction: -1 } },
            { $limit: 1 },
          ],
        },
      },
      //count comment
      {
        $lookup: {
          from: COMMENT_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'cComments',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      // share
      {
        $lookup: {
          from: POST_SHARE_MODEL,
          localField: '_id',
          foreignField: 'refPostId',
          as: 'sharedPost',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      //album
      {
        $lookup: {
          from: ALBUM_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'albums',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: ALBUM_FILE_DETAIL,
                localField: '_id',
                foreignField: 'albumId',
                as: 'albumFileDetails',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: FILES_MODEL,
                      localField: 'fileId',
                      foreignField: '_id',
                      as: 'file',
                      pipeline: [{ $match: { isDeleted: false } }],
                    },
                  },
                  {
                    $unwind: {
                      path: '$file',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  // {
                  //   $addFields: {
                  //     type: '$file.type',
                  //   },
                  // },
                  // {
                  //   $group: {
                  //     _id: '$type',
                  //     files: { $push: { url: '$file.url' } },
                  //   },
                  // },
                ],
              },
            },
          ],
        },
      },
      //unwind
      {
        $unwind: {
          path: '$normal',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$token',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$owner',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$isOwner',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$shared',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$originPost',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$albums',
          preserveNullAndEmptyArrays: true,
        },
      },
      //reaction
      {
        $lookup: {
          from: REACTION_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'reactions',
          pipeline: [{ $match: { isDeleted: false, on: ReactionOn.POST } }],
        },
      },
      //isReaction
      {
        $lookup: {
          from: REACTION_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'isReactions',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                on: ReactionOn.POST,
                ownerId: new mongoose.Types.ObjectId(userIdMongo),
              },
            },
          ],
        },
      },
      {
        $unwind: {
          path: '$isReactions',
          preserveNullAndEmptyArrays: true,
        },
      },
      // addfield
      {
        $addFields: {
          countReaction: { $size: '$reactions' },
        },
      },
      {
        $addFields: {
          countComment: { $size: '$cComments' },
        },
      },
      {
        $addFields: {
          countShared: { $size: '$sharedPost' },
        },
      },
      {
        $addFields: {
          totalToken: {
            $cond: {
              if: '$token',
              then: '$token.totalToken',
              else: 0,
            },
          },
        },
      },
      //project
      {
        $project: {
          on: 1,
          ownerId: 1,
          communityId: 1,
          type: 1,
          privacy: 1,
          owner: 1,
          tags: 1,
          mentions: 1,
          isPinned: 1,
          originPostId: 1,
          isReactions: {
            $cond: {
              if: '$isReactions',
              then: true,
              else: false,
            },
          },
          originPost: {
            $cond: {
              if: '$originPost',
              then: '$originPost',
              else: null,
            },
          },
          albums: {
            $cond: {
              if: '$albums',
              then: '$albums',
              else: null,
            },
          },
          // token: 1,
          totalToken: 1,
          isUpdated: 1,
          isDeleted: 1,
          createdAt: 1,
          updatedAt: 1,
          countShared: 1,
          countComment: 1,
          comments: 1,
          countReaction: 1,
          // Cảm xúc của người đang xem (OK, LOVE_IT, U_FUNNY, WOW, SAD, NOT_OK) hoặc null
          myReaction: { $ifNull: ['$isReactions.type', null] },
          // Số lượng từng loại cảm xúc để hiển thị biểu tượng nổi bật
          reactionStats: {
            $arrayToObject: {
              $map: {
                input: Object.values(ReactionTypes),
                as: 't',
                in: {
                  k: '$$t',
                  v: {
                    $size: {
                      $filter: {
                        input: { $ifNull: ['$reactions', []] },
                        as: 'r',
                        cond: { $eq: ['$$r.type', '$$t'] },
                      },
                    },
                  },
                },
              },
            },
          },
          isOwner: {
            $cond: {
              if: '$isOwner',
              then: true,
              else: false,
            },
          },
          normal: {
            $cond: {
              if: '$normal',
              then: '$normal',
              else: null,
            },
          },
          shared: {
            $cond: {
              if: '$shared',
              then: '$shared',
              else: null,
            },
          },
        },
      },
    ]);
    let result = {};
    if (post && post.length) {
      result = post[0];
    }
    return result;
  }

  async getDetailPostDeletedReportById(postId: string, userId: string) {
    const userIdMongo = userId ? new mongoose.Types.ObjectId(userId) : userId;
    const post = await this.PostModel.aggregate([
      {
        $match: {
          // isDeleted: false,
          _id: new mongoose.Types.ObjectId(postId),
        },
      },
      //token
      {
        $lookup: {
          from: TOKEN_TRANSACTION_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'token',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $group: {
                _id: '$postId',
                totalToken: { $sum: '$quantityToken' },
              },
            },
          ],
        },
      },
      //user
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'ownerId',
          foreignField: '_id',
          as: 'owner',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'ownerId',
          foreignField: '_id',
          as: 'isOwner',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                _id: new mongoose.Types.ObjectId(userId),
              },
            },
          ],
        },
      },
      //post share
      {
        $lookup: {
          from: POST_SHARE_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'shared',
          pipeline: [
            {
              $lookup: {
                from: POST_MODEL,
                localField: 'refPostId',
                foreignField: '_id',
                as: 'refPost',
                pipeline: [
                  { $match: { isDeleted: false } },
                  //user
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'ownerId',
                      foreignField: '_id',
                      as: 'owner',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  //normal
                  {
                    $lookup: {
                      from: POST_NORMAL_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'normal',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  //mention
                  {
                    $lookup: {
                      from: MENTION_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'mentions',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: USER_MODEL,
                            localField: 'userId',
                            foreignField: '_id',
                            as: 'userDetail',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                            ],
                          },
                        },
                        { $unwind: '$userDetail' },
                      ],
                    },
                  },
                  //album
                  {
                    $lookup: {
                      from: ALBUM_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'albums',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: ALBUM_FILE_DETAIL,
                            localField: '_id',
                            foreignField: 'albumId',
                            as: 'albumFileDetails',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                              {
                                $lookup: {
                                  from: FILES_MODEL,
                                  localField: 'fileId',
                                  foreignField: '_id',
                                  as: 'file',
                                  pipeline: [{ $match: { isDeleted: false } }],
                                },
                              },
                              {
                                $unwind: {
                                  path: '$file',
                                  preserveNullAndEmptyArrays: true,
                                },
                              },
                              // {
                              //   $addFields: {
                              //     type: '$file.type',
                              //   },
                              // },
                              // {
                              //   $group: {
                              //     _id: '$type',
                              //     files: { $push: { url: '$file.url' } },
                              //   },
                              // },
                            ],
                          },
                        },
                      ],
                    },
                  },
                  //unwind
                  {
                    $unwind: {
                      path: '$normal',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $unwind: {
                      path: '$owner',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $unwind: {
                      path: '$albums',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $project: {
                      on: 1,
                      ownerId: 1,
                      communityId: 1,
                      type: 1,
                      privacy: 1,
                      owner: 1,
                      mention: 1,
                      tags: 1,
                      isPinned: 1,
                      albums: {
                        $cond: {
                          if: '$albums',
                          then: '$albums',
                          else: null,
                        },
                      },
                      // reactions: 1,
                      isUpdated: 1,
                      isDeleted: 1,
                      createdAt: 1,
                      updatedAt: 1,
                      normal: {
                        $cond: {
                          if: '$normal',
                          then: '$normal',
                          else: null,
                        },
                      },
                    },
                  },
                ],
              },
            },
            { $unwind: '$refPost' },
          ],
        },
      },
      //originPost
      {
        $lookup: {
          from: POST_MODEL,
          localField: 'originPostId',
          foreignField: '_id',
          as: 'originPost',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'ownerId',
                foreignField: '_id',
                as: 'owner',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            //normal
            {
              $lookup: {
                from: POST_NORMAL_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'normal',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            //mention
            {
              $lookup: {
                from: MENTION_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'mentions',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'userId',
                      foreignField: '_id',
                      as: 'userDetail',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  { $unwind: '$userDetail' },
                ],
              },
            },
            {
              $lookup: {
                from: ALBUM_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'albums',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: ALBUM_FILE_DETAIL,
                      localField: '_id',
                      foreignField: 'albumId',
                      as: 'albumFileDetails',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: FILES_MODEL,
                            localField: 'fileId',
                            foreignField: '_id',
                            as: 'file',
                            pipeline: [{ $match: { isDeleted: false } }],
                          },
                        },
                        {
                          $unwind: {
                            path: '$file',
                            preserveNullAndEmptyArrays: true,
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
            //unwind
            {
              $unwind: {
                path: '$normal',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$owner',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$poster',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$albums',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                on: 1,
                ownerId: 1,
                communityId: 1,
                type: 1,
                privacy: 1,
                owner: 1,
                tags: 1,
                isPinned: 1,
                mentions: 1,
                albums: {
                  $cond: {
                    if: '$albums',
                    then: '$albums',
                    else: null,
                  },
                },
                // reactions: 1,
                isUpdated: 1,
                isDeleted: 1,
                createdAt: 1,
                updatedAt: 1,
                normal: {
                  $cond: {
                    if: '$normal',
                    then: '$normal',
                    else: null,
                  },
                },
                poster: {
                  $cond: {
                    if: '$poster',
                    then: '$poster',
                    else: null,
                  },
                },
              },
            },
          ],
        },
      },
      //normal
      {
        $lookup: {
          from: POST_NORMAL_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'normal',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      //mention
      {
        $lookup: {
          from: MENTION_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'mentions',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'userId',
                foreignField: '_id',
                as: 'userDetail',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            { $unwind: '$userDetail' },
          ],
        },
      },
      //comment
      {
        $lookup: {
          from: COMMENT_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'comments',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: REACTION_MODEL,
                localField: '_id',
                foreignField: 'commentId',
                as: 'reactions',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'ownerId',
                      foreignField: '_id',
                      as: 'owner',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $project: {
                            fullName: 1,
                            shortName: 1,
                            lastName: 1,
                            firstName: 1,
                            email: 1,
                            gender: 1,
                            avatar: 1,
                          },
                        },
                      ],
                    },
                  },
                  {
                    $unwind: '$owner',
                  },

                  {
                    $group: {
                      _id: '$type',
                      documents: { $push: '$$ROOT' },
                      count: { $sum: 1 },
                    },
                  },
                  {
                    $sort: {
                      count: -1,
                    },
                  },
                ],
              },
            },
            {
              $addFields: {
                countReaction: {
                  $size: '$reactions',
                },
              },
            },
            { $sort: { countReaction: -1 } },
            { $limit: 1 },
          ],
        },
      },
      //count comment
      {
        $lookup: {
          from: COMMENT_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'cComments',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      // share
      {
        $lookup: {
          from: POST_SHARE_MODEL,
          localField: '_id',
          foreignField: 'refPostId',
          as: 'sharedPost',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      //album
      {
        $lookup: {
          from: ALBUM_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'albums',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: ALBUM_FILE_DETAIL,
                localField: '_id',
                foreignField: 'albumId',
                as: 'albumFileDetails',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: FILES_MODEL,
                      localField: 'fileId',
                      foreignField: '_id',
                      as: 'file',
                      pipeline: [{ $match: { isDeleted: false } }],
                    },
                  },
                  {
                    $unwind: {
                      path: '$file',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  // {
                  //   $addFields: {
                  //     type: '$file.type',
                  //   },
                  // },
                  // {
                  //   $group: {
                  //     _id: '$type',
                  //     files: { $push: { url: '$file.url' } },
                  //   },
                  // },
                ],
              },
            },
          ],
        },
      },
      //unwind
      {
        $unwind: {
          path: '$normal',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$token',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$owner',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$isOwner',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$shared',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$originPost',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$albums',
          preserveNullAndEmptyArrays: true,
        },
      },
      //reaction
      {
        $lookup: {
          from: REACTION_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'reactions',
          pipeline: [{ $match: { isDeleted: false, on: ReactionOn.POST } }],
        },
      },
      //isReaction
      {
        $lookup: {
          from: REACTION_MODEL,
          localField: '_id',
          foreignField: 'postId',
          as: 'isReactions',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                on: ReactionOn.POST,
                ownerId: new mongoose.Types.ObjectId(userIdMongo),
              },
            },
          ],
        },
      },
      {
        $unwind: {
          path: '$isReactions',
          preserveNullAndEmptyArrays: true,
        },
      },
      // addfield
      {
        $addFields: {
          countReaction: { $size: '$reactions' },
        },
      },
      {
        $addFields: {
          countComment: { $size: '$cComments' },
        },
      },
      {
        $addFields: {
          countShared: { $size: '$sharedPost' },
        },
      },
      {
        $addFields: {
          totalToken: {
            $cond: {
              if: '$token',
              then: '$token.totalToken',
              else: 0,
            },
          },
        },
      },
      //project
      {
        $project: {
          on: 1,
          ownerId: 1,
          communityId: 1,
          type: 1,
          privacy: 1,
          owner: 1,
          tags: 1,
          mentions: 1,
          isPinned: 1,
          originPostId: 1,
          isReactions: {
            $cond: {
              if: '$isReactions',
              then: true,
              else: false,
            },
          },
          originPost: {
            $cond: {
              if: '$originPost',
              then: '$originPost',
              else: null,
            },
          },
          albums: {
            $cond: {
              if: '$albums',
              then: '$albums',
              else: null,
            },
          },
          // token: 1,
          totalToken: 1,
          isUpdated: 1,
          isDeleted: 1,
          createdAt: 1,
          updatedAt: 1,
          countShared: 1,
          countComment: 1,
          comments: 1,
          countReaction: 1,
          // Cảm xúc của người đang xem (OK, LOVE_IT, U_FUNNY, WOW, SAD, NOT_OK) hoặc null
          myReaction: { $ifNull: ['$isReactions.type', null] },
          // Số lượng từng loại cảm xúc để hiển thị biểu tượng nổi bật
          reactionStats: {
            $arrayToObject: {
              $map: {
                input: Object.values(ReactionTypes),
                as: 't',
                in: {
                  k: '$$t',
                  v: {
                    $size: {
                      $filter: {
                        input: { $ifNull: ['$reactions', []] },
                        as: 'r',
                        cond: { $eq: ['$$r.type', '$$t'] },
                      },
                    },
                  },
                },
              },
            },
          },
          isOwner: {
            $cond: {
              if: '$isOwner',
              then: true,
              else: false,
            },
          },
          normal: {
            $cond: {
              if: '$normal',
              then: '$normal',
              else: null,
            },
          },
          shared: {
            $cond: {
              if: '$shared',
              then: '$shared',
              else: null,
            },
          },
        },
      },
    ]);
    let result = {};
    if (post && post.length) {
      result = post[0];
    }
    return result;
  }

  async getPostById(req: any, postIdParamInput: PostIdParamDto) {
    const { postId } = postIdParamInput;
    const postFound = await this.PostModel.findOne({
      _id: postId,
      isDeleted: false,
    });
    if (!postFound) {
      throw new BadRequestException(POST_ERROR_MESSAGES.POST_NOT_FOUND);
    }
    const { on } = postFound;
    const user = await this.authService.getUserbyRequest(req);
    if (!user && postFound.privacy !== PostPrivacies.PUBLIC) {
      throw new BadRequestException(POST_ERROR_MESSAGES.ONLY_VIEW_POST_PUBLIC);
    }
    if (on === PostActionOn.PERSONAL) {
      if (user) {
        if (user._id.toString() === postFound.ownerId.toString()) {
          const post = await this.getDetailPostById(postId, user._id);
          return CommonReturn({
            status: EReturnStatus.SUCCESS,
            statusCode: HttpStatus.OK,
            data: { post },
            message: POST_SUCCESS_MESSAGES.GET_POSTS_BY_ID_SUCCESS,
          });
        } else {
          if (postFound.privacy === PostPrivacies.FRIENDS) {
            const checkFriend =
              await this.userRelationshipService.checkBeFriend({
                userId1: user._id,
                userId2: postFound.ownerId,
              });
            if (!checkFriend) {
              throw new BadRequestException(
                POST_ERROR_MESSAGES.GET_POST_PRIVACIES_FRIEND_ERROR,
              );
            }
            const post = await this.getDetailPostById(postId, user._id);
            return CommonReturn({
              status: EReturnStatus.SUCCESS,
              statusCode: HttpStatus.OK,
              data: { post },
              message: POST_SUCCESS_MESSAGES.GET_POSTS_BY_ID_SUCCESS,
            });
          }
          if (postFound.privacy === PostPrivacies.PUBLIC) {
            const post = await this.getDetailPostById(postId, user._id);
            return CommonReturn({
              status: EReturnStatus.SUCCESS,
              statusCode: HttpStatus.OK,
              data: { post },
              message: POST_SUCCESS_MESSAGES.GET_POSTS_BY_ID_SUCCESS,
            });
          }
          if (postFound.privacy === PostPrivacies.ONLY_ME) {
            if (user._id.toString() !== postFound.ownerId.toString()) {
              throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
            }
          }
        }
      } else {
        const post = await this.getDetailPostById(postId, null);
        return CommonReturn({
          status: EReturnStatus.SUCCESS,
          statusCode: HttpStatus.OK,
          data: { post },
          message: POST_SUCCESS_MESSAGES.GET_POSTS_BY_ID_SUCCESS,
        });
      }
    } else {
      throw new BadRequestException('chua lam toi post trong group');
    }
  }

  async getPostsInUserFeed(
    userId: string,
    getPostsInUserFeedDto: GetPostsInUserFeedDto,
  ) {
    const {
      page: pageInput,
      limit: limitInput,
      sort: sortInput,
      type,
    } = getPostsInUserFeedDto;

    const sort: Record<string, any> = {};
    if (sortInput === SORT_TYPE_POST_FEED.CREATED_AT) {
      sort.createdAt = -1;
    }
    if (sortInput === SORT_TYPE_POST_FEED.REACTION) {
      sort.totalToken = -1;
      sort.countReaction = -1;
      sort.createdAt = -1;
    }
    const page = pageInput ? pageInput : 1;
    const limit = limitInput ? limitInput : 10;
    const offset = (page - 1) * limit;

    //get friends
    const friends = await this.userRelationshipService.getFriendsByUserId(
      userId,
    );

    const listFriend = friends.map((el: any) => el.users);

    const friendIds = _.remove(
      _.uniqWith(_.union(...listFriend), _.isEqual),
      function (el: any) {
        return el._id.toString() !== userId.toString();
      },
    );

    //bài viết của mình
    const ownerPostQuery: Record<string, any> = {
      isDeleted: false,
      ownerId: new mongoose.Types.ObjectId(userId),
    };

    //bài viết của friends
    const friendPostQuery: Record<string, any> = {
      isDeleted: false,
      ownerId: { $ne: new mongoose.Types.ObjectId(userId), $in: friendIds },
      on: PostActionOn.PERSONAL,
      $and: [
        {
          $or: [
            { privacy: { $eq: PostPrivacies.PUBLIC } },
            { privacy: { $eq: PostPrivacies.FRIENDS } },
          ],
        },
        {
          $or: [
            { type: { $eq: PostTypes.NORMAL } },
            { type: { $eq: PostTypes.SHARE } },
          ],
        },
      ],
    };

    //bài viết của group following or joined
    //bài viết của community mình

    let query = null;
    if (type === GET_POST_FEED.ALL) {
      query = {
        $or: [ownerPostQuery, friendPostQuery],
      };
    }
    if (type === GET_POST_FEED.FRIEND) {
      query = {
        $or: [friendPostQuery],
      };
    }
    if (type === GET_POST_FEED.GLOBAL) {
      query = { isDeleted: false };
    }

    const [{ posts, totalCount }] = await this.PostModel.aggregate([
      {
        $facet: {
          totalCount: [
            {
              $match: query,
            },
            {
              $count: 'totalCount',
            },
          ],
          posts: [
            {
              $match: query,
            },
            //token
            {
              $lookup: {
                from: TOKEN_TRANSACTION_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'token',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $group: {
                      _id: '$postId',
                      totalToken: { $sum: '$quantityToken' },
                    },
                  },
                ],
              },
            },
            //user
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'ownerId',
                foreignField: '_id',
                as: 'owner',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'ownerId',
                foreignField: '_id',
                as: 'isOwner',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                      _id: new mongoose.Types.ObjectId(userId),
                    },
                  },
                ],
              },
            },
            //normal post
            {
              $lookup: {
                from: POST_NORMAL_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'normal',
              },
            },
            //post share
            {
              $lookup: {
                from: POST_SHARE_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'shared',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: POST_MODEL,
                      localField: 'refPostId',
                      foreignField: '_id',
                      as: 'refPost',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                            $or: [
                              { privacy: { $eq: PostPrivacies.PUBLIC } },
                              { privacy: { $eq: PostPrivacies.FRIENDS } },
                            ],
                          },
                        },
                        {
                          $lookup: {
                            from: USER_MODEL,
                            localField: 'ownerId',
                            foreignField: '_id',
                            as: 'owner',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                            ],
                          },
                        },
                        //normal
                        {
                          $lookup: {
                            from: POST_NORMAL_MODEL,
                            localField: '_id',
                            foreignField: 'postId',
                            as: 'normal',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                            ],
                          },
                        },
                        //mention
                        {
                          $lookup: {
                            from: MENTION_MODEL,
                            localField: '_id',
                            foreignField: 'postId',
                            as: 'mentions',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                              {
                                $lookup: {
                                  from: USER_MODEL,
                                  localField: 'userId',
                                  foreignField: '_id',
                                  as: 'userDetail',
                                  pipeline: [
                                    {
                                      $match: {
                                        isDeleted: false,
                                      },
                                    },
                                  ],
                                },
                              },
                              { $unwind: '$userDetail' },
                            ],
                          },
                        },
                        {
                          $lookup: {
                            from: ALBUM_MODEL,
                            localField: '_id',
                            foreignField: 'postId',
                            as: 'albums',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                              {
                                $lookup: {
                                  from: ALBUM_FILE_DETAIL,
                                  localField: '_id',
                                  foreignField: 'albumId',
                                  as: 'albumFileDetails',
                                  pipeline: [
                                    {
                                      $match: {
                                        isDeleted: false,
                                      },
                                    },
                                    {
                                      $lookup: {
                                        from: FILES_MODEL,
                                        localField: 'fileId',
                                        foreignField: '_id',
                                        as: 'file',
                                        pipeline: [
                                          { $match: { isDeleted: false } },
                                        ],
                                      },
                                    },
                                    {
                                      $unwind: {
                                        path: '$file',
                                        preserveNullAndEmptyArrays: true,
                                      },
                                    },
                                  ],
                                },
                              },
                            ],
                          },
                        },
                        //unwind
                        {
                          $unwind: {
                            path: '$normal',
                            preserveNullAndEmptyArrays: true,
                          },
                        },
                        {
                          $unwind: {
                            path: '$owner',
                            preserveNullAndEmptyArrays: true,
                          },
                        },
                        {
                          $unwind: {
                            path: '$albums',
                            preserveNullAndEmptyArrays: true,
                          },
                        },
                        {
                          $project: {
                            on: 1,
                            ownerId: 1,
                            communityId: 1,
                            type: 1,
                            privacy: 1,
                            owner: 1,
                            tags: 1,
                            isPinned: 1,
                            mentions: 1,
                            albums: {
                              $cond: {
                                if: '$albums',
                                then: '$albums',
                                else: null,
                              },
                            },
                            // reactions: 1,
                            isUpdated: 1,
                            isDeleted: 1,
                            createdAt: 1,
                            updatedAt: 1,
                            normal: {
                              $cond: {
                                if: '$normal',
                                then: '$normal',
                                else: null,
                              },
                            },
                          },
                        },
                      ],
                    },
                  },
                  {
                    $unwind: {
                      path: '$refPost',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                ],
              },
            },
            //originPost
            {
              $lookup: {
                from: POST_MODEL,
                localField: 'originPostId',
                foreignField: '_id',
                as: 'originPost',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'ownerId',
                      foreignField: '_id',
                      as: 'owner',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  //normal
                  {
                    $lookup: {
                      from: POST_NORMAL_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'normal',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  //mention
                  {
                    $lookup: {
                      from: MENTION_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'mentions',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: USER_MODEL,
                            localField: 'userId',
                            foreignField: '_id',
                            as: 'userDetail',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                            ],
                          },
                        },
                        { $unwind: '$userDetail' },
                      ],
                    },
                  },
                  {
                    $lookup: {
                      from: ALBUM_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'albums',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: ALBUM_FILE_DETAIL,
                            localField: '_id',
                            foreignField: 'albumId',
                            as: 'albumFileDetails',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                              {
                                $lookup: {
                                  from: FILES_MODEL,
                                  localField: 'fileId',
                                  foreignField: '_id',
                                  as: 'file',
                                  pipeline: [{ $match: { isDeleted: false } }],
                                },
                              },
                              {
                                $unwind: {
                                  path: '$file',
                                  preserveNullAndEmptyArrays: true,
                                },
                              },
                            ],
                          },
                        },
                      ],
                    },
                  },
                  //unwind
                  {
                    $unwind: {
                      path: '$normal',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $unwind: {
                      path: '$owner',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $unwind: {
                      path: '$albums',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $project: {
                      on: 1,
                      ownerId: 1,
                      communityId: 1,
                      type: 1,
                      privacy: 1,
                      owner: 1,
                      tags: 1,
                      isPinned: 1,
                      mentions: 1,
                      albums: {
                        $cond: {
                          if: '$albums',
                          then: '$albums',
                          else: null,
                        },
                      },
                      // reactions: 1,
                      isUpdated: 1,
                      isDeleted: 1,
                      createdAt: 1,
                      updatedAt: 1,
                      normal: {
                        $cond: {
                          if: '$normal',
                          then: '$normal',
                          else: null,
                        },
                      },
                    },
                  },
                ],
              },
            },
            //mention
            {
              $lookup: {
                from: MENTION_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'mentions',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'userId',
                      foreignField: '_id',
                      as: 'userDetail',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  { $unwind: '$userDetail' },
                ],
              },
            },
            //comments
            {
              $lookup: {
                from: COMMENT_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'comments',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                      parentId: null,
                    },
                  },
                  {
                    $lookup: {
                      from: REACTION_MODEL,
                      localField: '_id',
                      foreignField: 'commentId',
                      as: 'reactions',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: USER_MODEL,
                            localField: 'ownerId',
                            foreignField: '_id',
                            as: 'owner',
                            pipeline: [
                              {
                                $match: {
                                  isDeleted: false,
                                },
                              },
                              {
                                $project: {
                                  fullName: 1,
                                  shortName: 1,
                                  lastName: 1,
                                  firstName: 1,
                                  email: 1,
                                  gender: 1,
                                  avatar: 1,
                                },
                              },
                            ],
                          },
                        },
                        {
                          $unwind: '$owner',
                        },

                        {
                          $group: {
                            _id: '$type',
                            documents: { $push: '$$ROOT' },
                            count: { $sum: 1 },
                          },
                        },
                        {
                          $sort: {
                            count: -1,
                          },
                        },
                      ],
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'ownerId',
                      foreignField: '_id',
                      as: 'owner',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  {
                    $lookup: {
                      from: USER_MODEL,
                      localField: 'ownerId',
                      foreignField: '_id',
                      as: 'checkIsOwner',
                      pipeline: [
                        {
                          $match: {
                            _id: new mongoose.Types.ObjectId(userId),
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  {
                    $lookup: {
                      from: REACTION_MODEL,
                      localField: '_id',
                      foreignField: 'commentId',
                      as: 'countTotalReaction',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        { $count: 'count' },
                      ],
                    },
                  },
                  {
                    $lookup: {
                      from: REACTION_MODEL,
                      localField: '_id',
                      foreignField: 'commentId',
                      as: 'isReaction',
                      pipeline: [
                        {
                          $match: {
                            ownerId: new mongoose.Types.ObjectId(userId),
                            isDeleted: false,
                          },
                        },
                      ],
                    },
                  },
                  {
                    $unwind: {
                      path: '$countTotalReaction',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $addFields: {
                      countReaction: {
                        $cond: {
                          if: '$countTotalReaction',
                          then: '$countTotalReaction.count',
                          else: 0,
                        },
                      },
                    },
                  },
                  {
                    $unwind: {
                      path: '$owner',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $unwind: {
                      path: '$checkIsOwner',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $addFields: {
                      isOwner: {
                        $cond: {
                          if: '$checkIsOwner',
                          then: true,
                          else: false,
                        },
                      },
                    },
                  },
                  {
                    $unwind: {
                      path: '$isReaction',
                      preserveNullAndEmptyArrays: true,
                    },
                  },
                  {
                    $addFields: {
                      isReaction: {
                        $cond: {
                          if: '$isReaction',
                          then: true,
                          else: false,
                        },
                      },
                    },
                  },
                  { $sort: { countReaction: -1, createdAt: -1 } },
                  { $limit: 1 },
                  {
                    $project: {
                      countTotalReaction: 0,
                      checkIsOwner: 0,
                    },
                  },
                ],
              },
            },
            //count share
            {
              $lookup: {
                from: POST_SHARE_MODEL,
                localField: '_id',
                foreignField: 'refPostId',
                as: 'sharedPost',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            //reaction
            {
              $lookup: {
                from: REACTION_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'reactions',
                pipeline: [
                  { $match: { isDeleted: false, on: ReactionOn.POST } },
                ],
              },
            },
            //isReaction
            {
              $lookup: {
                from: REACTION_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'isReactions',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                      on: ReactionOn.POST,
                      ownerId: new mongoose.Types.ObjectId(userId),
                    },
                  },
                ],
              },
            },
            //countComments
            {
              $lookup: {
                from: COMMENT_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'cComments',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                ],
              },
            },
            //album
            {
              $lookup: {
                from: ALBUM_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'albums',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                    },
                  },
                  {
                    $lookup: {
                      from: ALBUM_FILE_DETAIL,
                      localField: '_id',
                      foreignField: 'albumId',
                      as: 'albumFileDetails',
                      pipeline: [
                        {
                          $match: {
                            isDeleted: false,
                          },
                        },
                        {
                          $lookup: {
                            from: FILES_MODEL,
                            localField: 'fileId',
                            foreignField: '_id',
                            as: 'file',
                            pipeline: [{ $match: { isDeleted: false } }],
                          },
                        },
                        {
                          $unwind: {
                            path: '$file',
                            preserveNullAndEmptyArrays: true,
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
            //addFields
            {
              $addFields: {
                countReaction: { $size: '$reactions' },
              },
            },
            {
              $addFields: {
                countShared: { $size: '$sharedPost' },
              },
            },
            {
              $addFields: {
                countComment: { $size: '$cComments' },
              },
            },
            {
              $unwind: {
                path: '$owner',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$isOwner',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$normal',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$originPost',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$shared',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$albums',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$isReactions',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$token',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $addFields: {
                totalToken: {
                  $cond: {
                    if: '$token',
                    then: '$token.totalToken',
                    else: 0,
                  },
                },
              },
            },
            {
              $sort: sort,
            },
            {
              $skip: offset,
            },
            {
              $limit: limit,
            },
            //project
            {
              $project: {
                on: 1,
                ownerId: 1,
                communityId: 1,
                type: 1,
                privacy: 1,
                owner: 1,
                tags: 1,
                mentions: 1,
                comments: 1,
                countShared: 1,
                countComment: 1,
                countReaction: 1,
                // Cảm xúc của người đang xem (OK, LOVE_IT, U_FUNNY, WOW, SAD, NOT_OK) hoặc null
                myReaction: { $ifNull: ['$isReactions.type', null] },
                // Số lượng từng loại cảm xúc để hiển thị biểu tượng nổi bật
                reactionStats: {
                  $arrayToObject: {
                    $map: {
                      input: Object.values(ReactionTypes),
                      as: 't',
                      in: {
                        k: '$$t',
                        v: {
                          $size: {
                            $filter: {
                              input: { $ifNull: ['$reactions', []] },
                              as: 'r',
                              cond: { $eq: ['$$r.type', '$$t'] },
                            },
                          },
                        },
                      },
                    },
                  },
                },
                totalToken: 1,
                isReactions: {
                  $cond: {
                    if: '$isReactions',
                    then: true,
                    else: false,
                  },
                },
                isOwner: {
                  $cond: {
                    if: '$isOwner',
                    then: true,
                    else: false,
                  },
                },
                isPinned: 1,
                albums: {
                  $cond: {
                    if: '$albums',
                    then: '$albums',
                    else: null,
                  },
                },
                originPostId: 1,
                originPost: {
                  $cond: {
                    if: '$originPost',
                    then: '$originPost',
                    else: null,
                  },
                },
                isDeleted: 1,
                isUpdated: 1,
                createdAt: 1,
                updatedAt: 1,
                normal: {
                  $cond: {
                    if: '$normal',
                    then: '$normal',
                    else: null,
                  },
                },
                shared: {
                  $cond: {
                    if: '$shared',
                    then: '$shared',
                    else: null,
                  },
                },
              },
            },
          ],
        },
      },
    ]);

    const pageDetail = paginating(totalCount, page, limit);

    //TODO: get more post on group and get most 3 comment & all reactions on post
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: 200,
      data: {
        pageDetail,
        posts,
      },
      message: POST_SUCCESS_MESSAGES.GET_POSTS_ON_USER_FEED_SUCCESS,
    });
  }

  async checkDeletePostNoContentById(postId: string) {
    const postNormal = await this.PostNormalModel.findOne({
      postId: postId,
      isDeleted: false,
    });

    if (postNormal && !postNormal.content) {
      await this.PostModel.findOneAndUpdate(
        { _id: postId, isDeleted: false },
        { isDeleted: true },
      );
      await this.PostNormalModel.findOneAndUpdate(
        { postId: postId, isDeleted: false },
        { isDeleted: true },
        { new: true },
      );
    }
    return true;
  }

  async countPostInDayByUserId(
    userId: string,
    firstDate: Date,
    lastDate: Date,
  ) {
    const post = await this.PostModel.countDocuments({
      ownerId: userId,
      $and: [
        {
          createdAt: { $gte: firstDate },
        },
        {
          createdAt: { $lte: lastDate },
        },
      ],
      isDeleted: false,
    });
    return post;
  }

  async countPostShareInDayByUserId(
    userId: string,
    firstDate: Date,
    lastDate: Date,
  ) {
    const post = await this.PostModel.countDocuments({
      ownerId: userId,
      type: PostTypes.SHARE,
      $and: [
        {
          createdAt: { $gte: firstDate },
        },
        {
          createdAt: { $lte: lastDate },
        },
      ],
      isDeleted: false,
    });
    return post;
  }

  async searchGlobal(userId: string, searchGlobalInput: SearchGlobalDto) {
    const { page, limit, keyword, explore } = searchGlobalInput;

    const vLimit = limit && Number(limit) > 0 ? Number(limit) : 10;
    const vPage = page && Number(page) > 0 ? Number(page) : 1;
    const offset = (page - 1) * limit;
    const query = [];
    if (keyword && keyword.trim().length) {
      const listKeyword = keyword.split(' ');

      listKeyword.map((el) => {
        query.push({ content: new RegExp(el, 'i') });
      });
    }

    if (!keyword && !explore) {
      const page = paginatingFind(0, vPage, vLimit);

      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        data: { pageDetail: page, posts: [] },
        message: 'Search global successfully.',
      });
    }
    const isQuery = keyword ? query : [{}];
    const listUserBlocked =
      await this.userRelationshipService.getListUserBlocked(userId);
    const listUserIdNotIn = listUserBlocked.map((el) => el.userDetail._id);
    //post share
    const [{ postNormal, totalCount }] = await this.PostNormalModel.aggregate([
      {
        $facet: {
          totalCount: [
            {
              $match: {
                isDeleted: false,
                $or: isQuery,
              },
            },
            {
              $lookup: {
                from: POST_MODEL,
                localField: 'postId',
                foreignField: '_id',
                as: 'post',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                      ownerId: { $nin: [listUserIdNotIn] },
                      type: PostTypes.NORMAL,
                      privacy: PostPrivacies.PUBLIC,
                    },
                  },
                ],
              },
            },
            { $unwind: '$post' },
            {
              $count: 'totalCount',
            },
          ],
          postNormal: [
            {
              $match: {
                isDeleted: false,
                $or: isQuery,
              },
            },
            {
              $lookup: {
                from: POST_MODEL,
                localField: 'postId',
                foreignField: '_id',
                as: 'post',
                pipeline: [
                  {
                    $match: {
                      isDeleted: false,
                      ownerId: { $nin: [listUserIdNotIn] },
                      type: PostTypes.NORMAL,
                      privacy: PostPrivacies.PUBLIC,
                    },
                  },
                ],
              },
            },
            { $unwind: '$post' },
            { $skip: offset },
            { $limit: vLimit },
          ],
        },
      },
    ]);
    const pageDetail = paginating(totalCount, vPage, vLimit);
    const postIds = postNormal.map((el) => el.postId);
    let posts = [];
    if (postIds.length) {
      posts = await this.PostModel.aggregate([
        {
          $match: {
            isDeleted: false,
            _id: { $in: postIds },
          },
        },
        //user
        {
          $lookup: {
            from: USER_MODEL,
            localField: 'ownerId',
            foreignField: '_id',
            as: 'owner',
            pipeline: [
              {
                $match: {
                  isDeleted: false,
                },
              },
            ],
          },
        },
        {
          $lookup: {
            from: USER_MODEL,
            localField: 'ownerId',
            foreignField: '_id',
            as: 'isOwner',
            pipeline: [
              {
                $match: {
                  isDeleted: false,
                  _id: new mongoose.Types.ObjectId(userId),
                },
              },
            ],
          },
        },
        //normal post
        {
          $lookup: {
            from: POST_NORMAL_MODEL,
            localField: '_id',
            foreignField: 'postId',
            as: 'normal',
          },
        },
        //post share
        {
          $lookup: {
            from: POST_SHARE_MODEL,
            localField: '_id',
            foreignField: 'postId',
            as: 'shared',
            pipeline: [
              {
                $match: {
                  isDeleted: false,
                },
              },
              {
                $lookup: {
                  from: POST_MODEL,
                  localField: 'refPostId',
                  foreignField: '_id',
                  as: 'refPost',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                        $or: [
                          { privacy: { $eq: PostPrivacies.PUBLIC } },
                          { privacy: { $eq: PostPrivacies.FRIENDS } },
                        ],
                      },
                    },
                    {
                      $lookup: {
                        from: USER_MODEL,
                        localField: 'ownerId',
                        foreignField: '_id',
                        as: 'owner',
                        pipeline: [
                          {
                            $match: {
                              isDeleted: false,
                            },
                          },
                        ],
                      },
                    },
                    //normal
                    {
                      $lookup: {
                        from: POST_NORMAL_MODEL,
                        localField: '_id',
                        foreignField: 'postId',
                        as: 'normal',
                        pipeline: [
                          {
                            $match: {
                              isDeleted: false,
                            },
                          },
                        ],
                      },
                    },
                    //mention
                    {
                      $lookup: {
                        from: MENTION_MODEL,
                        localField: '_id',
                        foreignField: 'postId',
                        as: 'mentions',
                        pipeline: [
                          {
                            $match: {
                              isDeleted: false,
                            },
                          },
                          {
                            $lookup: {
                              from: USER_MODEL,
                              localField: 'userId',
                              foreignField: '_id',
                              as: 'userDetail',
                              pipeline: [
                                {
                                  $match: {
                                    isDeleted: false,
                                  },
                                },
                              ],
                            },
                          },
                          { $unwind: '$userDetail' },
                        ],
                      },
                    },
                    {
                      $lookup: {
                        from: ALBUM_MODEL,
                        localField: '_id',
                        foreignField: 'postId',
                        as: 'albums',
                        pipeline: [
                          {
                            $match: {
                              isDeleted: false,
                            },
                          },
                          {
                            $lookup: {
                              from: ALBUM_FILE_DETAIL,
                              localField: '_id',
                              foreignField: 'albumId',
                              as: 'albumFileDetails',
                              pipeline: [
                                {
                                  $match: {
                                    isDeleted: false,
                                  },
                                },
                                {
                                  $lookup: {
                                    from: FILES_MODEL,
                                    localField: 'fileId',
                                    foreignField: '_id',
                                    as: 'file',
                                    pipeline: [
                                      { $match: { isDeleted: false } },
                                    ],
                                  },
                                },
                                {
                                  $unwind: {
                                    path: '$file',
                                    preserveNullAndEmptyArrays: true,
                                  },
                                },
                              ],
                            },
                          },
                        ],
                      },
                    },
                    //unwind
                    {
                      $unwind: {
                        path: '$normal',
                        preserveNullAndEmptyArrays: true,
                      },
                    },
                    {
                      $unwind: {
                        path: '$owner',
                        preserveNullAndEmptyArrays: true,
                      },
                    },
                    {
                      $unwind: {
                        path: '$albums',
                        preserveNullAndEmptyArrays: true,
                      },
                    },
                    {
                      $project: {
                        on: 1,
                        ownerId: 1,
                        communityId: 1,
                        type: 1,
                        privacy: 1,
                        owner: 1,
                        tags: 1,
                        isPinned: 1,
                        mentions: 1,
                        albums: {
                          $cond: {
                            if: '$albums',
                            then: '$albums',
                            else: null,
                          },
                        },
                        // reactions: 1,
                        isUpdated: 1,
                        isDeleted: 1,
                        createdAt: 1,
                        updatedAt: 1,
                        normal: {
                          $cond: {
                            if: '$normal',
                            then: '$normal',
                            else: null,
                          },
                        },
                      },
                    },
                  ],
                },
              },
              {
                $unwind: {
                  path: '$refPost',
                  preserveNullAndEmptyArrays: true,
                },
              },
            ],
          },
        },
        //originPost
        {
          $lookup: {
            from: POST_MODEL,
            localField: 'originPostId',
            foreignField: '_id',
            as: 'originPost',
            pipeline: [
              {
                $match: {
                  isDeleted: false,
                },
              },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'ownerId',
                  foreignField: '_id',
                  as: 'owner',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                  ],
                },
              },
              //normal
              {
                $lookup: {
                  from: POST_NORMAL_MODEL,
                  localField: '_id',
                  foreignField: 'postId',
                  as: 'normal',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                  ],
                },
              },
              //mention
              {
                $lookup: {
                  from: MENTION_MODEL,
                  localField: '_id',
                  foreignField: 'postId',
                  as: 'mentions',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                    {
                      $lookup: {
                        from: USER_MODEL,
                        localField: 'userId',
                        foreignField: '_id',
                        as: 'userDetail',
                        pipeline: [
                          {
                            $match: {
                              isDeleted: false,
                            },
                          },
                        ],
                      },
                    },
                    { $unwind: '$userDetail' },
                  ],
                },
              },
              {
                $lookup: {
                  from: ALBUM_MODEL,
                  localField: '_id',
                  foreignField: 'postId',
                  as: 'albums',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                    {
                      $lookup: {
                        from: ALBUM_FILE_DETAIL,
                        localField: '_id',
                        foreignField: 'albumId',
                        as: 'albumFileDetails',
                        pipeline: [
                          {
                            $match: {
                              isDeleted: false,
                            },
                          },
                          {
                            $lookup: {
                              from: FILES_MODEL,
                              localField: 'fileId',
                              foreignField: '_id',
                              as: 'file',
                              pipeline: [{ $match: { isDeleted: false } }],
                            },
                          },
                          {
                            $unwind: {
                              path: '$file',
                              preserveNullAndEmptyArrays: true,
                            },
                          },
                        ],
                      },
                    },
                  ],
                },
              },
              //unwind
              {
                $unwind: {
                  path: '$normal',
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $unwind: {
                  path: '$owner',
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $unwind: {
                  path: '$albums',
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $project: {
                  on: 1,
                  ownerId: 1,
                  communityId: 1,
                  type: 1,
                  privacy: 1,
                  owner: 1,
                  tags: 1,
                  isPinned: 1,
                  mentions: 1,
                  albums: {
                    $cond: {
                      if: '$albums',
                      then: '$albums',
                      else: null,
                    },
                  },
                  // reactions: 1,
                  isUpdated: 1,
                  isDeleted: 1,
                  createdAt: 1,
                  updatedAt: 1,
                  normal: {
                    $cond: {
                      if: '$normal',
                      then: '$normal',
                      else: null,
                    },
                  },
                },
              },
            ],
          },
        },
        //mention
        {
          $lookup: {
            from: MENTION_MODEL,
            localField: '_id',
            foreignField: 'postId',
            as: 'mentions',
            pipeline: [
              {
                $match: {
                  isDeleted: false,
                },
              },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'userId',
                  foreignField: '_id',
                  as: 'userDetail',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                  ],
                },
              },
              { $unwind: '$userDetail' },
            ],
          },
        },
        //comments
        {
          $lookup: {
            from: COMMENT_MODEL,
            localField: '_id',
            foreignField: 'postId',
            as: 'comments',
            pipeline: [
              {
                $match: {
                  isDeleted: false,
                  parentId: null,
                },
              },
              {
                $lookup: {
                  from: REACTION_MODEL,
                  localField: '_id',
                  foreignField: 'commentId',
                  as: 'reactions',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                    {
                      $lookup: {
                        from: USER_MODEL,
                        localField: 'ownerId',
                        foreignField: '_id',
                        as: 'owner',
                        pipeline: [
                          {
                            $match: {
                              isDeleted: false,
                            },
                          },
                          {
                            $project: {
                              fullName: 1,
                              shortName: 1,
                              lastName: 1,
                              firstName: 1,
                              email: 1,
                              gender: 1,
                              avatar: 1,
                            },
                          },
                        ],
                      },
                    },
                    {
                      $unwind: '$owner',
                    },

                    {
                      $group: {
                        _id: '$type',
                        documents: { $push: '$$ROOT' },
                        count: { $sum: 1 },
                      },
                    },
                    {
                      $sort: {
                        count: -1,
                      },
                    },
                  ],
                },
              },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'ownerId',
                  foreignField: '_id',
                  as: 'owner',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                  ],
                },
              },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'ownerId',
                  foreignField: '_id',
                  as: 'checkIsOwner',
                  pipeline: [
                    {
                      $match: {
                        _id: new mongoose.Types.ObjectId(userId),
                        isDeleted: false,
                      },
                    },
                  ],
                },
              },
              {
                $lookup: {
                  from: REACTION_MODEL,
                  localField: '_id',
                  foreignField: 'commentId',
                  as: 'countTotalReaction',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                    { $count: 'count' },
                  ],
                },
              },
              {
                $lookup: {
                  from: REACTION_MODEL,
                  localField: '_id',
                  foreignField: 'commentId',
                  as: 'isReaction',
                  pipeline: [
                    {
                      $match: {
                        ownerId: new mongoose.Types.ObjectId(userId),
                        isDeleted: false,
                      },
                    },
                  ],
                },
              },
              {
                $unwind: {
                  path: '$countTotalReaction',
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $addFields: {
                  countReaction: {
                    $cond: {
                      if: '$countTotalReaction',
                      then: '$countTotalReaction.count',
                      else: 0,
                    },
                  },
                },
              },
              {
                $unwind: {
                  path: '$owner',
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $unwind: {
                  path: '$checkIsOwner',
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $addFields: {
                  isOwner: {
                    $cond: {
                      if: '$checkIsOwner',
                      then: true,
                      else: false,
                    },
                  },
                },
              },
              {
                $unwind: {
                  path: '$isReaction',
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $addFields: {
                  isReaction: {
                    $cond: {
                      if: '$isReaction',
                      then: true,
                      else: false,
                    },
                  },
                },
              },
              { $sort: { countReaction: -1, createdAt: -1 } },
              { $limit: 1 },
              {
                $project: {
                  countTotalReaction: 0,
                  checkIsOwner: 0,
                },
              },
            ],
          },
        },
        //count share
        {
          $lookup: {
            from: POST_SHARE_MODEL,
            localField: '_id',
            foreignField: 'refPostId',
            as: 'sharedPost',
            pipeline: [
              {
                $match: {
                  isDeleted: false,
                },
              },
            ],
          },
        },
        //reaction
        {
          $lookup: {
            from: REACTION_MODEL,
            localField: '_id',
            foreignField: 'postId',
            as: 'reactions',
            pipeline: [{ $match: { isDeleted: false, on: ReactionOn.POST } }],
          },
        },
        //isReaction
        {
          $lookup: {
            from: REACTION_MODEL,
            localField: '_id',
            foreignField: 'postId',
            as: 'isReactions',
            pipeline: [
              {
                $match: {
                  isDeleted: false,
                  on: ReactionOn.POST,
                  ownerId: new mongoose.Types.ObjectId(userId),
                },
              },
            ],
          },
        },
        //countComments
        {
          $lookup: {
            from: COMMENT_MODEL,
            localField: '_id',
            foreignField: 'postId',
            as: 'cComments',
            pipeline: [
              {
                $match: {
                  isDeleted: false,
                },
              },
            ],
          },
        },
        //album
        {
          $lookup: {
            from: ALBUM_MODEL,
            localField: '_id',
            foreignField: 'postId',
            as: 'albums',
            pipeline: [
              {
                $match: {
                  isDeleted: false,
                },
              },
              {
                $lookup: {
                  from: ALBUM_FILE_DETAIL,
                  localField: '_id',
                  foreignField: 'albumId',
                  as: 'albumFileDetails',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                    {
                      $lookup: {
                        from: FILES_MODEL,
                        localField: 'fileId',
                        foreignField: '_id',
                        as: 'file',
                        pipeline: [{ $match: { isDeleted: false } }],
                      },
                    },
                    {
                      $unwind: {
                        path: '$file',
                        preserveNullAndEmptyArrays: true,
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
        //addFields
        {
          $addFields: {
            countReaction: { $size: '$reactions' },
          },
        },
        {
          $addFields: {
            countShared: { $size: '$sharedPost' },
          },
        },
        {
          $addFields: {
            countComment: { $size: '$cComments' },
          },
        },
        {
          $unwind: {
            path: '$owner',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: '$isOwner',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: '$normal',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: '$originPost',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: '$shared',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: '$albums',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: '$isReactions',
            preserveNullAndEmptyArrays: true,
          },
        },
        //project
        {
          $project: {
            on: 1,
            ownerId: 1,
            communityId: 1,
            type: 1,
            privacy: 1,
            owner: 1,
            tags: 1,
            mentions: 1,
            comments: 1,
            countShared: 1,
            countComment: 1,
            countReaction: 1,
            // Cảm xúc của người đang xem (OK, LOVE_IT, U_FUNNY, WOW, SAD, NOT_OK) hoặc null
            myReaction: { $ifNull: ['$isReactions.type', null] },
            // Số lượng từng loại cảm xúc để hiển thị biểu tượng nổi bật
            reactionStats: {
              $arrayToObject: {
                $map: {
                  input: Object.values(ReactionTypes),
                  as: 't',
                  in: {
                    k: '$$t',
                    v: {
                      $size: {
                        $filter: {
                          input: { $ifNull: ['$reactions', []] },
                          as: 'r',
                          cond: { $eq: ['$$r.type', '$$t'] },
                        },
                      },
                    },
                  },
                },
              },
            },
            isReactions: {
              $cond: {
                if: '$isReactions',
                then: true,
                else: false,
              },
            },
            isOwner: {
              $cond: {
                if: '$isOwner',
                then: true,
                else: false,
              },
            },
            isPinned: 1,
            albums: {
              $cond: {
                if: '$albums',
                then: '$albums',
                else: null,
              },
            },
            originPostId: 1,
            originPost: {
              $cond: {
                if: '$originPost',
                then: '$originPost',
                else: null,
              },
            },
            isDeleted: 1,
            isUpdated: 1,
            createdAt: 1,
            updatedAt: 1,
            normal: {
              $cond: {
                if: '$normal',
                then: '$normal',
                else: null,
              },
            },
            shared: {
              $cond: {
                if: '$shared',
                then: '$shared',
                else: null,
              },
            },
          },
        },
      ]);
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { pageDetail, posts },
      message: 'search post global successfully',
    });
  }

  async deletePostByIdInAdmin(postId: string) {
    const postDelete = await this.PostModel.findOneAndUpdate(
      { _id: postId, isDeleted: false },
      { isDeleted: true },
      {
        new: true,
      },
    );
    if (!postDelete) {
      return false;
    }
    await this.PostNormalModel.findOneAndUpdate(
      { postId, isDeleted: false },
      { isDeleted: true },
      { new: true },
    );
    await this.PostShareModel.findOneAndUpdate(
      { postId, isDeleted: false },
      { isDeleted: true },
      { new: true },
    );
    return true;
  }

  async getPostDeletedReport(
    userId: string,
    getPostDeletedReportInput: GetPostDeletedReportDto,
  ) {
    const { postId } = getPostDeletedReportInput;
    const checkAdmin = await this.roleService.checkRoleAdminByUserId(userId);
    if (!checkAdmin) {
      const postFound = await this.PostModel.findOne({
        ownerId: userId,
        _id: postId,
      });
      if (!postFound) {
        throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
      }
    }
    const post = await this.getDetailPostDeletedReportById(postId, userId);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { post },
      message: 'Get post deleted reported successfully.',
    });
  }

  async countPostByUserId(userId: string) {
    return await this.PostModel.countDocuments({
      ownerId: userId,
      isDeleted: false,
    });
  }
}
