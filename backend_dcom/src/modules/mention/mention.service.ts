import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateMentionDto } from './dtos/create-mention.dto';
import { UpdateMentionDto } from './dtos/update-mention.dto';
import { MentionDocument } from './interfaces/mention.interface';
import { MENTION_MODEL } from './schemas/mention.schema';
import { NotificationService } from '../notification/notification.service';
import { NOTIFICATION_TYPE } from '../notification/notification.constant';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EmitCommand } from 'src/common/common.emit.command';

@Injectable()
export class MentionService {
  constructor(
    @InjectModel(MENTION_MODEL)
    private readonly MentionModel: Model<MentionDocument>,
    private readonly notificationService: NotificationService,
    private readonly eventEmit: EventEmitter2,
  ) {}
  async createMention(createMentionInput: CreateMentionDto) {
    let paramMention;
    if (createMentionInput.postId) {
      paramMention = createMentionInput.userId.map((el) => {
        return {
          userId: el,
          postId: createMentionInput.postId,
        };
      });
      let notificationParam = [];
      createMentionInput.userId.map((el) => {
        notificationParam.push({
          receiverId: el,
          senderId: createMentionInput.senderId,
          postId: createMentionInput.postId,
          type: NOTIFICATION_TYPE.MENTION,
        });
      });
      await Promise.all(
        notificationParam.map(async (el) => {
          await this.notificationService.createNotification(el);
        }),
      );
      Promise.all(
        createMentionInput.userId.map((el) => {
          this.eventEmit.emit(EmitCommand.NOTIFICATION_GET_NEW_COUNT, {
            receiverId: el,
          });
        }),
      );
    }
    if (createMentionInput.commentId) {
      paramMention = createMentionInput.userId.map((el) => {
        return {
          userId: el,
          commentId: createMentionInput.commentId,
        };
      });
    }
    let isCheck = false;
    const listMention = await this.MentionModel.insertMany(paramMention);
    if (listMention && listMention.length) {
      isCheck = true;
    }
    return isCheck;
  }
  async updateMention(updateMentionInput: UpdateMentionDto) {
    let paramAddMention = [];
    let listMention = null;
    if (updateMentionInput.postId) {
      if (updateMentionInput.addUserMentions.length) {
        const mentionFound = await this.MentionModel.find({
          postId: updateMentionInput.postId,
          isDeleted: false,
        }).select('userId');
        updateMentionInput.addUserMentions.forEach((el) => {
          let dem = 0;
          mentionFound.map((item) => {
            console.log(item.userId.toString(), el.toString());
            if (item.userId.toString() === el.toString()) {
              dem++;
            }
          });
          if (!dem) {
            paramAddMention.push({
              userId: el,
              postId: updateMentionInput.postId,
            });
          }
        });
        listMention = await this.MentionModel.insertMany(paramAddMention);
      }

      if (updateMentionInput.removeUserMentions.length) {
        await this.MentionModel.updateMany(
          {
            postId: updateMentionInput.postId,
            userId: { $in: updateMentionInput.removeUserMentions },
            isDeleted: false,
          },
          { isDeleted: true },
        );
      }
    }
    if (updateMentionInput.commentId) {
      //todo
      if (updateMentionInput.addUserMentions.length) {
        const mentionFound = await this.MentionModel.find({
          commentId: updateMentionInput.commentId,
          isDeleted: false,
        }).select('userId');

        updateMentionInput.addUserMentions.forEach((el) => {
          let dem = 0;
          mentionFound.map((item) => {
            if (item.userId.toString() === el.toString()) {
              dem++;
            }
          });
          if (!dem) {
            paramAddMention.push({
              userId: el,
              commentId: updateMentionInput.commentId,
            });
          }
        });
        listMention = await this.MentionModel.insertMany(paramAddMention);
      }

      if (updateMentionInput.removeUserMentions.length) {
        await this.MentionModel.updateMany(
          {
            commentId: updateMentionInput.commentId,
            userId: { $in: updateMentionInput.removeUserMentions },
            isDeleted: false,
          },
          { isDeleted: true },
        );
      }
    }
    return true;
  }
}
