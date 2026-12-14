import { OnModuleInit } from '@nestjs/common';
import { USER_TWO_FACTOR_MODEL } from './schemas/user-two-factor.schema';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  forwardRef,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { CreateUserDto, GetProfileUserDto } from './dtos/create-user.dto';
import { IUser, UserDocument } from './interfaces/user.interface';
import { USER_MODEL } from './schemas/user.schema';
import * as bcrypt from 'bcrypt';
import { EmitCommand } from 'src/common/common.emit.command';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  USER_ERROR_MESSAGES,
  USER_REPORT_TYPE,
  USER_SUCCESS_MESSAGES,
} from './user.constants';
import { CommonReturn, paginatingFind } from 'src/common/helpers';
import { EReturnStatus } from 'src/common/common.constant';
import { TokenService } from '../auth/token.service';
import { UserRelationshipService } from '../user-relationship/user-relationship.service';
import {
  FriendRequest,
  UserRelationship,
} from '../user-relationship/user-relationship.constant';
import { USER_RELATIONSHIP_MODEL } from '../user-relationship/schemas/user-relationship.schema';
import { FRIEND_REQUEST_MODEL } from '../user-relationship/schemas/friend-request.schema';
import { SearchGlobalDto } from './dtos/search-global.dto';
import { USER_TASK_MODEL } from './schemas/user-task.schema';
import { UserTaskDocument } from './interfaces/user-task.interface';
import { AcceptTaskDailyDto } from './dtos/accept-task-daily.dto';
import { TaskService } from '../task/task.service';
import {
  TASK_ERROR_MESSAGE,
  TaskAction,
  TaskName,
} from '../task/task.constant';
import { CommentService } from '../comment/comment.service';
import { PostService } from '../post/post.service';
import { ReactionService } from '../reaction/reaction.service';
import { POST_MODEL } from '../post/schemas/post.schema';
import { UpdateUserInfoDto } from './dtos/update-user-info.dto';
import {
  DEFAULT_USER_ALBUM,
  MediaAlbumType,
} from '../album-file/album-file.constants';
import { AlbumServices } from '../album-file/album.service';
import { FilesServices } from '../album-file/files.service';
import { USER_REPORT_MODEL } from './schemas/user-report.schema';
import { UserReportDocument } from './interfaces/user-report.interface';
import { CreateReportPostDto } from './dtos/create-report.dto';
import { TokenUserService } from '../token/token.service';
import { TOKEN_MODEL } from '../token/schemas/token.schema';
import { EarnTokenDto } from '../token/dtos/earn-token.dto';
import { TOKEN_TRANSACTION_TYPE } from '../token/token.constant';
import { ReportUserDto } from './dtos/report-user.dto';
import { RoleService } from '../role/role.service';
@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    @InjectModel(USER_MODEL) private readonly UserModel: Model<UserDocument>,
    @InjectModel(USER_TWO_FACTOR_MODEL) private readonly TwoFactorModel: Model<any>,
    private eventEmitter: EventEmitter2,
    private readonly tokenService: TokenService,
    private readonly userRelationshipService: UserRelationshipService,
    @InjectModel(USER_TASK_MODEL)
    private readonly UserTaskModel: Model<UserTaskDocument>,
    @Inject(forwardRef(() => TaskService))
    private readonly taskService: TaskService,
    @Inject(forwardRef(() => CommentService))
    private readonly commentService: CommentService,
    @Inject(forwardRef(() => PostService))
    private readonly postService: PostService,
    @Inject(forwardRef(() => ReactionService))
    private readonly reactionService: ReactionService,
    private readonly albumServices: AlbumServices,
    private readonly filesServices: FilesServices,
    @InjectModel(USER_REPORT_MODEL)
    private readonly UserReportModel: Model<UserReportDocument>,
    private readonly tokenUserService: TokenUserService,
    private readonly roleService: RoleService,
  ) {}

  async create(createUserInput: CreateUserDto): Promise<IUser> {
    const userValid: CreateUserDto = {
      ...createUserInput,
      email: createUserInput.email.toLocaleLowerCase().trim(),
      password: createUserInput.password.trim(),
      // username: createUserInput.username.toLocaleLowerCase().trim(),
    };
    const userFoundByEmail = await this.findUserByEmail(userValid.email);
    if (userFoundByEmail) {
      throw new HttpException('email do existed !', HttpStatus.BAD_REQUEST);
    }
    const hashPassword = await bcrypt.hash(
      userValid.password,
      Number(process.env.salt),
    );
    const newUser = {
      ...createUserInput,
      password: hashPassword,
    };
    const user = await this.UserModel.create(newUser);
    if (!user || !user._id) {
      throw new HttpException('cannot create user', HttpStatus.BAD_REQUEST);
    }
    this.eventEmitter.emit(EmitCommand.USER_CREATED, user._id);

    this.eventEmitter.emit(EmitCommand.CREATE_DEFAULT_USER_ALBUM, {
      userId: user._id,
    });
    this.eventEmitter.emit(EmitCommand.USER_CREATE_TOKEN_SCHEMA, {
      ownerId: user._id,
    });
    return user.toObject();
  }
  /** Đăng xuất mọi thiết bị: token cũ hơn mốc này bị từ chối */
  async revokeSessions(userId: string) {
    return await this.UserModel.updateOne(
      { _id: userId },
      { $set: { sessionsRevokedAt: new Date() } },
    );
  }

  async findUserById(userId: string): Promise<IUser> {
    return await this.UserModel.findOne({
      _id: userId,
      isDeleted: { $ne: true },
    });
  }
  async findUserByEmail(email: string) {
    return await this.UserModel.findOne({ email, isDeleted: { $ne: true } });
  }

  async getProfileUser(getProfileUserInput: GetProfileUserDto) {
    return await this.UserModel.findById(getProfileUserInput.userId).select(
      '-password -email',
    );
  }

  async updatePasswordByUserId(userId: string, password: string) {
    const hashPassword = await bcrypt.hash(password, Number(process.env.salt));

    return await this.UserModel.findOneAndUpdate(
      { _id: userId, isDeleted: false },
      { password: hashPassword },
      { new: true },
    );
  }

  async checkListUserExited(userIds: string[]) {
    const listUser = await this.UserModel.find({
      _id: { $in: userIds },
      isDeleted: false,
    });
    if (listUser.length !== userIds.length) {
      throw new BadRequestException(USER_ERROR_MESSAGES.CHECK_LIST_USER_ERROR);
    }
    return listUser;
  }

  async getMe(userId: string) {
    const userFound = await this.UserModel.findOne({
      _id: userId,
      isDeleted: false,
    }).select('-password');
    if (!userFound) {
      throw new BadRequestException(USER_ERROR_MESSAGES.USER_NOT_FOUND);
    }
    const roleAdmin = await this.roleService.checkRoleAdminByUserId(userId);
    let isAdmin = false;
    if (roleAdmin) {
      isAdmin = true;
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { user: userFound, isAdmin },
      message: USER_SUCCESS_MESSAGES.GET_USER_SUCCESS,
    });
  }

  async handleGetUserByUserId(userId: string, req: any) {
    const token = req.headers?.authorization;
    const isCheck = mongoose.Types.ObjectId.isValid(userId);
    if (!isCheck) {
      throw new BadRequestException('UserId invalid.');
    }
    if (token) {
      return this.getUserInfoByToken(token, userId);
    }

    const userInfo = await this.UserModel.findOne({
      _id: userId,
    });
    return CommonReturn({
      data: {
        user: userInfo,
        mutualCount: 0,
        mutualFriend: [],
        isYourProfile: false,
        isFriend: false,
        isPending: false,
        isReceiver: false,
      },
      status: EReturnStatus.SUCCESS,
      statusCode: 200,
      message: 'Get users successfully.',
    });
  }

  private async getUserInfoByToken(token: string, userId: string) {
    const decodeToken = this.tokenService.decodeToken(
      token.replace(/^Bearer\s/, ''),
    );
    const tokenUserId = decodeToken['_id'];
    if (tokenUserId === userId) {
      const userInfo = await this.UserModel.aggregate([
        {
          $match: {
            _id: new mongoose.Types.ObjectId(userId),
            isDeleted: false,
          },
        },
        {
          $lookup: {
            from: TOKEN_MODEL,
            localField: '_id',
            foreignField: 'ownerId',
            as: 'token',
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
            from: USER_RELATIONSHIP_MODEL,
            localField: '_id',
            foreignField: 'users',
            as: 'friends',
            pipeline: [
              {
                $match: {
                  isDeleted: false,
                  isBlocked: false,
                  relationship: { $ne: UserRelationship.BLOCKED },
                },
              },
            ],
          },
        },
        {
          $lookup: {
            from: FRIEND_REQUEST_MODEL,
            localField: '_id',
            foreignField: 'receiverId',
            as: 'friendRequest',
            pipeline: [
              {
                $match: {
                  isDeleted: false,
                  type: FriendRequest.PENDING,
                },
              },
            ],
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
            countFriend: {
              $cond: {
                if: { $isArray: '$friends' },
                then: { $size: '$friends' },
                else: 0,
              },
            },
          },
        },
        {
          $addFields: {
            countFollower: {
              $cond: {
                if: { $isArray: '$friendRequest' },
                then: { $size: '$friendRequest' },
                else: 0,
              },
            },
          },
        },
        {
          $project: {
            password: 0,
            friends: 0,
            friendRequest: 0,
          },
        },
      ]);
      let result = {};
      if (userInfo && userInfo.length) {
        result = userInfo[0];
      }
      const countPost = await this.postService.countPostByUserId(userId);
      return CommonReturn({
        data: {
          user: result,
          mutualCount: 0,
          mutualFriend: [],
          isYourProfile: true,
          countPost,
          isFriend: false,
          isPending: false,
          isReceiver: false,
        },
        status: EReturnStatus.SUCCESS,
        statusCode: 200,
        message: 'Get users successfully.',
      });
    }
    const countPost = await this.postService.countPostByUserId(userId);
    const userInfo = await this.UserModel.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(userId),
          isDeleted: false,
        },
      },
      {
        $lookup: {
          from: USER_RELATIONSHIP_MODEL,
          localField: '_id',
          foreignField: 'users',
          as: 'friends',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                isBlocked: false,
                relationship: { $ne: UserRelationship.BLOCKED },
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: TOKEN_MODEL,
          localField: '_id',
          foreignField: 'ownerId',
          as: 'token',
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
          from: FRIEND_REQUEST_MODEL,
          localField: '_id',
          foreignField: 'receiverId',
          as: 'friendRequest',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                type: FriendRequest.PENDING,
              },
            },
          ],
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
          countFriend: {
            $cond: {
              if: { $isArray: '$friends' },
              then: { $size: '$friends' },
              else: 0,
            },
          },
        },
      },
      {
        $addFields: {
          countFollower: {
            $cond: {
              if: { $isArray: '$friendRequest' },
              then: { $size: '$friendRequest' },
              else: 0,
            },
          },
        },
      },
      {
        $project: {
          password: 0,
          friends: 0,
          friendRequest: 0,
        },
      },
    ]);
    let isFriend = false;
    const checkFriend = await this.userRelationshipService.checkBeFriend({
      userId1: tokenUserId,
      userId2: userId,
    });
    if (checkFriend) {
      isFriend = true;
    }
    let result = {};
    if (userInfo && userInfo.length) {
      result = userInfo[0];
    }
    const checkPendingFriend =
      await this.userRelationshipService.checkPendingFriend({
        senderId: tokenUserId,
        receiverId: userId,
      });
    let isPending = false;
    if (checkPendingFriend) {
      isPending = true;
    }
    let isReceiver = false;
    const checkReceiverFriend =
      await this.userRelationshipService.checkPendingFriend({
        senderId: userId,
        receiverId: tokenUserId,
      });
    if (checkReceiverFriend) {
      isReceiver = true;
    }
    // list friend user want to see
    const listFriendByUserId = await this.getAllListFriendByUserId(userId);
    const listFriendByUserToken = await this.getAllListFriendByUserId(
      tokenUserId,
    );
    const mutualFriend = [];
    listFriendByUserId.forEach((el) => {
      listFriendByUserToken.forEach((item) => {
        if (item._id.toString() === el._id.toString()) {
          mutualFriend.push(item);
        }
      });
    });

    const mutualCount = mutualFriend.length;
    return CommonReturn({
      data: {
        user: result,
        isYourProfile: false,
        mutualCount,
        mutualFriend: mutualFriend.slice(0, 3),
        countPost,
        isFriend,
        isPending,
        isReceiver,
      },
      status: EReturnStatus.SUCCESS,
      statusCode: 200,
      message: 'Get users successfully.',
    });
  }

  async checkListUserExisted(userIds: string[]) {
    const listUserFound = await this.UserModel.find({
      _id: { $in: userIds, isDeleted: false },
    });
    if (listUserFound.length !== userIds.length) {
      throw new BadRequestException(USER_ERROR_MESSAGES.USER_ID_INVALID);
    }
    return listUserFound;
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
        query.push(
          { fullname: new RegExp(el, 'i') },
          { firstName: new RegExp(el, 'i') },
          { lastName: new RegExp(el, 'i') },
        );
      });
    }

    if (!keyword && !explore) {
      const page = paginatingFind(0, vPage, vLimit);

      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        data: { pageDetail: page, users: [] },
        message: 'Search global successfully.',
      });
    }
    const isQuery = keyword ? query : [{}];
    // find user

    const listUserBlocked =
      await this.userRelationshipService.getListUserBlocked(userId);
    const listUserIdNotIn = listUserBlocked.map((el) => el.userDetail._id);
    // listUserIdNotIn.push(new mongoose.Types.ObjectId(userId));
    const totalDocs = await this.UserModel.countDocuments({
      $or: isQuery,
      isDeleted: false,
      _id: { $nin: [...listUserIdNotIn, new mongoose.Types.ObjectId(userId)] },
    });
    const users = await this.UserModel.aggregate([
      {
        $match: {
          $or: isQuery,
          isDeleted: false,
          _id: { $ne: new mongoose.Types.ObjectId(userId) },
        },
      },
      {
        $lookup: {
          from: USER_RELATIONSHIP_MODEL,
          localField: '_id',
          foreignField: 'users',
          as: 'friends',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                isBlocked: false,
                users: { $all: [new mongoose.Types.ObjectId(userId)] },
                relationship: { $ne: UserRelationship.BLOCKED },
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: FRIEND_REQUEST_MODEL,
          localField: '_id',
          foreignField: 'receiverId',
          as: 'pendingFriend',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                senderId: new mongoose.Types.ObjectId(userId),
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: FRIEND_REQUEST_MODEL,
          localField: '_id',
          foreignField: 'senderId',
          as: 'friendRequest',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                receiverId: new mongoose.Types.ObjectId(userId),
              },
            },
          ],
        },
      },
      {
        $unwind: {
          path: '$pendingFriend',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$friends',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$friendRequest',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          isFriend: {
            $cond: {
              if: '$friends',
              then: true,
              else: false,
            },
          },
        },
      },
      {
        $addFields: {
          isPending: {
            $cond: {
              if: '$pendingFriend',
              then: true,
              else: false,
            },
          },
        },
      },
      {
        $addFields: {
          isReceiver: {
            $cond: {
              if: '$friendRequest',
              then: true,
              else: false,
            },
          },
        },
      },
      { $skip: offset },
      { $limit: vLimit },
      {
        $project: {
          password: 0,
          friends: 0,
          pendingFriend: 0,
          friendRequest: 0,
        },
      },
    ]);
    //get friend people view
    const userAddMutualFriends =
      await this.userRelationshipService.getMutualFriendPeopleView(
        userId,
        users,
      );

    const pageDetail = paginatingFind(totalDocs, vPage, vLimit);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { pageDetail, users: userAddMutualFriends },
      message: 'Search global successfully.',
    });
  }

  async getAllListFriendByUserId(userId: string) {
    const listFriendByUserId = await this.UserModel.aggregate([
      {
        $match: {
          isDeleted: false,
          _id: new mongoose.Types.ObjectId(userId),
        },
      },
      {
        $lookup: {
          from: USER_RELATIONSHIP_MODEL,
          localField: '_id',
          foreignField: 'users',
          as: 'friends',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                isBlocked: false,
                relationship: { $ne: UserRelationship.BLOCKED },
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
                      isDeleted: false,
                      _id: { $ne: new mongoose.Types.ObjectId(userId) },
                    },
                  },
                ],
              },
            },
            { $unwind: '$userDetail' },
          ],
        },
      },
    ]);
    let result = [];
    if (listFriendByUserId.length) {
      result = listFriendByUserId[0].friends.map((el) => el.userDetail);
    }
    return result;
  }
  async acceptTaskDaily(
    userId: string,
    acceptTaskDailyInput: AcceptTaskDailyDto,
  ) {
    const { taskId } = acceptTaskDailyInput;
    const currentDate = new Date().getTime();
    const getDay = new Date(currentDate).getDate();
    const getMonth = new Date(currentDate).getMonth();
    const getYear = new Date(currentDate).getFullYear();
    const firstDate = new Date(getYear, getMonth, getDay, 0, 0, 0);
    const lastDate = new Date(getYear, getMonth, getDay, 23, 59);
    const taskFound = await this.taskService.findTaskById(taskId);
    if (!taskFound) {
      throw new BadRequestException(TASK_ERROR_MESSAGE.TASK_NOT_FOUND);
    }
    const userTask = await this.UserTaskModel.findOne({
      taskId,
      userId,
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
    if (userTask) {
      throw new BadRequestException('You have already accepted this quest.');
    }
    const { action, numberTask } = taskFound;
    if (action === TaskAction.CREATE_COMMENT) {
      const countComment = await this.commentService.countCommentInDayByUserId(
        userId,
        firstDate,
        lastDate,
      );
      if (countComment < numberTask) {
        throw new BadRequestException('You have not completed the task.');
      }
      const userTask = await this.UserTaskModel.create({ taskId, userId });
      if (!userTask) {
        throw new BadRequestException('Accept task error.');
      }
      const earnTokenPram: EarnTokenDto = {
        quantityToken: taskFound.quantityToken,
        ownerIdToken: userId,
        userTaskId: userTask._id,
        type: TOKEN_TRANSACTION_TYPE.TASK,
      };
      const token = await this.tokenUserService.earnToken(earnTokenPram);
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        data: { userTask },
        message: 'Accept task successfully.',
      });
    }
    if (action === TaskAction.CREATE_POST) {
      const countPost = await this.postService.countPostInDayByUserId(
        userId,
        firstDate,
        lastDate,
      );
      if (countPost < numberTask) {
        throw new BadRequestException('You have not completed the task.');
      }
      const userTask = await this.UserTaskModel.create({ taskId, userId });
      if (!userTask) {
        throw new BadRequestException('Accept task error.');
      }
      const earnTokenPram: EarnTokenDto = {
        quantityToken: taskFound.quantityToken,
        ownerIdToken: userId,
        userTaskId: userTask._id,
        type: TOKEN_TRANSACTION_TYPE.TASK,
      };
      const token = await this.tokenUserService.earnToken(earnTokenPram);
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        data: { userTask },
        message: 'Accept task successfully.',
      });
    }

    if (action === TaskAction.LIKE_POST) {
      const countReaction =
        await this.reactionService.countReactionInDayByUserId(
          userId,
          firstDate,
          lastDate,
        );
      if (countReaction < numberTask) {
        throw new BadRequestException('You have not completed the task.');
      }
      const userTask = await this.UserTaskModel.create({ taskId, userId });
      if (!userTask) {
        throw new BadRequestException('Accept task error.');
      }
      const earnTokenPram: EarnTokenDto = {
        quantityToken: taskFound.quantityToken,
        ownerIdToken: userId,
        userTaskId: userTask._id,
        type: TOKEN_TRANSACTION_TYPE.TASK,
      };
      const token = await this.tokenUserService.earnToken(earnTokenPram);
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        data: { userTask },
        message: 'Accept task successfully.',
      });
    }

    if (action === TaskAction.SHARE_POST) {
      const countPost = await this.postService.countPostShareInDayByUserId(
        userId,
        firstDate,
        lastDate,
      );
      if (countPost < numberTask) {
        throw new BadRequestException('You have not completed the task.');
      }
      const userTask = await this.UserTaskModel.create({ taskId, userId });
      if (!userTask) {
        throw new BadRequestException('Accept task error.');
      }
      const earnTokenPram: EarnTokenDto = {
        quantityToken: taskFound.quantityToken,
        ownerIdToken: userId,
        userTaskId: userTask._id,
        type: TOKEN_TRANSACTION_TYPE.TASK,
      };
      const token = await this.tokenUserService.earnToken(earnTokenPram);
      return CommonReturn({
        status: EReturnStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        data: { userTask },
        message: 'Accept task successfully.',
      });
    }
  }

  async countUserAction(userId: string) {
    const currentDate = new Date().getTime();
    const getDay = new Date(currentDate).getDate();
    const getMonth = new Date(currentDate).getMonth();
    const getYear = new Date(currentDate).getFullYear();
    const firstDate = new Date(getYear, getMonth, getDay, 0, 0, 0);
    const lastDate = new Date(getYear, getMonth, getDay, 23, 59);
    const [countComment, countPost, countReaction, countSharePost] =
      await Promise.all([
        await this.commentService.countCommentInDayByUserId(
          userId,
          firstDate,
          lastDate,
        ),
        await this.postService.countPostInDayByUserId(
          userId,
          firstDate,
          lastDate,
        ),
        await this.reactionService.countReactionInDayByUserId(
          userId,
          firstDate,
          lastDate,
        ),
        await this.postService.countPostShareInDayByUserId(
          userId,
          firstDate,
          lastDate,
        ),
      ]);

    return {
      countComment,
      countPost,
      countSharePost,
      countReaction,
    };
  }

  async updateUserInfo(userId: string, updateUserInfoInput: UpdateUserInfoDto) {
    const userFound = await this.findUserById(userId);
    if (!userFound) {
      throw new BadRequestException('user not found!');
    }
    const requirement: Record<string, any> = {};
    const {
      firstName,
      lastName,
      fullname,
      gender,
      aboutMe,
      dateOfBirth,
      avatar,
      coverImage,
    } = updateUserInfoInput;

    if (firstName) {
      requirement.firstName = firstName;
    }
    if (lastName) {
      requirement.lastName = lastName;
    }
    if (fullname) {
      requirement.fullname = fullname;
    }

    if (gender) {
      requirement.gender = gender;
    }
    if (aboutMe) {
      requirement.aboutMe = aboutMe;
    }
    if (dateOfBirth) {
      const dateNow = new Date();
      const dateBirth = new Date(dateOfBirth);

      if (dateBirth > dateNow) {
        throw new BadRequestException(
          'Date birth cannot be greater than current date',
        );
      }
      if (dateNow.getFullYear() - dateBirth.getFullYear() > 150) {
        throw new BadRequestException('Date birth invalid');
      }
      requirement.dateOfBirth = dateOfBirth;
    }

    if (coverImage) {
      requirement.coverImage = coverImage;
      const isCheckDefaultAlbum =
        await this.albumServices.checkExistedAlbumDefault(
          userId,
          DEFAULT_USER_ALBUM.DEFAULT_COVER_NAME_ALBUM,
          MediaAlbumType.PERSONAL,
        );
      if (!isCheckDefaultAlbum) {
        await this.filesServices.createAlbumDefaultUserInfo({
          userId,
          file: coverImage,
          name: DEFAULT_USER_ALBUM.DEFAULT_COVER_NAME_ALBUM,
          type: MediaAlbumType.PERSONAL,
        });
      } else {
        await this.filesServices.updateAlbumDefaultUserInfo({
          albumId: isCheckDefaultAlbum._id,
          file: coverImage,
        });
      }
    }
    if (avatar) {
      requirement.avatar = avatar;
      const isCheckDefaultAlbum =
        await this.albumServices.checkExistedAlbumDefault(
          userId,
          DEFAULT_USER_ALBUM.DEFAULT_AVATAR_NAME_ALBUM,
          MediaAlbumType.PERSONAL,
        );
      if (!isCheckDefaultAlbum) {
        await this.filesServices.createAlbumDefaultUserInfo({
          userId,
          file: avatar,
          name: DEFAULT_USER_ALBUM.DEFAULT_AVATAR_NAME_ALBUM,
          type: MediaAlbumType.PERSONAL,
        });
      } else {
        await this.filesServices.updateAlbumDefaultUserInfo({
          albumId: isCheckDefaultAlbum._id,
          file: avatar,
        });
      }
    }
    if (avatar === '') {
      requirement.avatar = null;
    }
    if (coverImage === '') {
      requirement.coverImage = null;
    }
    const userUpdated = await this.findUserByIdAndUpdate(userId, requirement);
    if (!userUpdated) {
      throw new BadRequestException('cannot update userInfo');
    }
    return CommonReturn({
      statusCode: HttpStatus.OK,
      status: EReturnStatus.SUCCESS,
      data: { user: userUpdated },
      message: USER_SUCCESS_MESSAGES.UPDATED_USER_INFO_SUCCESS,
    });
  }
  async findUserByIdAndUpdate(id: string, updateUserInput: UpdateUserInfoDto) {
    return await this.UserModel.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { ...updateUserInput },
      { new: true },
    );
  }

  async reportPost(userId: string, createReportPostInput: CreateReportPostDto) {
    const { description, postId, name } = createReportPostInput;
    const requirement: Record<string, any> = {};
    const postFound = await this.postService.findPostByPostId(postId);
    if (!postFound) {
      throw new BadRequestException('post not found.');
    }
    requirement.postId = postId;
    if (description) {
      requirement.description = description;
    }
    if (name) {
      requirement.name = name;
    }
    requirement.senderId = userId;
    requirement.type = USER_REPORT_TYPE.POST;
    const createReport = await this.UserReportModel.create(requirement);
    if (!createReport) {
      throw new BadRequestException('Create report error.');
    }
    const getReport = await this.getReportById(createReport._id);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { report: getReport },
      message: 'Create report successfully.',
    });
  }

  async reportUser(userId: string, reportUserInput: ReportUserDto) {
    const { description, reportUserId, name } = reportUserInput;
    const requirement: Record<string, any> = {};
    const userFound = await this.findUserById(reportUserId);
    if (!userFound) {
      throw new BadRequestException('User not found.');
    }
    requirement.reportUserId = reportUserId;
    if (description) {
      requirement.description = description;
    }
    if (name) {
      requirement.name = name;
    }
    requirement.senderId = userId;
    requirement.type = USER_REPORT_TYPE.USER;
    const createReport = await this.UserReportModel.create(requirement);
    if (!createReport) {
      throw new BadRequestException('Create report error.');
    }
    const getReport = await this.getReportById(createReport._id);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { report: getReport },
      message: 'Create report successfully.',
    });
  }

  async getReportById(userReportId: string) {
    const report = await this.UserReportModel.aggregate([
      {
        $match: {
          isDeleted: false,
          _id: new mongoose.Types.ObjectId(userReportId),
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
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'reportUserId',
          foreignField: '_id',
          as: 'reportUser',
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
          path: '$userSender',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$reportUser',
          preserveNullAndEmptyArrays: true,
        },
      },
    ]);

    return report;
  }

  async getListRandomPeople(userNeIds: string[], limit: number) {
    const userNotInIds = userNeIds.map(
      (el) => new mongoose.Types.ObjectId(el.toString()),
    );
    const peoples = await this.UserModel.aggregate([
      {
        $match: {
          isDeleted: false,
          _id: { $nin: userNotInIds },
        },
      },
      { $sample: { size: limit } },
      {
        // Không gửi dữ liệu nhạy cảm ra trình duyệt
        $project: {
          password: 0,
          twoFactorSecret: 0,
          twoFactorPendingSecret: 0,
          twoFactorRecoveryCodes: 0,
          twoFactorLastStep: 0,
          sessionsRevokedAt: 0,
        },
      },
    ]);
    return peoples;
  }


  // ===================== 2FA (TOTP) =====================
  /** Khi khởi động: chuyển bí mật 2FA bản cũ (trong users) sang bảng riêng */
  async onModuleInit() {
    try {
      const legacy = await this.UserModel.find({
        $or: [
          { twoFactorSecret: { $exists: true } },
          { twoFactorPendingSecret: { $exists: true } },
          { twoFactorRecoveryCodes: { $exists: true } },
          { twoFactorLastStep: { $exists: true } },
        ],
      })
        .select('_id')
        .lean();
      for (const u of legacy) {
        await this.findUserWithTwoFactorSecrets(String(u._id));
      }
    } catch {
      /* không chặn khởi động */
    }
  }

  /**
   * Người dùng + bí mật 2FA (đọc từ bảng riêng user-two-factors).
   * Tự chuyển dữ liệu từ bản cũ (lưu trong document users) sang bảng riêng rồi xóa khỏi users.
   */
  async findUserWithTwoFactorSecrets(userId: string) {
    const user: any = await this.UserModel.findOne({ _id: userId, isDeleted: { $ne: true } })
      .select('+password +twoFactorSecret +twoFactorPendingSecret +twoFactorRecoveryCodes +twoFactorLastStep')
      .lean();
    if (!user) return null;
    let tf: any = await this.TwoFactorModel.findOne({ userId: user._id }).lean();
    if (!tf && (user.twoFactorSecret || user.twoFactorPendingSecret)) {
      tf = await this.TwoFactorModel.findOneAndUpdate(
        { userId: user._id },
        {
          $setOnInsert: {
            secret: user.twoFactorSecret || null,
            pendingSecret: user.twoFactorPendingSecret || null,
            recoveryCodes: user.twoFactorRecoveryCodes || [],
            lastStep: user.twoFactorLastStep || 0,
          },
        },
        { upsert: true, new: true },
      ).lean();
    }
    if (user.twoFactorSecret !== undefined || user.twoFactorPendingSecret !== undefined || user.twoFactorRecoveryCodes !== undefined || user.twoFactorLastStep !== undefined) {
      await this.UserModel.updateOne(
        { _id: user._id },
        { $unset: { twoFactorSecret: 1, twoFactorPendingSecret: 1, twoFactorRecoveryCodes: 1, twoFactorLastStep: 1 } },
      );
    }
    return {
      ...user,
      twoFactorSecret: tf?.secret || null,
      twoFactorPendingSecret: tf?.pendingSecret || null,
      twoFactorRecoveryCodes: tf?.recoveryCodes || [],
      twoFactorLastStep: tf?.lastStep || 0,
    };
  }

  async saveTwoFactorPendingSecret(userId: string, encryptedSecret: string) {
    const user = await this.UserModel.exists({ _id: userId, isDeleted: { $ne: true }, twoFactorEnabled: { $ne: true } });
    if (!user) {
      throw new BadRequestException('Không tìm thấy tài khoản hoặc 2FA đã được bật.');
    }
    return this.TwoFactorModel.updateOne(
      { userId: new mongoose.Types.ObjectId(String(userId)) },
      { $set: { pendingSecret: encryptedSecret } },
      { upsert: true },
    );
  }

  async activateTwoFactor(userId: string, encryptedSecret: string, recoveryHashes: string[], lastStep: number) {
    await this.TwoFactorModel.updateOne(
      { userId: new mongoose.Types.ObjectId(String(userId)) },
      { $set: { secret: encryptedSecret, pendingSecret: null, recoveryCodes: recoveryHashes, lastStep } },
      { upsert: true },
    );
    return this.UserModel.updateOne({ _id: userId }, { $set: { twoFactorEnabled: true } });
  }

  async disableTwoFactor(userId: string) {
    await this.TwoFactorModel.deleteOne({ userId: new mongoose.Types.ObjectId(String(userId)) });
    return this.UserModel.updateOne(
      { _id: userId },
      {
        $set: { twoFactorEnabled: false },
        $unset: { twoFactorSecret: 1, twoFactorPendingSecret: 1, twoFactorRecoveryCodes: 1, twoFactorLastStep: 1 },
      },
    );
  }

  async setTwoFactorRecoveryCodes(userId: string, recoveryHashes: string[]) {
    return this.TwoFactorModel.updateOne(
      { userId: new mongoose.Types.ObjectId(String(userId)) },
      { $set: { recoveryCodes: recoveryHashes } },
    );
  }

  /** Ghi nhận bước TOTP đã dùng — chỉ thành công nếu lớn hơn bước trước (chống dùng lại) */
  async markTwoFactorStepUsed(userId: string, step: number): Promise<boolean> {
    const r = await this.TwoFactorModel.updateOne(
      {
        userId: new mongoose.Types.ObjectId(String(userId)),
        $or: [{ lastStep: { $lt: step } }, { lastStep: { $exists: false } }],
      },
      { $set: { lastStep: step } },
    );
    return r.modifiedCount === 1;
  }

  /** Dùng mã khôi phục: xóa mã đó khỏi danh sách (mỗi mã chỉ dùng 1 lần) */
  async consumeTwoFactorRecoveryCode(userId: string, hash: string): Promise<boolean> {
    const r = await this.TwoFactorModel.updateOne(
      { userId: new mongoose.Types.ObjectId(String(userId)), recoveryCodes: hash },
      { $pull: { recoveryCodes: hash } },
    );
    return r.modifiedCount === 1;
  }
}
