import {
  BadGatewayException,
  BadRequestException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ConversationDocument } from './interfaces/conversation.interface';
import { CONVERSATION_MODEL } from './schemas/conversation.schema';
import { CONVERSATION_USER_MODEL } from './schemas/conversation-user.schema';
import { ConversationUserDocument } from './interfaces/conversation-user.interface';
import { CONVERSATION_FILE_MODEL } from './schemas/conversation-file.schema';
import { ConversationFileDocument } from './interfaces/conversation-file.interface';
import { CreateConversationDto } from './dtos/create-conversation.dto';
import { SendMessageNewConversationDto } from './dtos/send-message-new-conversation.dto';
import { UsersService } from '../users/users.service';
import * as _ from 'lodash';
import * as mongoose from 'mongoose';
import {
  CONVERSATION_MESSAGE_ERROR,
  CONVERSATION_USER_TYPE,
} from './conversation.constant';
import {
  EReturnStatus,
  FILE_TYPES,
  GLOBAL_MESSAGES,
} from 'src/common/common.constant';
import { CommonReturn, paginating } from 'src/common/helpers';
import { FilePayloadDto, SendMessageDto } from './dtos/send-message.dto';
import { USER_MODEL } from '../users/schemas/user.schema';
import { FindConversationWhenSendMessageDto } from './dtos/find-conversation.dto';
import { GetListConversationDto } from './dtos/getListConversation.dto';
import { GetMessageByConversationId } from './dtos/get-message-by-conversation-id.dto';
import {
  FileTypes,
  MEDIA_ALBUM_ERROR_MESSAGES,
} from '../album-file/album-file.constants';
import {
  GetFileMediaMessageDto,
  TypeMediaMessage,
} from './dtos/get-file-media-message.dto';
import { OnEvent } from '@nestjs/event-emitter';
import { EmitCommand } from 'src/common/common.emit.command';
import { AutoCreateFriendConversationDto } from './dtos/auto-create-conversation.dto';
import { DeleteMessageByConversationUserDto } from './dtos/delete-message-by-conversation-user.dto';
import { DeleteMessageFileDto } from './dtos/delete-message-file.dto';
import { GetConversationIdByUserDto } from './dtos/get-conversation-id-byuser.dto';
import { BlockedConversationDto } from './dtos/blocked-conversation.dto';
@Injectable()
export class ConversationService {
  constructor(
    @InjectModel(CONVERSATION_MODEL)
    private readonly ConversationModel: Model<ConversationDocument>,
    @InjectModel(CONVERSATION_USER_MODEL)
    private readonly ConversationUserModel: Model<ConversationUserDocument>,
    @InjectModel(CONVERSATION_FILE_MODEL)
    private readonly ConversationFileModel: Model<ConversationFileDocument>,
    private readonly usersService: UsersService,
  ) {}
  async checkExistedConversation(userIds: string[]) {
    const conversation = await this.ConversationModel.findOne({
      userIds: { $all: userIds },
      isDeleted: false,
    });
    if (conversation && userIds.length !== conversation.userIds.length) {
      return null;
    }
    return conversation;
  }

  async createConversation(
    userId: string,
    createConversationInput: CreateConversationDto,
  ) {
    const { userIds } = createConversationInput;
    if (!userIds.includes(userId.toString())) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const checkIsConversation = await this.checkExistedConversation(userIds);
    if (!checkIsConversation) {
      const conversation = await this.ConversationModel.create({
        userIds,
        creatorId: userId,
      });
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.CREATED,
        data: { conversation },
        message: 'Create conversation successfully',
      });
    } else {
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        data: { conversation: checkIsConversation },
        message: 'Get conversation successfully.',
      });
    }
  }
  async sendMessageNewConversation(
    userSenderId: string,
    SendMessageNewConversationInput: SendMessageNewConversationDto,
  ) {
    const { userIds, file, message, type } = SendMessageNewConversationInput;
    if (!userIds.includes(userSenderId.toString())) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }

    const uniUserIds = _.uniq(userIds);
    const checkExistedConversation = await this.checkExistedConversation(
      uniUserIds,
    );
    let conversation = null;
    if (!checkExistedConversation) {
      const conversationPayload = {
        userIds: uniUserIds,
        creatorId: userSenderId,
      };
      conversation = await this.ConversationModel.create(conversationPayload);
    } else {
      conversation = checkExistedConversation;
    }
    if (!message && !file) {
      throw new BadRequestException(
        CONVERSATION_MESSAGE_ERROR.MESSAGE_AND_FILE_NOT_EMPTY,
      );
    }
    if (type === CONVERSATION_USER_TYPE.TEXT && !message) {
      throw new BadRequestException(
        CONVERSATION_MESSAGE_ERROR.MESSAGE_IN_TYPE_TEXT_NOT_EMPTY,
      );
    }
    if (type === CONVERSATION_USER_TYPE.FILE && !file) {
      throw new BadRequestException(
        CONVERSATION_MESSAGE_ERROR.FILE_IN_TYPE_FILE_NOT_EMPTY,
      );
    }
    const requirements: Record<string, any> = {};
    requirements.conversationId = conversation._id;
    requirements.type = type;
    requirements.userSenderId = userSenderId;
    if (message) {
      requirements.message = message;
    }
    const conversationUser = await this.ConversationUserModel.create({
      ...requirements,
    });
    if (file && file.length && type === CONVERSATION_USER_TYPE.FILE) {
      // const conversationFileParam = file.map((el) => {
      //   return {
      //     ...el,
      //     conversationUserId: conversationUser._id,
      //   };
      // });
      // await this.ConversationFileModel.insertMany(conversationFileParam);
      await this.createFilesNameConversation(file, conversationUser._id);
    }
    const conversationMessage = await this.getMessageByConverSationUserId(
      conversationUser._id,
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { message: conversationMessage },
      message: 'send message successfully.',
    });
  }

  async getMessageByConverSationUserId(conversationUserId: string) {
    const message = await this.ConversationUserModel.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(conversationUserId),
          isDeleted: false,
        },
      },
      {
        $lookup: {
          from: CONVERSATION_FILE_MODEL,
          localField: '_id',
          foreignField: 'conversationUserId',
          as: 'conversationFile',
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
    let result = null;
    if (message.length) {
      result = message[0];
    } else {
      result = {};
    }
    return result;
  }
  async sendMessage(userSenderId: string, sendMessageInput: SendMessageDto) {
    const { conversationId, file, message, type, stickerUrl } =
      sendMessageInput;

    const conversationFound = await this.ConversationModel.findOne({
      _id: conversationId,
      isDeleted: false,
    });
    if (!conversationFound) {
      throw new BadRequestException(
        CONVERSATION_MESSAGE_ERROR.CONVERSATION_ID_NOT_FOUND,
      );
    }
    let count = 0;
    conversationFound.userIds.forEach((el) => {
      if (el.toString() === userSenderId.toString()) {
        count++;
      }
    });
    if (!count) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }

    if (!message && (!file || (file && !file.length)) && !stickerUrl) {
      throw new BadRequestException(
        CONVERSATION_MESSAGE_ERROR.MESSAGE_AND_FILE_NOT_EMPTY,
      );
    }
    if (type === CONVERSATION_USER_TYPE.TEXT && !message && !stickerUrl) {
      throw new BadRequestException(
        CONVERSATION_MESSAGE_ERROR.MESSAGE_IN_TYPE_TEXT_NOT_EMPTY,
      );
    }
    if (type === CONVERSATION_USER_TYPE.FILE && !file) {
      throw new BadRequestException(
        CONVERSATION_MESSAGE_ERROR.FILE_IN_TYPE_FILE_NOT_EMPTY,
      );
    }

    const requirements: Record<string, any> = {};
    requirements.conversationId = conversationId;
    requirements.type = type;
    requirements.userSenderId = userSenderId;
    if (message) {
      requirements.message = message;
    }
    if (stickerUrl) {
      requirements.stickerUrl = stickerUrl;
    }
    const conversationUser = await this.ConversationUserModel.create({
      ...requirements,
    });
    if (file && file.length && type === CONVERSATION_USER_TYPE.FILE) {
      await this.createFilesNameConversation(file, conversationUser._id);
    }
    const result = await this.getMessageById(
      userSenderId,
      conversationUser._id,
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { message: result },
      message: 'send message successfully.',
    });
  }

  async getMessageById(userId: string, messageId: string) {
    const message = await this.ConversationUserModel.aggregate([
      {
        $match: {
          isDeleted: false,
          _id: new mongoose.Types.ObjectId(messageId),
        },
      },
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'userSenderId',
          foreignField: '_id',
          as: 'userSender',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
          ],
        },
      },
      { $unwind: { path: '$userSender' } },
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'userSenderId',
          foreignField: '_id',
          as: 'CheckIsOwner',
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
          from: CONVERSATION_FILE_MODEL,
          localField: '_id',
          foreignField: 'conversationUserId',
          as: 'conversationFile',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            { $sort: { createdAt: -1 } },
          ],
        },
      },
      {
        $unwind: {
          path: '$CheckIsOwner',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          isOwner: {
            $cond: {
              if: '$CheckIsOwner',
              then: true,
              else: false,
            },
          },
        },
      },
      {
        $project: {
          CheckIsOwner: 0,
        },
      },
    ]);
    let result = null;
    if (message.length) {
      result = message[0];
    } else {
      result = {};
    }
    return result;
  }

  async getListConversation(
    userId: string,
    getListConversationInput: GetListConversationDto,
  ) {
    const { page, limit } = getListConversationInput;
    const vPage = page && Number(page) > 0 ? Number(page) : 1;
    const vLimit = limit && Number(limit) > 0 ? Number(limit) : 1;
    const offset = (vPage - 1) * vLimit;
    const [{ listConversation, totalCount }] =
      await this.ConversationModel.aggregate([
        {
          $facet: {
            totalCount: [
              {
                $match: {
                  userIds: { $all: [new mongoose.Types.ObjectId(userId)] },
                  isDeleted: false,
                },
              },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'userIds',
                  foreignField: '_id',
                  as: 'userChat',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                        _id: { $ne: new mongoose.Types.ObjectId(userId) },
                      },
                    },
                  ],
                },
              },
              { $unwind: '$userChat' },
              {
                $lookup: {
                  from: CONVERSATION_USER_MODEL,
                  localField: '_id',
                  foreignField: 'conversationId',
                  as: 'conversationUser',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                    {
                      $lookup: {
                        from: CONVERSATION_FILE_MODEL,
                        localField: '_id',
                        foreignField: 'conversationUserId',
                        as: 'conversationFile',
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
                        localField: 'userSenderId',
                        foreignField: '_id',
                        as: 'checkIsOwner',
                        pipeline: [
                          {
                            $match: {
                              _id: new mongoose.Types.ObjectId(userId),
                            },
                          },
                        ],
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
                    { $project: { checkIsOwner: 0 } },
                    { $sort: { createdAt: -1 } },
                    { $limit: 1 },
                  ],
                },
              },
              {
                $unwind: {
                  path: '$conversationUser',
                  // preserveNullAndEmptyArrays: true,
                },
              },
              {
                $count: 'totalCount',
              },
            ],
            listConversation: [
              {
                $match: {
                  userIds: { $all: [new mongoose.Types.ObjectId(userId)] },
                  isDeleted: false,
                },
              },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'userIds',
                  foreignField: '_id',
                  as: 'userChat',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                        _id: { $ne: new mongoose.Types.ObjectId(userId) },
                      },
                    },
                  ],
                },
              },
              { $unwind: '$userChat' },
              {
                $lookup: {
                  from: CONVERSATION_USER_MODEL,
                  localField: '_id',
                  foreignField: 'conversationId',
                  as: 'conversationUser',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                    {
                      $lookup: {
                        from: CONVERSATION_FILE_MODEL,
                        localField: '_id',
                        foreignField: 'conversationUserId',
                        as: 'conversationFile',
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
                        localField: 'userSenderId',
                        foreignField: '_id',
                        as: 'checkIsOwner',
                        pipeline: [
                          {
                            $match: {
                              _id: new mongoose.Types.ObjectId(userId),
                            },
                          },
                        ],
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
                    { $project: { checkIsOwner: 0 } },
                    { $sort: { createdAt: -1 } },
                    { $limit: 1 },
                  ],
                },
              },
              {
                $unwind: {
                  path: '$conversationUser',
                  // preserveNullAndEmptyArrays: true,
                },
              },
              {
                $addFields: {
                  conversationUser: {
                    $cond: {
                      if: '$conversationUser',
                      then: '$conversationUser',
                      else: null,
                    },
                  },
                },
              },
              {
                $addFields: {
                  sortDate: {
                    $cond: {
                      if: '$conversationUser',
                      then: '$conversationUser.createdAt',
                      else: '$createdAt',
                    },
                  },
                },
              },
              { $sort: { sortDate: -1 } },
              { $skip: offset },
              { $limit: vLimit },
              {
                $lookup: {
                  from: CONVERSATION_USER_MODEL,
                  localField: '_id',
                  foreignField: 'conversationId',
                  as: 'countMessageUser',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                        userSenderId: {
                          $ne: new mongoose.Types.ObjectId(userId),
                        },
                        isSeen: false,
                      },
                    },
                  ],
                },
              },
              {
                $addFields: {
                  countNewMessage: {
                    $cond: {
                      if: { $isArray: '$countMessageUser' },
                      then: { $size: '$countMessageUser' },
                      else: 0,
                    },
                  },
                },
              },
              {
                $project: {
                  countMessageUser: 0,
                },
              },
            ],
          },
        },
      ]);
    const allConversation = await this.ConversationModel.find({
      userIds: { $all: [new mongoose.Types.ObjectId(userId)] },
      isDeleted: false,
    });
    if (allConversation.length) {
      const listConversationIds = allConversation.map((el) => el._id);
      await this.ConversationUserModel.updateMany(
        {
          conversationId: { $in: listConversationIds },
          isDeleted: false,
          userSenderId: { $ne: new mongoose.Types.ObjectId(userId) },
          isSeenOutSide: false,
        },
        {
          isSeenOutSide: true,
        },
      );
    }
    const pageDetail = paginating(totalCount, vPage, vLimit);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { pageDetail, listConversation },
      message: 'get list conversation successfully',
    });
  }

  async findConversationWhenSendMessage(
    userId: string,
    findConversationWhenSendMessageInput: FindConversationWhenSendMessageDto,
  ) {
    const { receiverId } = findConversationWhenSendMessageInput;
    const receiverFound = await this.usersService.findUserById(receiverId);
    if (!receiverFound) {
      throw new BadRequestException('Receiver user not found.');
    }
    const userIds = [userId, receiverId];
    const uniUserIds = _.uniq(userIds);
    const conversation = await this.checkExistedConversation(uniUserIds);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { conversation },
      message: 'find conversation when send message successfully.',
    });
  }

  async getMessageByConversationId(
    userId: string,
    getMessageByConversationInput: GetMessageByConversationId,
  ) {
    const { limit, page, conversationId } = getMessageByConversationInput;
    const conversationFound = await this.ConversationModel.findOne({
      _id: conversationId,
      isDeleted: false,
    });
    if (!conversationFound) {
      throw new BadGatewayException('Conversation not found.');
    }
    let userReceiverMessageId = null;
    conversationFound.userIds.map((el) => {
      if (el.toString() !== userId.toString()) {
        userReceiverMessageId = el;
      }
    });

    if (!userReceiverMessageId) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const userReceiverMessage = await this.usersService.findUserById(
      userReceiverMessageId,
    );
    const vPage = page && Number(page) > 0 ? Number(page) : 1;
    const vLimit = page && Number(page) > 0 ? Number(limit) : 10;
    const offset = (page - 1) * limit;
    const [{ messages, totalCount }] =
      await this.ConversationUserModel.aggregate([
        {
          $facet: {
            totalCount: [
              {
                $match: {
                  // isDeleted: false,
                  conversationId: new mongoose.Types.ObjectId(conversationId),
                },
              },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'userSenderId',
                  foreignField: '_id',
                  as: 'userSender',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },
                  ],
                },
              },
              { $unwind: { path: '$userSender' } },
              {
                $count: 'totalCount',
              },
            ],
            messages: [
              {
                $match: {
                  // isDeleted: false,
                  conversationId: new mongoose.Types.ObjectId(conversationId),
                },
              },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'userSenderId',
                  foreignField: '_id',
                  as: 'userSender',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                      },
                    },

                    {
                      $project: {
                        password: 0,
                      },
                    },
                  ],
                },
              },
              { $unwind: { path: '$userSender' } },
              { $sort: { createdAt: -1 } },
              { $skip: offset },
              { $limit: vLimit },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'userSenderId',
                  foreignField: '_id',
                  as: 'CheckIsOwner',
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
                  from: CONVERSATION_FILE_MODEL,
                  localField: '_id',
                  foreignField: 'conversationUserId',
                  as: 'conversationFile',
                  pipeline: [
                    {
                      $match: {
                        // isDeleted: false,
                      },
                    },
                    { $sort: { createdAt: -1 } },
                  ],
                },
              },
              {
                $unwind: {
                  path: '$CheckIsOwner',
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $addFields: {
                  isOwner: {
                    $cond: {
                      if: '$CheckIsOwner',
                      then: true,
                      else: false,
                    },
                  },
                },
              },
              {
                $project: {
                  CheckIsOwner: 0,
                },
              },
            ],
          },
        },
      ]);
    await this.ConversationUserModel.updateMany(
      {
        conversationId,
        userSenderId: { $ne: new mongoose.Types.ObjectId(userId) },
        isDeleted: false,
        isSeen: false,
      },
      { isSeen: true, isSeenOutSide: true },
    );
    const pageDetail = paginating(totalCount, vPage, vLimit);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { pageDetail, messages: messages.reverse(), userReceiverMessage },
      message: 'Get message by conversationId successfully.',
    });
  }
  async findConversationById(conversationId: string) {
    return await this.ConversationModel.findOne({
      _id: conversationId,
      isDeleted: false,
    });
  }

  async createFilesNameConversation(
    filePayloadInput: FilePayloadDto[],
    conversationUserId: string,
  ) {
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
        conversationUserId,
      };

      return requirement;
    });

    return await this.ConversationFileModel.insertMany(requirements);
  }

  async getCountMessage(userId: string) {
    const countMessage = await this.ConversationModel.aggregate([
      {
        $match: {
          isDeleted: false,
          userIds: { $all: [new mongoose.Types.ObjectId(userId)] },
        },
      },
      {
        $lookup: {
          from: CONVERSATION_USER_MODEL,
          localField: '_id',
          foreignField: 'conversationId',
          as: 'conversationUser',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                userSenderId: { $ne: new mongoose.Types.ObjectId(userId) },
                isSeenOutSide: false,
              },
            },
          ],
        },
      },
      {
        $addFields: {
          isSeenOutSide: {
            $cond: {
              if: { $isArray: '$conversationUser' },
              then: { $size: '$conversationUser' },
              else: '0',
            },
          },
        },
      },
    ]);
    let count = 0;
    if (countMessage && countMessage.length) {
      countMessage.forEach((el) => {
        if (el.isSeenOutSide > 0) {
          count += 1;
        }
      });
    }

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        countMessage: count,
      },
      message: 'Get count message successfully',
    });
  }

  async getCountMessageSocket(userId: string) {
    const countMessage = await this.ConversationModel.aggregate([
      {
        $match: {
          isDeleted: false,
          userIds: { $all: [new mongoose.Types.ObjectId(userId)] },
        },
      },
      {
        $lookup: {
          from: CONVERSATION_USER_MODEL,
          localField: '_id',
          foreignField: 'conversationId',
          as: 'conversationUser',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                userSenderId: { $ne: new mongoose.Types.ObjectId(userId) },
                isSeenOutSide: false,
              },
            },
          ],
        },
      },
      {
        $addFields: {
          isSeenOutSide: {
            $cond: {
              if: { $isArray: '$conversationUser' },
              then: { $size: '$conversationUser' },
              else: '0',
            },
          },
        },
      },
    ]);
    let count = 0;
    if (countMessage && countMessage.length) {
      countMessage.forEach((el) => {
        if (el.isSeenOutSide > 0) {
          count += 1;
        }
      });
    }
    return count;
  }

  async getFileMediaMessage(
    userId: string,
    getFileMediaMessageInput: GetFileMediaMessageDto,
  ) {
    const { conversationId, type } = getFileMediaMessageInput;
    const conversationFound = await this.ConversationModel.findOne({
      _id: conversationId,
      isDeleted: false,
    });
    if (!conversationFound) {
      throw new BadRequestException('Conversation not found');
    }
    let count = 0;
    conversationFound.userIds.forEach((el) => {
      if (el.toString() === userId.toString()) {
        count++;
      }
    });
    if (!count) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }

    let query = null;
    if (type === TypeMediaMessage.MEDIA) {
      query = {
        $or: [
          {
            type: 'IMAGE',
          },
          {
            type: 'VIDEO',
          },
        ],
      };
    } else {
      query = {
        $and: [{ type: { $ne: 'IMAGE' } }, { type: { $ne: 'VIDEO' } }],
      };
    }
    const file = await this.ConversationUserModel.aggregate([
      {
        $match: {
          isDeleted: false,
          conversationId: new mongoose.Types.ObjectId(conversationId),
          type: CONVERSATION_USER_TYPE.FILE,
        },
      },
      {
        $lookup: {
          from: CONVERSATION_FILE_MODEL,
          localField: '_id',
          foreignField: 'conversationUserId',
          as: 'conversationFile',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                ...query,
              },
            },
          ],
        },
      },
      {
        $unwind: '$conversationFile',
      },
    ]);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        totalDocs: file.length,
        conversationFile: file,
      },
    });
  }

  @OnEvent(EmitCommand.CONVERSATION_CREATE_WHEN_ACCEPT_FRIEND, { async: true })
  async autoCreateConversationWhenAddFriend(
    autoCreateFriendConversationInput: AutoCreateFriendConversationDto,
  ) {
    const { userIds, creatorId } = autoCreateFriendConversationInput;
    const checkIsConversation = await this.checkExistedConversation(userIds);
    if (!checkIsConversation) {
      const conversation = await this.ConversationModel.create({
        userIds,
        creatorId,
      });
      return true;
    } else {
      return true;
    }
  }

  async deleteMessageByConversationUserId(
    userId: string,
    deleteMessageByConversationUserInput: DeleteMessageByConversationUserDto,
  ) {
    const { conversationUserId } = deleteMessageByConversationUserInput;
    const checkIsOwner = await this.ConversationUserModel.findOne({
      _id: conversationUserId,
      userSenderId: userId,
      isDeleted: false,
    });
    if (!checkIsOwner) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const updateDoc = await this.ConversationUserModel.findOneAndUpdate(
      { _id: conversationUserId, isDeleted: false },
      {
        isDeleted: true,
      },
      {
        new: true,
      },
    );
    if (!updateDoc) {
      throw new BadGatewayException('Delete message error.');
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'delete message successfully.',
    });
  }

  async deleteMessageFile(
    userId: string,
    deleteMessageFileInput: DeleteMessageFileDto,
  ) {
    const { conversationFileId } = deleteMessageFileInput;
    const conversationFile = await this.ConversationFileModel.findOne({
      _id: conversationFileId,
      isDeleted: false,
    });
    if (!conversationFile) {
      throw new BadRequestException('conversationFileId not found.');
    }
    const conversationUser = await this.ConversationUserModel.findOne({
      _id: conversationFile.conversationUserId,
      isDeleted: false,
      userSenderId: userId,
    });
    if (!conversationUser) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const docUpdate = await this.ConversationFileModel.findOneAndUpdate(
      { _id: conversationFileId },
      { isDeleted: true },
      { new: true },
    );
    if (!docUpdate) {
      throw new BadRequestException('Delete message file error.');
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Delete message file successfully.',
    });
  }

  async getConversationIdByUser(
    userId: string,
    getConversationIdByUserInput: GetConversationIdByUserDto,
  ) {
    const { userQueryId } = getConversationIdByUserInput;
    const conversationFound = await this.ConversationModel.findOne({
      $or: [
        { userIds: [userId, userQueryId] },
        { userIds: [userQueryId, userId] },
      ],
      isDeleted: false,
    });
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { conversationFound },
      message: 'Get conversation successfully.',
    });
  }

  @OnEvent(EmitCommand.BLOCKED_CONVERSATION, { async: true })
  async blockedConversation(blockedConversationInput: BlockedConversationDto) {
    const { receiverId, senderId } = blockedConversationInput;
    return await this.ConversationModel.findOneAndUpdate(
      {
        userIds: [
          new mongoose.Types.ObjectId(receiverId),
          new mongoose.Types.ObjectId(senderId),
        ],
      },
      {
        isBlocked: true,
      },
      { new: true },
    );
  }

  @OnEvent(EmitCommand.UNBLOCKED_CONVERSATION, { async: true })
  async unblockedConversation(
    blockedConversationInput: BlockedConversationDto,
  ) {
    const { receiverId, senderId } = blockedConversationInput;
    return await this.ConversationModel.findOneAndUpdate(
      {
        userIds: [
          new mongoose.Types.ObjectId(receiverId),
          new mongoose.Types.ObjectId(senderId),
        ],
      },
      {
        isBlocked: false,
      },
      { new: true },
    );
  }

  async updateBlock() {
    await this.ConversationModel.updateMany({}, { isBlocked: false });
  }
}
