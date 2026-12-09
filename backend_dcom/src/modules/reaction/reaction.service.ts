import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EReturnStatus } from 'src/common/common.constant';
import { CommonReturn } from 'src/common/helpers';
import { PostService } from '../post/post.service';
import { UsersService } from '../users/users.service';
import { ReactionDocument } from './interfaces/reaction.interface';
import { ReactionOn, REACTION_SUCCESS_MESSAGES } from './reaction.constants';
import { CreateReactionDto } from './schemas/create-reaction.dto';
import { REACTION_MODEL } from './schemas/reaction.schema';
import { NotificationService } from '../notification/notification.service';
import { CreateNotificationDto } from '../notification/dtos/create-notification.dto';
import { NOTIFICATION_TYPE } from '../notification/notification.constant';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EmitCommand } from 'src/common/common.emit.command';

@Injectable()
export class ReactionService {
  constructor(
    @InjectModel(REACTION_MODEL)
    private readonly ReactModel: Model<ReactionDocument>,
    private readonly notificationService: NotificationService,
    private readonly postService: PostService,
    private readonly eventEmitter: EventEmitter2,
  ) {}
  async createReaction(userId: string, createReactionDto: CreateReactionDto) {
    const { on, type, postId, commentId } = createReactionDto;

    const requirement: Record<string, unknown> = {
      ownerId: userId,
    };

    if (on) {
      requirement.on = on;
    }
    if (on === ReactionOn.POST) {
      requirement.postId = postId;
    }
    if (on === ReactionOn.COMMENT) {
      requirement.commentId = commentId;
    }

    const reactionExisted = await this.ReactModel.findOne({
      ...requirement,
      isDeleted: false,
    });
    if (reactionExisted) {
      await this.ReactModel.findOneAndUpdate(
        {
          ...requirement,
          isDeleted: false,
        },
        {
          isDeleted: true,
        },
        {
          new: true,
          rawResult: true,
        },
      );
      if (reactionExisted.type === type) {
        if (on === ReactionOn.POST) {
          const postFound = await this.postService.findPostByPostId(postId);
          await this.notificationService.removerNotificationInPost(
            postFound.ownerId,
            userId,
            NOTIFICATION_TYPE.LIKE_POST,
            postId,
          );
        }
        return CommonReturn({
          data: {},
          status: EReturnStatus.SUCCESS,
          statusCode: 200,
          message: REACTION_SUCCESS_MESSAGES.REMOVE_REACTION_SUCCESS,
        });
      }
    }

    if (type) {
      requirement.type = type;
    }
    const reaction = await this.ReactModel.create(requirement);
    if (on === ReactionOn.POST) {
      const postFound = await this.postService.findPostByPostId(postId);
      if (postFound.ownerId.toString() !== userId.toString()) {
        const notificationParam: CreateNotificationDto = {
          senderId: userId,
          receiverId: postFound.ownerId,
          type: NOTIFICATION_TYPE.LIKE_POST,
          postId,
        };
        await this.notificationService.createNotification(notificationParam);
        this.eventEmitter.emit(EmitCommand.NOTIFICATION_GET_NEW_COUNT, {
          receiverId: postFound.ownerId,
        });
      }
    }
    return CommonReturn({
      data: {
        reaction,
      },
      status: EReturnStatus.SUCCESS,
      statusCode: 200,
      message: REACTION_SUCCESS_MESSAGES.CREATE_REATION_SUCCESS,
    });
  }

  async countReactionInDayByUserId(
    userId: string,
    firstDate: Date,
    lastDate: Date,
  ) {
    const reaction = await this.ReactModel.countDocuments({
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
    return reaction;
  }
}
