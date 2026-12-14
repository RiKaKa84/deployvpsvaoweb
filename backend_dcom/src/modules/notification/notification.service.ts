import {
  BadGatewayException,
  BadRequestException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { NOTIFICATION_MODEL } from './schemas/notification.schema';
import { Model } from 'mongoose';
import { NotificationDocument } from './interfaces/notification.interface';
import { CreateNotificationDto } from './dtos/create-notification.dto';
import { NOTIFICATION_TYPE } from './notification.constant';
import {
  GetNotificationDto,
  TypeNotification,
} from './dtos/get-notification.dto';

import * as mongoose from 'mongoose';
import { USER_MODEL } from '../users/schemas/user.schema';
import { POST_MODEL } from '../post/schemas/post.schema';
import { COMMENT_MODEL } from '../comment/schemas/comment.schema';
import { POST_NORMAL_MODEL } from '../post/schemas/posts/normal-post.schema';
import { POST_SHARE_MODEL } from '../post/schemas/posts/shared-post.schema';
import { CommonReturn, paginating } from 'src/common/helpers';
import { EReturnStatus, GLOBAL_MESSAGES } from 'src/common/common.constant';
import { REACTION_MODEL } from '../reaction/schemas/reaction.schema';
import { GetNotificationByIdDto } from './dtos/getnotification-by-id.dto';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { EmitCommand } from 'src/common/common.emit.command';
import { sendNewNotification } from '../gateway/dtos/send-new-notification.dto';

@Injectable()
export class NotificationService {
  constructor(
    @InjectModel(NOTIFICATION_MODEL)
    private readonly NotificationModel: Model<NotificationDocument>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async createNotification(createNotificationInput: CreateNotificationDto) {
    const { senderId, receiverId, postId, type, commentId, quantity } =
      createNotificationInput;

    const requirement: Record<string, any> = {};
    requirement.senderId = senderId;
    requirement.receiverId = receiverId;
    requirement.type = type;
    if (postId) {
      requirement.postId = postId;
    }
    if (commentId) {
      requirement.commentId = commentId;
    }
    if (quantity) {
      requirement.quantity = quantity;
    }
    const notification = await this.NotificationModel.create(requirement);
    const sendNewNotificationParam: sendNewNotification = {
      notificationId: notification._id,
      receiverId,
    };
    this.eventEmitter.emit(
      EmitCommand.NOTIFICATION_SEND_NEW_NOTIFICATION,
      sendNewNotificationParam,
    );
    return notification;
  }

  async removerNotification(
    receiverId: string,
    senderId: string,
    type: string,
  ) {
    return await this.NotificationModel.updateMany(
      {
        receiverId,
        isDeleted: false,
        type,
        senderId,
      },
      {
        isDeleted: true,
      },
    );
  }

  async removerNotificationInPost(
    receiverId: string,
    senderId: string,
    type: string,
    postId: string,
  ) {
    return await this.NotificationModel.updateMany(
      {
        receiverId,
        isDeleted: false,
        senderId,
        postId,
        type,
      },
      {
        isDeleted: true,
      },
    );
  }

  async removerNotificationCommentInPost(commentId: string) {
    return await this.NotificationModel.updateMany(
      {
        isDeleted: false,
        commentId,
        type: NOTIFICATION_TYPE.COMMENT_POST,
      },
      {
        isDeleted: true,
      },
    );
  }

  async getNotification(
    userId: string,
    getNotificationInput: GetNotificationDto,
  ) {
    const { page, limit, type } = getNotificationInput;
    const vLimit = limit && Number(limit) > 0 ? Number(limit) : 10;
    const vPage = page && Number(page) > 0 ? Number(page) : 1;
    const offset = (page - 1) * limit;
    const query: Record<string, any> = {};
    if (type === TypeNotification.UNREAD) {
      query.isClicked = false;
    }
    const [{ notification, totalCount }] =
      await this.NotificationModel.aggregate([
        {
          $facet: {
            notification: [
              {
                $match: {
                  isDeleted: false,
                  receiverId: new mongoose.Types.ObjectId(userId),
                  ...query,
                },
              },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'senderId',
                  foreignField: '_id',
                  as: 'senderUser',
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
                  from: POST_MODEL,
                  localField: 'postId',
                  foreignField: '_id',
                  as: 'post',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                    {
                      $lookup: {
                        from: POST_NORMAL_MODEL,
                        localField: '_id',
                        foreignField: 'postId',
                        as: 'postNormal',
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
                        from: POST_SHARE_MODEL,
                        localField: '_id',
                        foreignField: 'postId',
                        as: 'postShare',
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
                        foreignField: 'postId',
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
                      $unwind: {
                        path: '$postNormal',
                        preserveNullAndEmptyArrays: true,
                      },
                    },
                    {
                      $unwind: {
                        path: '$postShare',
                        preserveNullAndEmptyArrays: true,
                      },
                    },
                    {
                      $project: {
                        reaction: 0,
                      },
                    },
                  ],
                },
              },
              {
                $lookup: {
                  from: COMMENT_MODEL,
                  localField: 'commentId',
                  foreignField: '_id',
                  as: 'comment',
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
                $unwind: {
                  path: '$post',
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $unwind: {
                  path: '$comment',
                  preserveNullAndEmptyArrays: true,
                },
              },
              { $unwind: '$senderUser' },
              { $sort: { createdAt: -1 } },
              { $skip: offset },
              { $limit: vLimit },
              {
                $project: {
                  receiverId: 1,
                  senderUser: 1,
                  senderId: 1,
                  type: 1,
                  postId: 1,
                  commentId: 1,
                  quantity: 1,
                  isSeen: 1,
                  isClicked: 1,
                  isDeleted: 1,
                  createdAt: 1,
                  updatedAt: 1,
                  post: {
                    $cond: {
                      if: '$post',
                      then: '$post',
                      else: null,
                    },
                  },
                  comment: {
                    $cond: {
                      if: '$comment',
                      then: '$comment',
                      else: null,
                    },
                  },
                },
              },
            ],
            totalCount: [
              {
                $match: {
                  isDeleted: false,
                  receiverId: new mongoose.Types.ObjectId(userId),
                  ...query,
                },
              },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'senderId',
                  foreignField: '_id',
                  as: 'senderUser',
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
                $count: 'totalCount',
              },
            ],
          },
        },
      ]);
    await this.NotificationModel.updateMany(
      {
        receiverId: userId,
        isDeleted: false,
        isSeen: false,
      },
      {
        isSeen: true,
      },
    );
    const pageDetail = paginating(totalCount, vPage, vLimit);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { pageDetail, notification },
      message: 'Get notification successfully.',
    });
  }

  async getNotificationById(notificationId: string) {
    const notification = await this.NotificationModel.aggregate([
      {
        $match: {
          isDeleted: false,
          _id: new mongoose.Types.ObjectId(notificationId),
        },
      },
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'senderId',
          foreignField: '_id',
          as: 'senderUser',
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
          from: POST_MODEL,
          localField: 'postId',
          foreignField: '_id',
          as: 'post',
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
                foreignField: 'postId',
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
              $lookup: {
                from: POST_NORMAL_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'postNormal',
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
                from: POST_SHARE_MODEL,
                localField: '_id',
                foreignField: 'postId',
                as: 'postShare',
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
              $unwind: {
                path: '$postNormal',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: '$postShare',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                reaction: 0,
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: COMMENT_MODEL,
          localField: 'commentId',
          foreignField: '_id',
          as: 'comment',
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
        $unwind: {
          path: '$post',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$comment',
          preserveNullAndEmptyArrays: true,
        },
      },
      { $unwind: '$senderUser' },
      {
        $project: {
          receiverId: 1,
          senderUser: 1,
          senderId: 1,
          type: 1,
          postId: 1,
          commentId: 1,
                  quantity: 1,
          isSeen: 1,
          isClicked: 1,
          isDeleted: 1,
          createdAt: 1,
          updatedAt: 1,
          post: {
            $cond: {
              if: '$post',
              then: '$post',
              else: null,
            },
          },
          comment: {
            $cond: {
              if: '$comment',
              then: '$comment',
              else: null,
            },
          },
        },
      },
    ]);
    return notification[0];
  }

  async getCountNotification(userId: string) {
    const countNotification = await this.NotificationModel.countDocuments({
      receiverId: userId,
      isDeleted: false,
      isSeen: false,
    });

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        countNotification,
      },
      message: 'Get count notification successfully',
    });
  }

  async getCountNotificationSocket(userId: string) {
    const countNotification = await this.NotificationModel.countDocuments({
      receiverId: userId,
      isDeleted: false,
      isSeen: false,
    });

    return countNotification;
  }
  async getNotificationById2(
    userId: string,
    getNotificationByIdInput: GetNotificationByIdDto,
  ) {
    const { notificationId } = getNotificationByIdInput;
    const isOwner = await this.NotificationModel.findOne({
      _id: notificationId,
      receiverId: userId,
      isDeleted: false,
    });
    if (!isOwner) {
      throw new BadGatewayException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const notification = await this.getNotificationById(notificationId);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { notification },
      message: 'successfully',
    });
  }

  async deleteNotification(
    userId: string,
    getNotificationByIdInput: GetNotificationByIdDto,
  ) {
    const { notificationId } = getNotificationByIdInput;
    const isOwner = await this.NotificationModel.findOne({
      _id: notificationId,
      receiverId: userId,
      isDeleted: false,
    });
    if (!isOwner) {
      throw new BadGatewayException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    await this.NotificationModel.findByIdAndUpdate(notificationId, {
      isDeleted: true,
    });
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'deleted notification successfully.',
    });
  }

  async readAllNotification(userId: string) {
    await this.NotificationModel.updateMany(
      {
        receiverId: userId,
        isDeleted: false,
        isClicked: false,
      },
      {
        isClicked: true,
      },
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      message: 'success',
      data: {},
    });
  }

  async readNotificationById(
    userId: string,
    getNotificationByIdInput: GetNotificationByIdDto,
  ) {
    const { notificationId } = getNotificationByIdInput;
    const readNoti = await this.NotificationModel.findByIdAndUpdate(
      {
        _id: notificationId,
        isDeleted: false,
        isClicked: false,
      },
      {
        isClicked: true,
      },
      { new: true },
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { readNoti },
      message: 'read notification successfully',
    });
  }

  @OnEvent(EmitCommand.DELETE_NOTIFICATION_WHEN_DELETED_POST, { async: true })
  async deleteNotificationByPostId(postId: string) {
    return await this.NotificationModel.updateMany(
      {
        postId,
        isDeleted: false,
      },
      {
        isDeleted: true,
      },
    );
  }
}
