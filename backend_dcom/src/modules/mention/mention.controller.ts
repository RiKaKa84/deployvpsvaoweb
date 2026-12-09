import { Controller } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateMentionDto } from './dtos/create-mention.dto';
import { UpdateMentionDto } from './dtos/update-mention.dto';
import { MentionDocument } from './interfaces/mention.interface';
import { MENTION_MODEL } from './schemas/mention.schema';

@Controller('mention')
export class MentionController {
  constructor(
    @InjectModel(MENTION_MODEL)
    private readonly MentionModel: Model<MentionDocument>,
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
    }
    if (createMentionInput.commentId) {
      paramMention = createMentionInput.userId.map((el) => {
        return {
          userId: el,
          postId: createMentionInput.postId,
        };
      });
    }
    let isCheck = false;
    const listmention = await this.MentionModel.insertMany(paramMention);
    if (listmention && listmention.length) {
      isCheck = true;
    }
    return isCheck;
  }

  async updateMention(updateMentionInput: UpdateMentionDto) {
    let paramAddMention = [];
    let listmention = null;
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
        listmention = await this.MentionModel.insertMany(paramAddMention);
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
    }
    return true;
  }
}
