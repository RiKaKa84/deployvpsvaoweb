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
  COMMENT_ERROR_MESSAGES,
  COMMENT_SUCCESS_MESSAGES,
} from './comment.constants';
import { CreateCommentDto } from './dtos/create-comment.dto';
import { CommentDocument } from './interfaces/comment.interface';
import { COMMENT_MODEL } from './schemas/comment.schema';
import * as mongoose from 'mongoose';
import { UsersService } from '../users/users.service';
import { MentionService } from '../mention/mention.service';
import { USER_ERROR_MESSAGES } from '../users/user.constants';
import { CreateMentionDto } from '../mention/dtos/create-mention.dto';
import { MENTION_ERROR_MESSAGES } from '../mention/mention.constant';
import * as _ from 'lodash';
import { MENTION_MODEL } from '../mention/schemas/mention.schema';
import { USER_MODEL } from '../users/schemas/user.schema';
import { FILES_MODEL } from '../album-file/schemas/file.schema';
import { PostService } from '../post/post.service';
import { POST_ERROR_MESSAGES } from '../post/post.constants';
import { GetCommentByPostIdDto } from './dtos/get-comment-by-post-id.dto';
import { REACTION_MODEL } from '../reaction/schemas/reaction.schema';
import { NotificationService } from '../notification/notification.service';
import { CreateNotificationDto } from '../notification/dtos/create-notification.dto';
import { NOTIFICATION_TYPE } from '../notification/notification.constant';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EmitCommand } from 'src/common/common.emit.command';
import { GetReplyCommentDto } from './dtos/get-reply-comment.dto';
import { UpdateCommentDto } from './dtos/update-comment.dto';

@Injectable()
export class CommentService {
  constructor(
    @InjectModel(COMMENT_MODEL)
    private readonly CommentModel: Model<CommentDocument>,
    @Inject(forwardRef(() => UsersService))
    private readonly userService: UsersService,
    @Inject(forwardRef(() => MentionService))
    private readonly mentionService: MentionService,
    @Inject(forwardRef(() => PostService))
    private readonly postService: PostService,
    private readonly notificationService: NotificationService,
    private readonly eventEmit: EventEmitter2,
  ) {}

  async createComment(userId: string, createCommentDto: CreateCommentDto) {
    const { on, content, parentId, postId, fileUrl, userMentions } =
      createCommentDto;

    if (!content && !fileUrl) {
      throw new BadRequestException(
        COMMENT_ERROR_MESSAGES.COMMENT_FILE_NOT_EMPTY,
      );
    }

    const requirement: Record<string, unknown> = {
      ownerId: userId,
    };

    if (on) {
      requirement.on = on;
    }
    if (content) {
      requirement.content = content;
    }
    if (parentId) {
      requirement.parentId = parentId;
    }
    if (postId) {
      requirement.postId = postId;
    }
    if (fileUrl) {
      requirement.fileUrl = fileUrl;
    }

    const comment = await this.CommentModel.create(requirement);

    const postFound = await this.postService.findPostByPostId(postId);
    //NOTIFICATION
    if (postFound.ownerId.toString() !== userId.toString()) {
      const notificationParam: CreateNotificationDto = {
        senderId: userId,
        receiverId: postFound.ownerId,
        postId,
        type: NOTIFICATION_TYPE.COMMENT_POST,
        commentId: comment._id,
      };
      await this.notificationService.createNotification(notificationParam);
      this.eventEmit.emit(EmitCommand.NOTIFICATION_GET_NEW_COUNT, {
        receiverId: postFound.ownerId,
      });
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
      await this.userService.checkListUserExited(uniMention);
      const mentionParams: CreateMentionDto = {
        userId: uniMention,
        senderId: userId,
        commentId: comment._id,
      };
      const isCreateMention = await this.mentionService.createMention(
        mentionParams,
      );
      if (!isCreateMention) {
        throw new BadRequestException(
          MENTION_ERROR_MESSAGES.CREATE_MENTION_ERROR,
        );
      }
    }

    const getComment = await this.CommentModel.aggregate([
      {
        $match: {
          _id: comment._id,
          isDeleted: false,
        },
      },
      {
        $lookup: {
          from: MENTION_MODEL,
          localField: '_id',
          foreignField: 'commentId',
          as: 'mentions',
          pipeline: [
            {
              $match: { isDeleted: false },
            },
          ],
        },
      },
      //owner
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
                isDeleted: false,
                _id: new mongoose.Types.ObjectId(userId),
              },
            },
          ],
        },
      },
      //count reaction
      {
        $lookup: {
          from: REACTION_MODEL,
          localField: '_id',
          foreignField: 'commentId',
          as: 'reaction',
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
      //mention
      {
        $lookup: {
          from: FILES_MODEL,
          localField: 'fileId',
          foreignField: '_id',
          as: 'file',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      //owner
      {
        $unwind: {
          path: '$owner',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          owner: {
            $cond: {
              if: '$owner',
              then: '$owner',
              else: null,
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
        $unwind: {
          path: '$file',
          preserveNullAndEmptyArrays: true,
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
        $addFields: {
          countReaction: {
            $cond: {
              if: { $isArray: '$reaction' },
              then: { $size: '$reaction' },
              else: 0,
            },
          },
        },
      },
      {
        $addFields: {
          file: {
            $cond: {
              if: '$file',
              then: '$file',
              else: null,
            },
          },
        },
      },
    ]);
    const result = getComment && getComment.length ? getComment[0] : {};

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: 200,
      data: {
        comment: result,
      },
      message: COMMENT_SUCCESS_MESSAGES.CREATE_COMMENT_SUCCESS,
    });
  }

  async deleteComment(userId: string, commentId: string) {
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      throw new BadRequestException(
        COMMENT_ERROR_MESSAGES.COMMENT_ID_IS_NOT_MONGOID,
      );
    }
    const checkCommentOwner = await this.CommentModel.findOne({
      isDeleted: false,
      _id: commentId,
    });
    if (!checkCommentOwner) {
      throw new BadRequestException(COMMENT_ERROR_MESSAGES.COMMENT_NOT_FOUND);
    }
    if (userId.toString() !== checkCommentOwner.ownerId.toString()) {
      throw new BadRequestException(COMMENT_ERROR_MESSAGES.PERMISSION_FAIL);
    }
    await this.CommentModel.findOneAndUpdate(
      {
        isDeleted: false,
        _id: commentId,
      },
      {
        $set: { isDeleted: true },
      },
    );
    const replyFound = await this.CommentModel.find({
      parentId: commentId,
      isDeleted: false,
    });
    if (replyFound.length) {
      await this.CommentModel.updateMany(
        {
          parentId: commentId,
          isDeleted: false,
        },
        {
          isDeleted: true,
        },
      );
      await Promise.all(
        replyFound.map(async (el) => {
          await this.notificationService.removerNotificationCommentInPost(
            el._id,
          );
        }),
      );
    }

    await this.notificationService.removerNotificationCommentInPost(commentId);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: 200,
      data: {},
      message: COMMENT_SUCCESS_MESSAGES.DELETE_COMMENT_SUCCESS,
    });
  }
  async getCommentByPostId(
    userId: string,
    getCommentByPostIdInput: GetCommentByPostIdDto,
  ) {
    const { postId, limit, page } = getCommentByPostIdInput;
    const vLimit = limit && Number(limit) > 0 ? Number(limit) : 10;
    const vPage = page && Number(page) > 0 ? Number(page) : 1;
    const offset = (vPage - 1) * vLimit;
    const postFound = await this.postService.findPostByPostId(postId);
    if (!postFound) {
      throw new BadRequestException(POST_ERROR_MESSAGES.POST_NOT_FOUND);
    }
    const comment = await this.CommentModel.aggregate([
      {
        $match: {
          isDeleted: false,
          postId: new mongoose.Types.ObjectId(postId),
          parentId: null,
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
          as: 'checkIsOwner',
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
      //count reaction
      {
        $lookup: {
          from: REACTION_MODEL,
          localField: '_id',
          foreignField: 'commentId',
          as: 'reaction',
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
          foreignField: 'commentId',
          as: 'mentions',
          pipeline: [
            {
              $match: { isDeleted: false },
            },
          ],
        },
      },

      //count reply comment
      {
        $lookup: {
          from: COMMENT_MODEL,
          localField: '_id',
          foreignField: 'parentId',
          as: 'totalReplyCommentCount',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $count: 'count',
            },
          ],
        },
      },
      //check isLiked from user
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
          path: '$isReaction',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$totalReplyCommentCount',
          preserveNullAndEmptyArrays: true,
        },
      },

      //unwind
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
      // add fields
      {
        $addFields: {
          countReaction: {
            $cond: {
              if: { $isArray: '$reaction' },
              then: { $size: '$reaction' },
              else: 0,
            },
          },
        },
      },
      {
        $addFields: {
          totalReplyCommentCount: {
            $cond: {
              if: '$totalReplyCommentCount',
              then: '$totalReplyCommentCount.count',
              else: 0,
            },
          },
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
        $sort: { createdAt: -1 },
      },
      {
        $skip: offset,
      },
      {
        $limit: vLimit,
      },
    ]);
    const totalCount = await this.CommentModel.countDocuments({
      isDeleted: false,
      postId: new mongoose.Types.ObjectId(postId),
      parentId: null,
    });
    const pageDetail = paginatingFind(totalCount, vPage, vLimit);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { pageDetail, comments: comment },
      message: 'Get comment successfully.',
    });
  }

  async countCommentInDayByUserId(
    userId: string,
    firstDate: Date,
    lastDate: Date,
  ) {
    const comments = await this.CommentModel.countDocuments({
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
    return comments;
  }

  async getReplyComment(
    userId: string,
    getReplyCommentInput: GetReplyCommentDto,
  ) {
    const { commentId } = getReplyCommentInput;

    const comment = await this.CommentModel.aggregate([
      {
        $match: {
          isDeleted: false,
          parentId: new mongoose.Types.ObjectId(commentId),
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
          as: 'checkIsOwner',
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
      //count reaction
      {
        $lookup: {
          from: REACTION_MODEL,
          localField: '_id',
          foreignField: 'commentId',
          as: 'reaction',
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
          foreignField: 'commentId',
          as: 'mentions',
          pipeline: [
            {
              $match: { isDeleted: false },
            },
          ],
        },
      },

      //count reply comment
      {
        $lookup: {
          from: COMMENT_MODEL,
          localField: '_id',
          foreignField: 'parentId',
          as: 'totalReplyCommentCount',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $count: 'count',
            },
          ],
        },
      },
      //check isLiked from user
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
          path: '$isReaction',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$totalReplyCommentCount',
          preserveNullAndEmptyArrays: true,
        },
      },

      //unwind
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
      // add fields
      {
        $addFields: {
          countReaction: {
            $cond: {
              if: { $isArray: '$reaction' },
              then: { $size: '$reaction' },
              else: 0,
            },
          },
        },
      },
      {
        $addFields: {
          totalReplyCommentCount: {
            $cond: {
              if: '$totalReplyCommentCount',
              then: '$totalReplyCommentCount.count',
              else: 0,
            },
          },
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
        $sort: { createdAt: 1 },
      },
    ]);

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        comment,
      },
      message: 'Get reply comment successfully.',
    });
  }

  async updateComment(userId: string, updateCommentInput: UpdateCommentDto) {
    const { commentId, content } = updateCommentInput;
    const commentFound = await this.CommentModel.findOne({
      _id: commentId,
      isDeleted: false,
    });
    if (userId.toString() !== commentFound.ownerId.toString()) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    if (!commentFound.fileUrl && !content && !commentFound.stickerUrl) {
      throw new BadRequestException('Content is not empty.');
    }
    if (content === '' || content) {
      const updateDoc = await this.CommentModel.findOneAndUpdate(
        {
          _id: commentId,
          isDeleted: false,
        },
        {
          content,
        },
        { new: true },
      );
      if (!updateDoc) {
        throw new BadRequestException('Update comment error.');
      }
    }
    const getComment = await this.CommentModel.aggregate([
      {
        $match: {
          _id: commentFound._id,
          isDeleted: false,
        },
      },
      {
        $lookup: {
          from: MENTION_MODEL,
          localField: '_id',
          foreignField: 'commentId',
          as: 'mentions',
          pipeline: [
            {
              $match: { isDeleted: false },
            },
          ],
        },
      },
      //owner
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
                isDeleted: false,
                _id: new mongoose.Types.ObjectId(userId),
              },
            },
          ],
        },
      },
      //count reaction
      {
        $lookup: {
          from: REACTION_MODEL,
          localField: '_id',
          foreignField: 'commentId',
          as: 'reaction',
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
      //mention
      {
        $lookup: {
          from: FILES_MODEL,
          localField: 'fileId',
          foreignField: '_id',
          as: 'file',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      //owner
      {
        $unwind: {
          path: '$owner',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          owner: {
            $cond: {
              if: '$owner',
              then: '$owner',
              else: null,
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
        $unwind: {
          path: '$file',
          preserveNullAndEmptyArrays: true,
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
        $addFields: {
          countReaction: {
            $cond: {
              if: { $isArray: '$reaction' },
              then: { $size: '$reaction' },
              else: 0,
            },
          },
        },
      },
      {
        $addFields: {
          file: {
            $cond: {
              if: '$file',
              then: '$file',
              else: null,
            },
          },
        },
      },
    ]);
    const result = getComment && getComment.length ? getComment[0] : {};
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { comment: result },
      message: 'Edit comment successfully.',
    });
  }
}
