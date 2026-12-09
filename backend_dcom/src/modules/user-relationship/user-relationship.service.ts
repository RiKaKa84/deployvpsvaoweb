import {
  BadRequestException,
  HttpStatus,
  Inject,
  Injectable,
  forwardRef,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EReturnStatus, RETURN_STATUS } from 'src/common/common.constant';
import { CommonReturn, paginating } from 'src/common/helpers';
import { UsersService } from '../users/users.service';
import {
  AcceptFriendRequestDto,
  ReceiverIdDto,
  RefuseFriendRequestDto,
  SenderIdDto,
} from './dtos/accept-request-friend.dto';
import { CreateFriendRequestDto } from './dtos/create-friend-request.dto';
import { RecentAddedFriendsDto } from './dtos/recent-added-friends.dto';
import { RemoveFriendRequestDto } from './dtos/remove-friend-request.dto';
import { FriendRequestDocument } from './interfaces/friend-request.interface';
import { UserRelationshipDocument } from './interfaces/user-relationship.interface';
import { FRIEND_REQUEST_MODEL } from './schemas/friend-request.schema';
import { USER_RELATIONSHIP_MODEL } from './schemas/user-relationship.schema';
import {
  FriendRequest,
  UserRelationship,
  USER_REQUEST_SUCCESS_MESSAGES,
  USER_REQUEST_ERROR_MESSAGES,
} from './user-relationship.constant';
import * as mongoose from 'mongoose';
import { PendingFriendDto } from './dtos/pending-friend.dto';
import { GetListFriendsDto, UserParamDto } from './dtos/get-list-friend.dto';
import {
  USER_ERROR_MESSAGES,
  UserResponseString,
} from '../users/user.constants';
import * as _ from 'lodash';
import { USER_MODEL } from '../users/schemas/user.schema';
import { GetBlockedUserDto } from './dtos/get-blocked-user.dto';
import {
  BlockedFriendDto,
  CheckIsBlockedDto,
  UnBlockedFriendDto,
} from './dtos/blocked-user.dto';
import { NOTIFICATION_TYPE } from '../notification/notification.constant';
import { CreateNotificationDto } from '../notification/dtos/create-notification.dto';
import { NotificationService } from '../notification/notification.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EmitCommand } from 'src/common/common.emit.command';
import { AutoCreateFriendConversationDto } from '../conversation/dtos/auto-create-conversation.dto';
import { GetRandomPeopleDto } from './dtos/get-random-people.dto';
import { BlockedConversationDto } from '../conversation/dtos/blocked-conversation.dto';
@Injectable()
export class UserRelationshipService {
  constructor(
    @InjectModel(FRIEND_REQUEST_MODEL)
    private readonly FriendRequestModel: Model<FriendRequestDocument>,
    @InjectModel(USER_RELATIONSHIP_MODEL)
    private readonly UserRelationshipModel: Model<UserRelationshipDocument>,
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
    private readonly notificationService: NotificationService,
    private readonly eventEmit: EventEmitter2,
  ) {}
  async createFriendRequest(
    userId: string,
    createFriendRequestDto: CreateFriendRequestDto,
  ) {
    const { receiverId } = createFriendRequestDto;
    const userReceiverFound = await this.usersService.findUserById(receiverId);
    if (!userReceiverFound) {
      throw new BadRequestException('ReceiverId not found');
    }
    if (userId.toString() === receiverId.toString()) {
      throw new BadRequestException('You can not be friend your self.');
    }

    const friendRequestExisted = await this.findOneFriendRequest({
      senderId: userId,
      receiverId,
    });

    if (friendRequestExisted) {
      throw new BadRequestException('Request friend existed.');
    }
    const checkBeFriend = await this.checkBeFriend({
      userId1: userId,
      userId2: receiverId,
    });
    if (checkBeFriend) {
      throw new BadRequestException(
        'You can not make a request once you are friends.',
      );
    }
    const checkFriendBlocked = await this.checkFriendBlocked({
      userId1: userId,
      userId2: receiverId,
    });
    if (checkFriendBlocked) {
      throw new BadRequestException('User blocked');
    }
    const friendRequest = await this.FriendRequestModel.create({
      senderId: userId,
      receiverId,
    });

    if (!friendRequest) {
      throw new BadRequestException('Can not create friend request.');
    }
    //notification
    const notificationParam: CreateNotificationDto = {
      senderId: userId,
      receiverId,
      type: NOTIFICATION_TYPE.FRIEND_REQUEST,
    };
    await this.notificationService.createNotification(notificationParam);
    this.eventEmit.emit(EmitCommand.NOTIFICATION_GET_NEW_COUNT, { receiverId });
    return CommonReturn({
      data: {
        friendRequest,
      },
      statusCode: 201,
      status: EReturnStatus.SUCCESS,
      message: USER_REQUEST_SUCCESS_MESSAGES.CREATE_FRIEND_REQUEST_SUCCESS,
    });
  }

  async findOneFriendRequest({
    senderId,
    receiverId,
  }: {
    senderId: string;
    receiverId: string;
  }) {
    return await this.FriendRequestModel.findOne({
      isDeleted: false,
      $or: [
        { senderId, receiverId },
        { senderId: receiverId, receiverId: senderId },
      ],
    });
  }
  async checkPendingFriend({ senderId, receiverId }) {
    return await this.FriendRequestModel.findOne({
      isDeleted: false,
      senderId,
      receiverId,
    });
  }
  async acceptFriendRequest({
    userId,
    acceptFriendRequestDto,
  }: {
    userId: string;
    acceptFriendRequestDto: AcceptFriendRequestDto;
  }) {
    const { friendRequestId } = acceptFriendRequestDto;

    const friendRequest =
      await this.FriendRequestModel.findOne<FriendRequestDocument>({
        isDeleted: false,
        _id: friendRequestId,
        receiverId: userId,
        type: FriendRequest.PENDING,
      });

    if (!friendRequest) {
      throw new BadRequestException('Friend Request not existed.');
    }

    await this.FriendRequestModel.deleteMany({
      isDeleted: true,
      receiverId: userId,
      senderId: friendRequest.senderId,
      type: FriendRequest.IGNORED,
    });
    const { senderId, receiverId } = friendRequest;
    const checkFriend = await this.checkBeFriend({
      userId1: senderId.toString(),
      userId2: receiverId.toString(),
    });

    if (checkFriend) {
      throw new BadRequestException('Be friend.');
    }
    const checkFriendBlocked = await this.checkFriendBlocked({
      userId1: senderId.toString(),
      userId2: receiverId.toString(),
    });
    if (checkFriendBlocked) {
      throw new BadRequestException('user blocked');
    }
    const [relationship] = await Promise.all([
      this.UserRelationshipModel.create({
        users: [senderId, receiverId],
      }),
      await this.FriendRequestModel.findOneAndUpdate(
        { isDeleted: false, _id: friendRequestId, receiverId: userId },
        {
          isDeleted: true,
          type: FriendRequest.ACCEPT,
        },
        { new: true },
      ),
    ]);
    if (!relationship) {
      throw new BadRequestException('Can not create relationship.');
    }
    //CONVERSATION
    const conversation: AutoCreateFriendConversationDto = {
      creatorId: receiverId,
      userIds: [senderId, receiverId],
    };
    this.eventEmit.emit(
      EmitCommand.CONVERSATION_CREATE_WHEN_ACCEPT_FRIEND,
      conversation,
    );

    await this.notificationService.removerNotification(
      userId,
      senderId,
      NOTIFICATION_TYPE.FRIEND_REQUEST,
    );

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: 201,
      data: {
        relationship,
      },
      message: USER_REQUEST_SUCCESS_MESSAGES.CREATE_RELATIONSHIP_SUCCESS,
    });
  }

  async acceptFriendRequestByUserId(
    receiverId: string,
    senderIdDto: SenderIdDto,
  ) {
    const { senderId } = senderIdDto;
    const checkFriend = await this.checkBeFriend({
      userId1: senderId.toString(),
      userId2: receiverId.toString(),
    });

    if (checkFriend) {
      throw new BadRequestException('Be friend.');
    }
    const checkFriendBlocked = await this.checkFriendBlocked({
      userId1: senderId.toString(),
      userId2: receiverId.toString(),
    });
    if (checkFriendBlocked) {
      throw new BadRequestException('user blocked');
    }
    const [relationship] = await Promise.all([
      this.UserRelationshipModel.create({
        users: [senderId, receiverId],
      }),
      await this.FriendRequestModel.findOneAndUpdate(
        { isDeleted: false, receiverId, senderId },
        {
          isDeleted: true,
          type: FriendRequest.ACCEPT,
        },
        { new: true },
      ),
    ]);
    if (!relationship) {
      throw new BadRequestException('Can not create relationship.');
    }

    const conversation: AutoCreateFriendConversationDto = {
      creatorId: receiverId,
      userIds: [senderId, receiverId],
    };
    this.eventEmit.emit(
      EmitCommand.CONVERSATION_CREATE_WHEN_ACCEPT_FRIEND,
      conversation,
    );

    await this.notificationService.removerNotification(
      receiverId,
      senderId,
      NOTIFICATION_TYPE.FRIEND_REQUEST,
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: 201,
      data: {
        relationship,
      },
      message: USER_REQUEST_SUCCESS_MESSAGES.CREATE_RELATIONSHIP_SUCCESS,
    });
  }

  async blockedUser(userId: string, blockedFriendInput: BlockedFriendDto) {
    const userFound = await this.usersService.findUserById(userId);
    if (!userFound || !userFound._id) {
      throw new BadRequestException('userId not found');
    }
    const userBlockedFound = await this.usersService.findUserById(
      blockedFriendInput.blockedId,
    );
    if (!userBlockedFound || !userBlockedFound._id) {
      throw new BadRequestException('blockedId not found');
    }
    const isCheckBlocked = await this.checkFriendBlocked({
      userId1: userId,
      userId2: blockedFriendInput.blockedId,
    });
    if (isCheckBlocked) {
      throw new BadRequestException('user blocked !');
    }

    const isCheckFriend = await this.checkBeFriend({
      userId1: userId,
      userId2: blockedFriendInput.blockedId,
    });
    if (isCheckFriend) {
      const blockedUser = await this.UserRelationshipModel.findOneAndUpdate(
        {
          isDeleted: false,
          users: { $all: [userId, blockedFriendInput.blockedId] },
          isBlocked: { $ne: true },
        },
        {
          isBlocked: true,
          actorId: userId,
        },
        { new: true },
      );
      if (!blockedUser) {
        throw new BadRequestException('blocked user failed');
      }
      await this.removeFriendRequestWhenBlockUser(
        userId,
        blockedFriendInput.blockedId,
      );
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        data: {},
        message: USER_REQUEST_SUCCESS_MESSAGES.BLOCKED_FRIEND_SUCCESSFULLY,
      });
    }
    const newRelationshipUserBlocked = {
      users: [userId, blockedFriendInput.blockedId],
      relationship: UserRelationship.BLOCKED,
      isBlocked: true,
      actorId: userId,
    };
    const blockedUser = await this.UserRelationshipModel.create(
      newRelationshipUserBlocked,
    );
    if (!blockedUser) {
      throw new BadRequestException('blocked user failed');
    }
    await this.removeFriendRequestWhenBlockUser(
      userId,
      blockedFriendInput.blockedId,
    );
    // blocked chat
    const blockedConversationInput: BlockedConversationDto = {
      senderId: userId,
      receiverId: blockedFriendInput.blockedId,
    };
    this.eventEmit.emit(
      EmitCommand.BLOCKED_CONVERSATION,
      blockedConversationInput,
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: USER_REQUEST_SUCCESS_MESSAGES.BLOCKED_FRIEND_SUCCESSFULLY,
    });
  }
  async removeFriendRequestWhenBlockUser(userId: string, blockedId: string) {
    const query = [
      {
        senderId: userId,
        receiverId: blockedId,
      },
      {
        senderId: blockedId,
        receiverId: userId,
      },
    ];
    return await this.FriendRequestModel.updateOne(
      { $or: query, isDeleted: false },
      { isDeleted: true },
      { new: true },
    );
  }

  async checkBeFriend({
    userId1,
    userId2,
  }: {
    userId1: string;
    userId2: string;
  }) {
    return await this.UserRelationshipModel.findOne({
      isDeleted: false,
      isBlocked: { $ne: true },
      relationship: { $ne: UserRelationship.BLOCKED },
      users: { $all: [userId1, userId2] },
    });
  }
  async checkFriendBlocked({
    userId1,
    userId2,
  }: {
    userId1: string;
    userId2: string;
  }) {
    return await this.UserRelationshipModel.findOne({
      isDeleted: false,
      isBlocked: true,
      users: { $all: [userId1, userId2] },
    });
  }

  async refuseFriendRequest({
    userId,
    refuseFriendRequest,
  }: {
    userId: string;
    refuseFriendRequest: RefuseFriendRequestDto;
  }) {
    const { friendRequestId } = refuseFriendRequest;

    const friendRequest =
      await this.FriendRequestModel.findOne<FriendRequestDocument>({
        isDeleted: false,
        _id: friendRequestId,
        // senderId: userId,
        $or: [
          {
            receiverId: userId,
          },
          { senderId: userId },
        ],
      });
    if (!friendRequest) {
      throw new BadRequestException('Friend Request not existed.');
    }
    await this.FriendRequestModel.deleteMany({
      isDeleted: true,
      type: FriendRequest.IGNORED,
      senderId: friendRequest.senderId,
      receiverId: friendRequest.receiverId,
    });
    const refuseRequest = await this.FriendRequestModel.findOneAndUpdate(
      {
        isDeleted: false,
        _id: friendRequestId,
        $or: [
          {
            receiverId: userId,
          },
          { senderId: userId },
        ],
      },
      {
        isDeleted: true,
        type: FriendRequest.IGNORED,
      },
      {
        new: true,
        rawResult: true,
      },
    );

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: 201,
      data: {
        refusion: refuseRequest.value,
      },
      message: USER_REQUEST_SUCCESS_MESSAGES.REFUSE_RELATIONSHIP_SUCCESSFULLY,
    });
  }

  async refuseFriendRequestByUserId(
    receiverId: string,
    senderIdDto: SenderIdDto,
  ) {
    const { senderId } = senderIdDto;
    await this.FriendRequestModel.deleteMany({
      isDeleted: true,
      type: FriendRequest.IGNORED,
      senderId: senderId,
      receiverId: receiverId,
    });
    const res = await this.FriendRequestModel.findOneAndUpdate(
      {
        isDeleted: false,
        senderId,
        receiverId,
        type: 'pending',
      },
      {
        $set: {
          isDeleted: true,
          type: FriendRequest.IGNORED,
        },
      },
      {
        new: true,
      },
    );
    if (!res) {
      throw new BadRequestException('Friend Request not existed.');
    }
    await this.notificationService.removerNotification(
      receiverId,
      senderId,
      NOTIFICATION_TYPE.FRIEND_REQUEST,
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: 201,
      data: {
        refuse: res,
      },
      message: USER_REQUEST_SUCCESS_MESSAGES.REFUSE_RELATIONSHIP_SUCCESSFULLY,
    });
  }

  async cancelFriendRequestByUserId(
    receiverIdInput: ReceiverIdDto,
    senderId: string,
  ) {
    const { receiverId } = receiverIdInput;

    const userReceiverFound = await this.usersService.findUserById(receiverId);
    if (!userReceiverFound) {
      throw new BadRequestException(USER_ERROR_MESSAGES.USER_NOT_FOUND);
    }
    const cancelFriendRequest = await this.FriendRequestModel.findOneAndUpdate(
      { senderId, receiverId, isDeleted: false },
      {
        isDeleted: true,
      },
      { new: true },
    );
    if (!cancelFriendRequest) {
      throw new BadRequestException(
        USER_REQUEST_ERROR_MESSAGES.CANCEL_FRIEND_REQUEST_ERROR,
      );
    }
    await this.notificationService.removerNotification(
      receiverId,
      senderId,
      NOTIFICATION_TYPE.FRIEND_REQUEST,
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: USER_REQUEST_SUCCESS_MESSAGES.CANCEL_FRIEND_REQUEST_SUCCESS,
    });
  }

  async removeFriend({
    userId,
    removeFriendRequestDto,
  }: {
    userId: string;
    removeFriendRequestDto: RemoveFriendRequestDto;
  }) {
    const { friendId } = removeFriendRequestDto;
    const checkFriend = await this.checkBeFriend({
      userId1: userId,
      userId2: friendId,
    });

    if (!checkFriend) {
      throw new BadRequestException('Remove friend fail.');
    }
    const checkFriendBlocked = await this.checkFriendBlocked({
      userId1: userId,
      userId2: friendId,
    });
    if (checkFriendBlocked) {
      throw new BadRequestException('user blocked');
    }
    const removeFriend = await this.UserRelationshipModel.findOneAndUpdate(
      {
        isDeleted: false,
        isBlocked: { $ne: true },
        relationship: { $ne: UserRelationship.BLOCKED },
        users: { $all: [userId, friendId] },
      },
      {
        isDeleted: true,
      },
      {
        new: true,
        rawResult: true,
      },
    );

    return CommonReturn({
      data: { remove: removeFriend.value },
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      message: USER_REQUEST_SUCCESS_MESSAGES.REMOVE_FRIEND_SUCCESS,
    });
  }

  async getFriendByEmail(email: string) {
    const userFound = await this.usersService.findUserByEmail(email);
    if (!userFound) {
      throw new BadRequestException('user not Found!');
    }

    const listFriend = await this.UserRelationshipModel.find({
      isDeleted: false,
      isBlocked: { $ne: true },
      relationship: { $ne: UserRelationship.BLOCKED },
      users: { $all: [userFound._id] },
    });
    return listFriend;
  }

  async getRecentAddedFriends(
    recentAddedFriendsInput: RecentAddedFriendsDto,
    userId: string,
  ) {
    const userFound = await this.usersService.findUserById(userId);
    if (!userFound) {
      throw new BadRequestException('User not exist !');
    }
    const recentAddedDay =
      recentAddedFriendsInput &&
      recentAddedFriendsInput.recent &&
      Number(recentAddedFriendsInput.recent) >= 1
        ? Number(recentAddedFriendsInput.recent)
        : 1;
    const page =
      recentAddedFriendsInput &&
      recentAddedFriendsInput.page &&
      Number(recentAddedFriendsInput.page) >= 1
        ? Number(recentAddedFriendsInput.page)
        : 1;
    const limit =
      recentAddedFriendsInput &&
      recentAddedFriendsInput.limit &&
      Number(recentAddedFriendsInput.limit) >= 1
        ? Number(recentAddedFriendsInput.limit)
        : 10;
    const keyword =
      recentAddedFriendsInput &&
      recentAddedFriendsInput.keyword &&
      recentAddedFriendsInput.keyword.length > 0
        ? recentAddedFriendsInput.keyword
        : null;

    const offset = (Number(page) - 1) * Number(limit);
    const newDay = new Date();
    const initLastDay = new Date();
    initLastDay.setDate(newDay.getDate() - recentAddedDay);
    const lastDay = new Date(initLastDay);

    const query = [];
    if (keyword && keyword.length) {
      const splited = keyword.split(' ');
      splited.map((el) => {
        query.push(
          { fullName: new RegExp(el, 'i') },
          { firstName: new RegExp(el, 'i') },
          { lastName: new RegExp(el, 'i') },
          { fullNameFormatEN: new RegExp(el, 'i') },
        );
      });
    }

    const isQuery = keyword ? query : [{}];

    const [{ listFriendAddedRecent, totalCount }] =
      await this.UserRelationshipModel.aggregate([
        {
          $facet: {
            listFriendAddedRecent: [
              {
                $match: {
                  isBlocked: { $ne: true },
                  relationship: { $ne: UserRelationship.BLOCKED },
                  users: { $all: [userId] },
                  isDeleted: false,
                  createdAt: { $gte: lastDay },
                },
              },
              {
                $lookup: {
                  from: 'users',
                  localField: 'users',
                  foreignField: '_id',
                  as: 'userDetail',
                  pipeline: [
                    {
                      $match: {
                        _id: { $ne: new mongoose.Types.ObjectId(userId) },
                        $or: isQuery,
                      },
                    },
                  ],
                },
              },
              { $unwind: '$userDetail' },
              { $skip: offset },
              { $limit: limit },
            ],
            totalCount: [
              {
                $match: {
                  isBlocked: { $ne: true },
                  relationship: { $ne: UserRelationship.BLOCKED },
                  users: { $all: [userId] },
                  isDeleted: false,
                  createdAt: { $gte: lastDay },
                },
              },
              {
                $lookup: {
                  from: 'users',
                  localField: 'users',
                  foreignField: '_id',
                  as: 'userDetail',
                  pipeline: [
                    {
                      $match: {
                        _id: { $ne: new mongoose.Types.ObjectId(userId) },
                        $or: isQuery,
                        isDeleted: false,
                      },
                    },
                  ],
                },
              },
              { $unwind: '$userDetail' },
              { $count: 'totalCount' },
            ],
          },
        },
      ]);
    const detailPage = paginating(totalCount, page, limit);
    const result = {
      listFriendAddedRecent,
      detailPage,
    };
    return CommonReturn({
      statusCode: HttpStatus.OK,
      status: EReturnStatus.SUCCESS,
      data: { ...result },
      message: USER_REQUEST_SUCCESS_MESSAGES.GET_FRIEND_ADD_RECENT_SUCCESSFULLY,
    });
  }

  async getPendingFriends(
    userId: string,
    pendingFriendInput: PendingFriendDto,
  ) {
    const userFound = await this.usersService.findUserById(userId);
    if (!userFound) {
      throw new BadRequestException('user not exist !');
    }
    const page =
      pendingFriendInput &&
      pendingFriendInput.page &&
      Number(pendingFriendInput.page) >= 1
        ? Number(pendingFriendInput.page)
        : 1;
    const limit =
      pendingFriendInput &&
      pendingFriendInput.limit &&
      Number(pendingFriendInput.limit) >= 1
        ? Number(pendingFriendInput.limit)
        : 10;

    const keyword =
      pendingFriendInput &&
      pendingFriendInput.keyword &&
      pendingFriendInput.keyword.length > 0
        ? pendingFriendInput.keyword
        : null;

    const offset = (Number(page) - 1) * Number(limit);

    const query = [];
    if (keyword && keyword.length) {
      const splited = keyword.split(' ');
      splited.map((el) => {
        query.push(
          { fullName: new RegExp(el, 'i') },
          { firstName: new RegExp(el, 'i') },
          { lastName: new RegExp(el, 'i') },
          { fullNameFormatEN: new RegExp(el, 'i') },
        );
      });
    }
    const isQuery = keyword ? query : [{}];
    const [{ listFriendPending, totalCount }] =
      await this.FriendRequestModel.aggregate([
        {
          $facet: {
            listFriendPending: [
              {
                $match: {
                  isDeleted: false,
                  type: FriendRequest.PENDING,
                  senderId: new mongoose.Types.ObjectId(userId),
                },
              },
              {
                $lookup: {
                  from: 'users',
                  localField: 'receiverId',
                  foreignField: '_id',
                  as: 'userDetail',
                  pipeline: [
                    {
                      $match: {
                        $or: isQuery,
                        isDeleted: false,
                      },
                    },
                  ],
                },
              },
              {
                $unwind: '$userDetail',
              },
              { $skip: offset },
              { $limit: limit },
            ],
            totalCount: [
              {
                $match: {
                  isDeleted: false,
                  type: FriendRequest.PENDING,
                  senderId: new mongoose.Types.ObjectId(userId),
                },
              },
              {
                $lookup: {
                  from: 'users',
                  localField: 'receiverId',
                  foreignField: '_id',
                  as: 'userDetail',
                  pipeline: [
                    {
                      $match: {
                        $or: isQuery,
                        isDeleted: false,
                      },
                    },
                  ],
                },
              },
              {
                $unwind: '$userDetail',
              },
              { $count: 'totalCount' },
            ],
          },
        },
      ]);
    const detailPage = paginating(totalCount, page, limit);
    const result = {
      listFriendPending,
      detailPage,
    };
    return CommonReturn({
      statusCode: HttpStatus.OK,
      status: EReturnStatus.SUCCESS,
      data: { ...result },
      message: USER_REQUEST_SUCCESS_MESSAGES.GET_PENDING_FRIEND_SUCCESSFULLY,
    });
  }

  async getListFriends(
    userParamInput: UserParamDto,
    getListFriendsInput: GetListFriendsDto,
    userId: string,
  ) {
    const { userParamId } = userParamInput;
    const [userAuthFound, useParamFound] = await Promise.all([
      await this.usersService.findUserById(userId),
      await this.usersService.findUserById(userParamId),
    ]);

    if (!userAuthFound || !useParamFound) {
      throw new BadRequestException(UserResponseString.USER_NOT_EXISTED);
    }

    // const userSetting = await this.userSettingService.getUserSettingByUserId(
    //   userParamId,
    // );

    // const { showFriendListOn } = userSetting.privacy;

    // if (!showFriendListOn) {
    //   return CommonReturn({
    //     statusCode: HttpStatus.OK,
    //     status: EReturnStatus.SUCCESS,
    //     data: {
    //       friends: [],
    //       detailPage: {
    //         totalDocs: null,
    //         totalPage: null,
    //         nextPage: null,
    //         prePage: null,
    //         page: 1,
    //         hasNextPage: false,
    //         hasPrevPage: false,
    //       },
    //     },
    //     message: USER_REQUEST_SUCCESS_MESSAGES.GET_LIST_FRIEND_SUCCESSFULLY,
    //   });
    // }

    const page =
      getListFriendsInput &&
      getListFriendsInput.page &&
      Number(getListFriendsInput.page) >= 1
        ? Number(getListFriendsInput.page)
        : 1;
    const limit =
      getListFriendsInput &&
      getListFriendsInput.limit &&
      Number(getListFriendsInput.limit) >= 1
        ? Number(getListFriendsInput.limit)
        : 10;
    const keyword =
      getListFriendsInput &&
      getListFriendsInput.keyword &&
      getListFriendsInput.keyword.length > 0
        ? getListFriendsInput.keyword
        : null;
    const offset = (Number(page) - 1) * Number(limit);

    const query = [];
    if (keyword && keyword.length) {
      const splited = keyword.split(' ');
      splited.map((el) => {
        query.push(
          { fullname: new RegExp(el, 'i') },
          { firstName: new RegExp(el, 'i') },
          { lastName: new RegExp(el, 'i') },
          { fullNameFormatEN: new RegExp(el, 'i') },
        );
      });
    }
    const isQuery = keyword ? query : [{}];
    const [{ friends, totalCount }] =
      await this.UserRelationshipModel.aggregate([
        {
          $facet: {
            friends: [
              {
                $match: {
                  isDeleted: false,
                  isBlocked: { $ne: true },
                  relationship: { $ne: UserRelationship.BLOCKED },
                  users: { $all: [new mongoose.Types.ObjectId(userParamId)] },
                },
              },
              {
                $lookup: {
                  from: 'users',
                  localField: 'users',
                  foreignField: '_id',
                  as: 'userDetail',
                  pipeline: [
                    {
                      $match: {
                        _id: { $ne: new mongoose.Types.ObjectId(userParamId) },
                        isDeleted: false,
                        $or: isQuery,
                      },
                    },
                  ],
                },
              },
              { $unwind: '$userDetail' },
              { $skip: offset },
              { $limit: limit },
            ],
            totalCount: [
              {
                $match: {
                  isDeleted: false,
                  isBlocked: { $ne: true },
                  relationship: { $ne: UserRelationship.BLOCKED },
                  users: { $all: [new mongoose.Types.ObjectId(userParamId)] },
                },
              },
              {
                $lookup: {
                  from: 'users',
                  localField: 'users',
                  foreignField: '_id',
                  as: 'userDetail',
                  pipeline: [
                    {
                      $match: {
                        _id: { $ne: new mongoose.Types.ObjectId(userParamId) },
                        $or: isQuery,
                        isDeleted: false,
                      },
                    },
                  ],
                },
              },
              { $unwind: '$userDetail' },
              { $count: 'totalCount' },
            ],
          },
        },
      ]);

    const detailPage = paginating(totalCount, page, limit);
    let friendIds = null;
    if (friends.length) {
      friendIds = friends.map((el) => el.userDetail._id);
    }
    const mutualFriend = [];
    let userIdViewListFriend = new mongoose.Types.ObjectId(userParamId);
    if (userParamId.toString() !== userId.toString()) {
      userIdViewListFriend = new mongoose.Types.ObjectId(userId);
    }
    const getAllFriendPeopleView = await this.UserRelationshipModel.aggregate([
      {
        $match: {
          isDeleted: false,
          isBlocked: { $ne: true },
          relationship: { $ne: UserRelationship.BLOCKED },
          users: { $all: [userIdViewListFriend] },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'users',
          foreignField: '_id',
          as: 'userDetail',
          pipeline: [
            {
              $match: {
                _id: { $ne: userIdViewListFriend },
                isDeleted: false,
              },
            },
          ],
        },
      },
      { $unwind: '$userDetail' },
    ]);
    if (getAllFriendPeopleView && getAllFriendPeopleView.length) {
      const listAllFriendId = getAllFriendPeopleView.map(
        (el) => el.userDetail._id,
      );
      if (friendIds && friendIds.length) {
        await Promise.all(
          friendIds.map(async (item) => {
            // neu nguoi xem khong trung trong list ban
            if (item.toString() !== userIdViewListFriend.toString()) {
              const friendOther = await this.UserRelationshipModel.aggregate([
                {
                  $match: {
                    isDeleted: false,
                    isBlocked: { $ne: true },
                    relationship: { $ne: UserRelationship.BLOCKED },
                    users: { $all: [item] },
                  },
                },
                {
                  $lookup: {
                    from: 'users',
                    localField: 'users',
                    foreignField: '_id',
                    as: 'userDetail',
                    pipeline: [
                      {
                        $match: {
                          _id: { $ne: item },
                          isDeleted: false,
                        },
                      },
                    ],
                  },
                },
                { $unwind: '$userDetail' },
              ]);
              const arrayFriendIds = [];
              if (friendOther.length) {
                const friendOtherIds = friendOther.map(
                  (el) => el.userDetail._id,
                );
                const dem = listAllFriendId.length + friendOtherIds.length;
                arrayFriendIds.push(...friendOtherIds, ...listAllFriendId);
                const uniFriend = _.uniqWith(arrayFriendIds, _.isEqual);
                const countMutual = dem - uniFriend.length;
                mutualFriend.push({
                  userId: item,
                  mutual: countMutual > 0 ? countMutual : 0,
                });
              } else {
                mutualFriend.push({
                  userId: item,
                  mutual: 0,
                });
              }
            } else {
              mutualFriend.push({
                userId: item,
                mutual: null,
              });
            }
          }),
        );
      }
    }
    let addMutualFriends = [];
    if (friends.length) {
      addMutualFriends = friends.map((el) => {
        let mutualCount = 0;
        mutualFriend.forEach((item) => {
          if (item.userId.toString() === el.userDetail._id.toString()) {
            mutualCount = item.mutual;
          }
        });
        return {
          ...el,
          mutualCount,
        };
      });
    }
    const result = {
      friends: addMutualFriends,
      detailPage,
    };
    return CommonReturn({
      statusCode: HttpStatus.OK,
      status: EReturnStatus.SUCCESS,
      data: { ...result },
      message: USER_REQUEST_SUCCESS_MESSAGES.GET_LIST_FRIEND_SUCCESSFULLY,
    });
  }

  async getListFriendRequests(
    userId: string,
    getListFriendsInput: GetListFriendsDto,
  ) {
    const page = getListFriendsInput.page
      ? Number(getListFriendsInput.page)
      : 1;

    const limit = getListFriendsInput.limit
      ? Number(getListFriendsInput.limit)
      : 1;

    const offset = (Number(page) - 1) * Number(limit);

    const listUserBlocked = await this.UserRelationshipModel.find({
      users: { $all: [userId] },
      isDeleted: false,
      isBlocked: true,
    });
    const listUserIdBlock = [];
    listUserBlocked.forEach((el) => {
      el.users.map((user) => {
        if (user.toString() !== userId.toString()) {
          listUserIdBlock.push(user);
        }
      });
    });
    const [{ totalCount, friendRequests }] =
      await this.FriendRequestModel.aggregate([
        {
          $facet: {
            totalCount: [
              {
                $match: {
                  isDeleted: false,
                  type: FriendRequest.PENDING,
                  receiverId: new mongoose.Types.ObjectId(userId),
                },
              },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'senderId',
                  foreignField: '_id',
                  as: 'userSender',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                        _id: { $nin: listUserIdBlock },
                      },
                    },
                    {
                      $project: {
                        firstName: 1,
                        lastName: 1,
                        fullname: 1,
                        email: 1,
                        avatar: 1,
                      },
                    },
                  ],
                },
              },
              { $unwind: '$userSender' },
              {
                $count: 'totalCount',
              },
            ],
            friendRequests: [
              {
                $match: {
                  isDeleted: false,
                  type: FriendRequest.PENDING,
                  receiverId: new mongoose.Types.ObjectId(userId),
                },
              },
              { $sort: { createdAt: -1 } },
              { $skip: offset },
              { $limit: limit },
              {
                $lookup: {
                  from: USER_MODEL,
                  localField: 'senderId',
                  foreignField: '_id',
                  as: 'userSender',
                  pipeline: [
                    {
                      $match: {
                        isDeleted: false,
                        _id: {
                          $nin: listUserIdBlock,
                        },
                      },
                    },
                    {
                      $project: {
                        firstName: 1,
                        lastName: 1,
                        fullname: 1,
                        email: 1,
                        avatar: 1,
                      },
                    },
                  ],
                },
              },
              { $unwind: '$userSender' },
            ],
          },
        },
      ]);

    const detailPage = paginating(totalCount, page, limit);
    return CommonReturn({
      data: {
        friendRequests,
        detailPage,
      },
      status: EReturnStatus.SUCCESS,
      statusCode: 200,
      message: USER_REQUEST_SUCCESS_MESSAGES.GET_LIST_FRIEND_REQUESTS_SUCCESS,
    });
  }

  async getFriendsByUserId(userId: string) {
    return await this.UserRelationshipModel.aggregate([
      {
        $match: {
          isDeleted: false,
          isBlocked: { $ne: true },
          relationship: { $ne: UserRelationship.BLOCKED },
          users: { $all: [new mongoose.Types.ObjectId(userId)] },
        },
      },
    ]);
  }

  async getBlockedUsers(
    userId: string,
    getBlockedUserInput: GetBlockedUserDto,
  ) {
    const userFound = await this.usersService.findUserById(userId);
    if (!userFound || !userFound._id) {
      throw new BadRequestException('user not found !');
    }
    const page =
      getBlockedUserInput &&
      getBlockedUserInput.page &&
      Number(getBlockedUserInput.page) >= 1
        ? Number(getBlockedUserInput.page)
        : 1;
    const limit =
      getBlockedUserInput &&
      getBlockedUserInput.limit &&
      Number(getBlockedUserInput.limit) >= 1
        ? Number(getBlockedUserInput.limit)
        : 10;
    const keyword =
      getBlockedUserInput &&
      getBlockedUserInput.keyword &&
      getBlockedUserInput.keyword.length > 0
        ? getBlockedUserInput.keyword
        : null;
    const offset = (Number(page) - 1) * Number(limit);

    const query = [];
    if (keyword && keyword.length) {
      const splited = keyword.split(' ');
      splited.map((el) => {
        query.push(
          { fullName: new RegExp(el, 'i') },
          { firstName: new RegExp(el, 'i') },
          { lastName: new RegExp(el, 'i') },
          { fullNameFormatEN: new RegExp(el, 'i') },
        );
      });
    }
    const isQuery = keyword ? query : [{}];
    const [{ listUserBlocked, totalCount }] =
      await this.UserRelationshipModel.aggregate([
        {
          $facet: {
            listUserBlocked: [
              {
                $match: {
                  isBlocked: true,
                  // users: { $all: [new mongoose.Types.ObjectId(userId)] },
                  isDeleted: false,
                  actorId: new mongoose.Types.ObjectId(userId),
                },
              },
              {
                $lookup: {
                  from: 'users',
                  localField: 'users',
                  foreignField: '_id',
                  as: 'userDetail',
                  pipeline: [
                    {
                      $match: {
                        _id: { $ne: new mongoose.Types.ObjectId(userId) },
                        isDeleted: false,
                        $or: isQuery,
                      },
                    },
                  ],
                },
              },
              { $unwind: '$userDetail' },
              { $skip: offset },
              { $limit: limit },
            ],
            totalCount: [
              {
                $match: {
                  isBlocked: true,
                  // users: { $all: [new mongoose.Types.ObjectId(userId)] },
                  actorId: new mongoose.Types.ObjectId(userId),
                  isDeleted: false,
                },
              },
              {
                $lookup: {
                  from: 'users',
                  localField: 'users',
                  foreignField: '_id',
                  as: 'userDetail',
                  pipeline: [
                    {
                      $match: {
                        _id: { $ne: new mongoose.Types.ObjectId(userId) },
                        $or: isQuery,
                        isDeleted: false,
                      },
                    },
                  ],
                },
              },
              { $unwind: '$userDetail' },
              { $count: 'totalCount' },
            ],
          },
        },
      ]);
    console.log(totalCount, page, limit);
    const detailPage = paginating(totalCount, page, limit);
    const result = {
      listUserBlocked,
      detailPage,
    };
    return CommonReturn({
      statusCode: HttpStatus.OK,
      status: EReturnStatus.SUCCESS,
      data: { ...result },
      message: USER_REQUEST_SUCCESS_MESSAGES.GET_LIST_USER_BLOCKED_SUCCESSFULLY,
    });
  }

  async getListUserBlocked(userId: string) {
    const userBlocked = await this.UserRelationshipModel.aggregate([
      {
        $match: {
          $or: [
            { isBlocked: true },
            {
              relationship: UserRelationship.BLOCKED,
            },
          ],
          isDeleted: false,
          users: { $all: [new mongoose.Types.ObjectId(userId)] },
        },
      },
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'users',
          foreignField: '_id',
          as: 'userDetail',
          pipeline: [
            {
              $match: {
                _id: { $ne: new mongoose.Types.ObjectId(userId) },
                isDeleted: false,
              },
            },
          ],
        },
      },
      { $unwind: '$userDetail' },
    ]);
    return userBlocked;
  }

  async getMutualFriendPeopleView(userId: string, users: any) {
    const userIds = users.map((el) => el._id);
    const mutualFriend = [];
    const getAllFriendPeopleView = await this.UserRelationshipModel.aggregate([
      {
        $match: {
          isDeleted: false,
          isBlocked: { $ne: true },
          relationship: { $ne: UserRelationship.BLOCKED },
          users: { $all: [new mongoose.Types.ObjectId(userId)] },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'users',
          foreignField: '_id',
          as: 'userDetail',
          pipeline: [
            {
              $match: {
                _id: { $ne: new mongoose.Types.ObjectId(userId) },
                isDeleted: false,
              },
            },
          ],
        },
      },
      { $unwind: '$userDetail' },
    ]);
    if (getAllFriendPeopleView && getAllFriendPeopleView.length) {
      const listAllFriendId = getAllFriendPeopleView.map(
        (el) => el.userDetail._id,
      );
      if (userIds && userIds.length) {
        await Promise.all(
          userIds.map(async (item) => {
            // neu nguoi xem khong trung trong list ban
            if (item.toString() !== userId.toString()) {
              const friendOther = await this.UserRelationshipModel.aggregate([
                {
                  $match: {
                    isDeleted: false,
                    isBlocked: { $ne: true },
                    relationship: { $ne: UserRelationship.BLOCKED },
                    users: { $all: [item] },
                  },
                },
                {
                  $lookup: {
                    from: 'users',
                    localField: 'users',
                    foreignField: '_id',
                    as: 'userDetail',
                    pipeline: [
                      {
                        $match: {
                          _id: { $ne: item },
                          isDeleted: false,
                        },
                      },
                    ],
                  },
                },
                { $unwind: '$userDetail' },
              ]);
              const arrayFriendIds = [];
              if (friendOther.length) {
                const friendOtherIds = friendOther.map(
                  (el) => el.userDetail._id,
                );
                const dem = listAllFriendId.length + friendOtherIds.length;
                arrayFriendIds.push(...friendOtherIds, ...listAllFriendId);
                const uniFriend = _.uniqWith(arrayFriendIds, _.isEqual);
                const countMutual = dem - uniFriend.length;
                // console.log(friendOtherIds ,countMutual,dem,uniFriend.length)
                mutualFriend.push({
                  userId: item,
                  mutual: countMutual > 0 ? countMutual : 0,
                });
              } else {
                mutualFriend.push({
                  userId: item,
                  mutual: 0,
                });
              }
            } else {
              mutualFriend.push({
                userId: item,
                mutual: 0,
              });
            }
          }),
        );
      }
    }
    let addMutualFriends = [];
    if (users.length) {
      addMutualFriends = users.map((el) => {
        let mutualCount = 0;
        mutualFriend.forEach((item) => {
          if (item.userId.toString() === el._id.toString()) {
            mutualCount = item.mutual;
          }
        });
        return {
          ...el,
          mutualCount,
        };
      });
    }
    return addMutualFriends;
  }
  // return userBlo

  async unBlockedUser(userId: string, unblockedUserInput: UnBlockedFriendDto) {
    const { unBlockedId } = unblockedUserInput;

    const [userFound, userUnblockFound] = await Promise.all([
      await this.usersService.findUserById(userId),
      await this.usersService.findUserById(unBlockedId),
    ]);

    if (!userFound || !userUnblockFound) {
      throw new BadRequestException(UserResponseString.USER_NOT_EXISTED);
    }
    const isCheckUserBlocked = await this.checkFriendBlocked({
      userId1: userId,
      userId2: unBlockedId,
    });
    if (!isCheckUserBlocked) {
      throw new BadRequestException('You have not blocked this person.');
    }
    if (isCheckUserBlocked.relationship === UserRelationship.BLOCKED) {
      const isUnblockedUser = await this.UserRelationshipModel.findOneAndDelete(
        {
          isDeleted: { $ne: true },
          isBlocked: true,
          users: { $all: [userId, unBlockedId] },
        },
      );
      if (!isUnblockedUser) {
        throw new BadRequestException('Un-blocked user failed.');
      }
      const blockedConversationInput: BlockedConversationDto = {
        senderId: userId,
        receiverId: unBlockedId,
      };
      this.eventEmit.emit(
        EmitCommand.UNBLOCKED_CONVERSATION,
        blockedConversationInput,
      );
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        data: {},
        message: 'Un-blocked user successfully',
      });
    }
    const isUnblockedUser = await this.UserRelationshipModel.findOneAndUpdate(
      {
        isDeleted: { $ne: true },
        isBlocked: true,
        users: { $all: [userId, unBlockedId] },
      },
      {
        isBlocked: false,
      },
      { new: true },
    );
    if (!isUnblockedUser) {
      throw new BadRequestException('Un-blocked user failed.');
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Un-blocked user successfully',
    });
  }

  async checkIsBlocked(userId: string, checkIsBlockedInput: CheckIsBlockedDto) {
    const { userIdCheck } = checkIsBlockedInput;
    if (userId.toString() === userIdCheck.toString()) {
      return false;
    }
    const isCheckUserBlocked = await this.checkFriendBlocked({
      userId1: userId,
      userId2: userIdCheck,
    });
    if (isCheckUserBlocked) {
      return true;
    } else {
      return false;
    }
  }
  async getRandomPeople(
    userId: string,
    getRandomPeopleInput: GetRandomPeopleDto,
  ) {
    const { limit } = getRandomPeopleInput;
    const vLimit = limit && Number(limit) > 0 ? Number(limit) : 10;

    const listFriendAndBlock = await this.UserRelationshipModel.aggregate([
      {
        $match: {
          isDeleted: false,
          // isBlocked: { $ne: true },
          // relationship: { $ne: UserRelationship.BLOCKED },
          users: { $all: [new mongoose.Types.ObjectId(userId)] },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'users',
          foreignField: '_id',
          as: 'userDetail',
          pipeline: [
            {
              $match: {
                _id: { $ne: new mongoose.Types.ObjectId(userId) },
                isDeleted: false,
              },
            },
          ],
        },
      },
      { $unwind: '$userDetail' },
    ]);

    const listUserRequest = await this.FriendRequestModel.aggregate([
      {
        $match: {
          isDeleted: false,
          senderId: new mongoose.Types.ObjectId(userId),
        },
      },
      {
        $lookup: {
          from: FRIEND_REQUEST_MODEL,
          localField: 'receiverId',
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
    ]);

    const listAllFriendId = listFriendAndBlock.map((el) => el.userDetail._id);
    const listUserRequestId = listUserRequest.map((el) => el.userDetail._id);
    listAllFriendId.push(userId);
    listAllFriendId.push(...listUserRequestId);
    const listPeople = await this.usersService.getListRandomPeople(
      listAllFriendId,
      vLimit,
    );
    const result = [];
    if (listPeople.length) {
      const listAddMutualFriend = await this.getMutualFriendPeopleView(
        userId,
        listPeople,
      );
      result.push(...listAddMutualFriend);
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { listPeople: result },
      message: 'Get list people random successfully',
    });
  }
  async getListFriendSocketByUserId(userId: string) {
    const listFriend = await this.UserRelationshipModel.aggregate([
      {
        $match: {
          isDeleted: false,
          isBlocked: { $ne: true },
          relationship: { $ne: UserRelationship.BLOCKED },
          users: { $all: [new mongoose.Types.ObjectId(userId)] },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'users',
          foreignField: '_id',
          as: 'userDetail',
          pipeline: [
            {
              $match: {
                _id: { $ne: new mongoose.Types.ObjectId(userId) },
                isDeleted: false,
              },
            },
          ],
        },
      },
      { $unwind: '$userDetail' },
    ]);
    const listAllFriend = listFriend.map((el) => el.userDetail);
    return listAllFriend;
  }
}
