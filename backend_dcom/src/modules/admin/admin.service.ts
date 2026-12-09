import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { USER_MODEL } from '../users/schemas/user.schema';
import { Model } from 'mongoose';
import { UserDocument } from '../users/interfaces/user.interface';
import { RoleService } from '../role/role.service';
import { EReturnStatus, GLOBAL_MESSAGES } from 'src/common/common.constant';
import { SORT_TYPE, StatisticalUserDto } from './dto/statistical-user.dto';
import { ROLE_MODEL } from '../role/schemas/role.schema';
import { CommonReturn, paginating, paginatingFind } from 'src/common/helpers';
import { TOKEN_MODEL } from '../token/schemas/token.schema';
import { USER_REPORT_MODEL } from '../users/schemas/user-report.schema';
import { UserReportDocument } from '../users/interfaces/user-report.interface';
import { GetListReportPostDto } from './dto/get-list-report-post.dto';
import { POST_MODEL } from '../post/schemas/post.schema';
import { POST_NORMAL_MODEL } from '../post/schemas/posts/normal-post.schema';
import { POST_SHARE_MODEL } from '../post/schemas/posts/shared-post.schema';
import { DeleteReportDto } from './dto/delete-report-port.dto';
import { DeletePostByIdDto } from './dto/delete-post-by-id.dto';
import { PostService } from '../post/post.service';
import { USER_REPORT_TYPE } from '../users/user.constants';
import { GetListUserReportDto } from './dto/get-list-user-report.dto';
import { DeleteUserDto } from './dto/delete-user.dto';
import { TokenDocument } from '../token/interfaces/token.interface';
import { PAY_MODEL } from '../paypal/schemas/pay.schema';
import { PayDocument } from '../paypal/interfaces/pay.interface';
import { PAY_TYPE } from '../paypal/pay.constant';
import { PostDocument } from '../post/interfaces/post.interface';
import { COMMENT_MODEL } from '../comment/schemas/comment.schema';
import { CommentDocument } from '../comment/interfaces/comment.interface';
import { PostTypes } from '../post/post.constants';
import { REACTION_MODEL } from '../reaction/schemas/reaction.schema';
import { ReactionDocument } from '../reaction/interfaces/reaction.interface';
import { TOKEN_TRANSACTION_MODEL } from '../token/schemas/token-transaction.schema';
import { TokenTransactionDocument } from '../token/interfaces/token-post.interface';
import { TOKEN_TRANSACTION_TYPE } from '../token/token.constant';
import {
  GetTransactionPayAdminDto,
  PAY_TYPE_ADMIN,
} from './dto/get-transaction-pay.dto';
import { GetDeletedUserDto } from './dto/get-deleted-user.dto';
import { RestoreUserDto } from './dto/restore-user.dto';
import { DeletePayTransactionDto } from './dto/delete-transaction-pay.dto';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(USER_MODEL)
    private readonly UserModel: Model<UserDocument>,
    private readonly roleService: RoleService,
    @InjectModel(USER_REPORT_MODEL)
    private readonly UserReportModel: Model<UserReportDocument>,
    private readonly postService: PostService,
    @InjectModel(TOKEN_MODEL)
    private readonly TokenModel: Model<TokenDocument>,
    @InjectModel(PAY_MODEL)
    private readonly PayModel: Model<PayDocument>,
    @InjectModel(POST_MODEL)
    private readonly PostModel: Model<PostDocument>,
    @InjectModel(COMMENT_MODEL)
    private readonly CommentModel: Model<CommentDocument>,
    @InjectModel(REACTION_MODEL)
    private readonly ReactionModel: Model<ReactionDocument>,
    @InjectModel(TOKEN_TRANSACTION_MODEL)
    private readonly TokenTransactionModel: Model<TokenTransactionDocument>,
  ) {}

  async statisticalUser(
    userId: string,
    statisticalUserInput: StatisticalUserDto,
  ) {
    const { page, limit, fullname, sort, email } = statisticalUserInput;
    const vPage = page && Number(page) && Number(page) > 0 ? Number(page) : 1;
    const vLimit =
      limit && Number(limit) && Number(limit) > 0 ? Number(limit) : 10;
    const offset = (vPage - 1) * vLimit;
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const sortType: Record<string, any> = {};
    if (!sort) {
      sortType.createdAt = -1;
    } else {
      if (sort === SORT_TYPE.DESC) {
        sortType.createdAt = -1;
      } else {
        sortType.createdAt = 1;
      }
    }
    const query = [];
    if (fullname && fullname.trim().length) {
      const listKeyword = fullname.split(' ');

      listKeyword.map((el) => {
        query.push({ fullname: new RegExp(el, 'i') });
      });
    }
    if (email && email.trim().length) {
      const listKeyword = email.split(' ');

      listKeyword.map((el) => {
        query.push({ email: new RegExp(el, 'i') });
      });
    }
    let isQuery = null;
    if (email || fullname) {
      isQuery = query;
    } else {
      isQuery = [{}];
    }
    console.log(isQuery);
    const listUser = await this.UserModel.aggregate([
      {
        $match: {
          isDeleted: false,
          $or: isQuery,
        },
      },
      {
        $lookup: {
          from: ROLE_MODEL,
          localField: '_id',
          foreignField: 'userId',
          as: 'role',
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
          from: TOKEN_MODEL,
          localField: '_id',
          foreignField: 'ownerId',
          as: 'token',
        },
      },
      {
        $unwind: {
          path: '$role',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$token',
          preserveNullAndEmptyArrays: true,
        },
      },
      { $sort: sortType },
      {
        $skip: offset,
      },
      { $limit: vLimit },
      {
        $project: {
          password: 0,
        },
      },
    ]);
    const totalDoc = await this.UserModel.countDocuments({
      isDeleted: false,
      $or: isQuery,
    });
    const pageDetail = paginatingFind(totalDoc, vPage, vLimit);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        pageDetail,
        listUser,
      },
    });
  }

  async listReportPost(
    userId: string,
    getListReportPostInput: GetListReportPostDto,
  ) {
    const { page, limit, email, fullname, sort } = getListReportPostInput;
    const vPage = page && Number(page) && Number(page) > 0 ? Number(page) : 1;
    const vLimit =
      limit && Number(limit) && Number(limit) > 0 ? Number(limit) : 10;
    const offset = (vPage - 1) * vLimit;
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const sortType: Record<string, any> = {};
    if (!sort) {
      sortType.createdAt = -1;
    } else {
      if (sort === SORT_TYPE.DESC) {
        sortType.createdAt = -1;
      } else {
        sortType.createdAt = 1;
      }
    }
    const query = [];
    if (fullname && fullname.trim().length) {
      const listKeyword = fullname.split(' ');

      listKeyword.map((el) => {
        query.push({ fullname: new RegExp(el, 'i') });
      });
    }
    if (email && email.trim().length) {
      const listKeyword = email.split(' ');

      listKeyword.map((el) => {
        query.push({ email: new RegExp(el, 'i') });
      });
    }
    let isQuery = null;
    if (email || fullname) {
      isQuery = query;
    } else {
      isQuery = [{}];
    }
    const [{ listReport, totalCount }] = await this.UserReportModel.aggregate([
      {
        $facet: {
          listReport: [
            {
              $match: {
                isDeleted: false,
                type: USER_REPORT_TYPE.POST,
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
                      $or: isQuery,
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
                    },
                  },
                  {
                    $lookup: {
                      from: POST_SHARE_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'postShare',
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
              $unwind: '$userSender',
            },
            { $sort: sortType },
            { $skip: offset },
            { $limit: vLimit },
          ],
          totalCount: [
            {
              $match: {
                isDeleted: false,
                type: USER_REPORT_TYPE.POST,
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
                      $or: isQuery,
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
                    },
                  },
                  {
                    $lookup: {
                      from: POST_SHARE_MODEL,
                      localField: '_id',
                      foreignField: 'postId',
                      as: 'postShare',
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
              $unwind: '$userSender',
            },
            {
              $count: 'totalCount',
            },
          ],
        },
      },
    ]);
    const pageDetail = paginating(totalCount, vPage, vLimit);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        pageDetail,
        listReport,
      },
      message: 'Get list report successfully',
    });
  }

  async deleteUserReport(userId: string, deleteReportInput: DeleteReportDto) {
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const { reportId } = deleteReportInput;
    const deleteReportPost = await this.UserReportModel.findOneAndUpdate(
      {
        _id: reportId,
        isDeleted: false,
      },
      {
        isDeleted: true,
      },
      { new: true },
    );
    if (!deleteReportInput) {
      throw new BadRequestException('Delete report error.');
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Delete report successfully.',
    });
  }

  async deletePostById(userId: string, deletePostByIdInput: DeletePostByIdDto) {
    const { postId } = deletePostByIdInput;
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const postDelete = await this.postService.deletePostByIdInAdmin(postId);
    if (!postDelete) {
      throw new BadRequestException('Delete post error.');
    }
    await this.UserReportModel.updateMany(
      { postId, isDeleted: false },
      { isDeleted: true, isReport: true },
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'delete post successfully',
    });
  }

  async getListUserReport(
    userId: string,
    getListUserReportInput: GetListUserReportDto,
  ) {
    const {
      page,
      limit,
      emailReported,
      emailSender,
      nameReported,
      sort,
      description,
    } = getListUserReportInput;
    const vPage = page && Number(page) && Number(page) > 0 ? Number(page) : 1;
    const vLimit =
      limit && Number(limit) && Number(limit) > 0 ? Number(limit) : 10;
    const offset = (vPage - 1) * vLimit;
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const sortType: Record<string, any> = {};
    if (!sort) {
      sortType.createdAt = -1;
    } else {
      if (sort === SORT_TYPE.DESC) {
        sortType.createdAt = -1;
      } else {
        sortType.createdAt = 1;
      }
    }
    const querySender = [];
    const query = [];
    if (emailReported && emailReported.trim().length) {
      const listKeyword = emailReported.split(' ');

      listKeyword.map((el) => {
        query.push({ email: new RegExp(el, 'i') });
      });
    }
    if (emailSender && emailSender.trim().length) {
      const listKeyword = emailSender.split(' ');

      listKeyword.map((el) => {
        querySender.push({ email: new RegExp(el, 'i') });
      });
    }
    const queryDescription = [];
    if (description && description.trim().length) {
      const listKeyword = description.split(' ');

      listKeyword.map((el) => {
        queryDescription.push({ description: new RegExp(el, 'i') });
      });
    }

    if (nameReported && nameReported.trim().length) {
      const listKeyword = emailSender.split(' ');

      listKeyword.map((el) => {
        query.push({ fullname: new RegExp(el, 'i') });
      });
    }

    // let isQuery = null;
    // if (emailReported || emailSender || nameReported) {
    //   isQuery = query;
    // }
    // if (!emailReported && !emailSender && !nameReported) {
    //   isQuery = [{}];
    // }
    const isQueryDescription = description ? queryDescription : [{}];
    const isQuery = emailSender ? querySender : [{}];
    let isQueryReported = null;
    if (emailReported || nameReported) {
      isQueryReported = query;
    }
    if (!emailReported && !nameReported) {
      isQueryReported = [{}];
    }
    const [{ listUserReport, totalCount }] =
      await this.UserReportModel.aggregate([
        {
          $facet: {
            listUserReport: [
              {
                $match: {
                  isDeleted: false,
                  type: USER_REPORT_TYPE.USER,
                  $or: isQueryDescription,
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
                        $or: isQuery,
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
                        $or: isQueryReported,
                      },
                    },
                  ],
                },
              },
              { $unwind: '$reportUser' },
              { $unwind: '$userSender' },
              { $sort: sortType },
              { $skip: offset },
              { $limit: vLimit },
            ],
            totalCount: [
              {
                $match: {
                  isDeleted: false,
                  type: USER_REPORT_TYPE.USER,
                  $or: isQueryDescription,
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
                        $or: isQuery,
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
                        $or: isQueryReported,
                      },
                    },
                  ],
                },
              },
              {
                $unwind: '$userSender',
              },
              { $unwind: '$reportUser' },
              {
                $count: 'totalCount',
              },
            ],
          },
        },
      ]);

    const pageDetail = paginating(totalCount, vPage, vLimit);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        pageDetail,
        listUserReport,
      },
      message: 'Get list user report successfully',
    });
  }

  async revenueStatistics(userId: string) {
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const getYear = new Date().getFullYear();
    const getMonth = new Date().getMonth();
    const tokens = await this.TokenModel.find({
      isDeleted: false,
      $and: [
        { createdAt: { $gte: new Date(getYear, getMonth, 1) } },
        { createdAt: { $lte: new Date(getYear, getMonth, 30) } },
      ],
    });
    const totalToken = tokens.reduce((accumulator, currentValue) => {
      return currentValue.currentTotal + accumulator;
    }, 0);
    //---------------------------Pay-------------------------
    //current
    const listTotalDepositThisMonth = await this.PayModel.find({
      isDeleted: false,
      type: PAY_TYPE.DEPOSIT,
      $and: [
        { createdAt: { $gte: new Date(getYear, getMonth, 1) } },
        { createdAt: { $lte: new Date(getYear, getMonth, 30) } },
      ],
    });
    const listTotalWithdrawThisMonth = await this.PayModel.find({
      isDeleted: false,
      type: PAY_TYPE.WITHDRAW,
      $and: [
        { createdAt: { $gte: new Date(getYear, getMonth, 1) } },
        { createdAt: { $lte: new Date(getYear, getMonth, 30) } },
      ],
    });
    //last yearn
    let listTotalDepositLastMonth = null;
    if (getMonth > 0) {
      listTotalDepositLastMonth = await this.PayModel.find({
        isDeleted: false,
        type: PAY_TYPE.DEPOSIT,
        $and: [
          { createdAt: { $gte: new Date(getYear, getMonth - 1, 1) } },
          { createdAt: { $lte: new Date(getYear, getMonth - 1, 30) } },
        ],
      });
    } else {
      listTotalDepositLastMonth = await this.PayModel.find({
        isDeleted: false,
        type: PAY_TYPE.DEPOSIT,
        $and: [
          { createdAt: { $gte: new Date(getYear - 1, 11, 1) } },
          { createdAt: { $lte: new Date(getYear - 1, 11, 30) } },
        ],
      });
    }
    let listTotalWithdrawLastMonth = null;
    if (getMonth > 0) {
      listTotalWithdrawLastMonth = await this.PayModel.find({
        isDeleted: false,
        type: PAY_TYPE.WITHDRAW,
        $and: [
          { createdAt: { $gte: new Date(getYear, getMonth - 1, 1) } },
          { createdAt: { $lte: new Date(getYear, getMonth - 1, 30) } },
        ],
      });
    } else {
      listTotalWithdrawLastMonth = await this.PayModel.find({
        isDeleted: false,
        type: PAY_TYPE.WITHDRAW,
        $and: [
          { createdAt: { $gte: new Date(getYear - 1, 11, 1) } },
          { createdAt: { $lte: new Date(getYear - 1, 1, 30) } },
        ],
      });
    }

    const totalDepositThisMonth = listTotalDepositThisMonth.reduce(
      (accumulator, currentValue) => {
        return accumulator + currentValue.amount;
      },
      0,
    );
    const totalDepositLastMonth = listTotalDepositLastMonth.reduce(
      (accumulator, currentValue) => {
        return accumulator + currentValue.amount;
      },
      0,
    );
    const totalWithdrawThisMonth = listTotalWithdrawThisMonth.reduce(
      (accumulator, currentValue) => {
        return accumulator + currentValue.amount;
      },
      0,
    );
    const totalWithDrawLastMonth = listTotalWithdrawLastMonth.reduce(
      (accumulator, currentValue) => {
        return accumulator + currentValue.amount;
      },
      0,
    );
    const growthTotalDeposit =
      (totalDepositThisMonth * 100) /
      (totalDepositLastMonth <= 0
        ? totalDepositThisMonth
        : totalDepositLastMonth);
    const growthTotalWithdraw =
      (totalWithdrawThisMonth * 100) /
      (totalWithDrawLastMonth <= 0
        ? totalWithdrawThisMonth
        : totalWithDrawLastMonth);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        token: {
          totalToken,
        },
        deposit: {
          totalDepositThisMonth,
          growthTotalDeposit,
        },
        withDraw: {
          totalWithdrawThisMonth,
          growthTotalWithdraw,
        },
      },
      message: 'Get statistical successfully.',
    });
  }

  async deleteUser(userId: string, deleteUserInput: DeleteUserDto) {
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const { deleteUserId } = deleteUserInput;
    const deleteUser = await this.UserModel.findOneAndUpdate(
      {
        _id: deleteUserId,
        isDeleted: false,
      },
      {
        isDeleted: true,
      },
      {
        new: true,
      },
    );
    if (!deleteUser) {
      throw new BadRequestException('Delete user error.');
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Delete user successfully.',
    });
  }

  async getTransactionPay(
    userId: string,
    getTransactionPayInput: GetTransactionPayAdminDto,
  ) {
    const {
      emailPayee,
      emailPayer,
      limit,
      page,
      payType,
      sort,
      transactionId,
    } = getTransactionPayInput;
    const vPage = page && Number(page) && Number(page) > 0 ? Number(page) : 1;
    const vLimit =
      limit && Number(limit) && Number(limit) > 0 ? Number(limit) : 10;
    const offset = (vPage - 1) * vLimit;
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const sortType: Record<string, any> = {};
    if (!sort) {
      sortType.createdAt = -1;
    } else {
      if (sort === SORT_TYPE.DESC) {
        sortType.createdAt = -1;
      } else {
        sortType.createdAt = 1;
      }
    }
    const query = [];
    if (emailPayee && emailPayee.trim().length) {
      const listKeyword = emailPayee.split(' ');

      listKeyword.map((el) => {
        query.push({ emailPayee: new RegExp(el, 'i') });
      });
    }
    if (emailPayer && emailPayer.trim().length) {
      const listKeyword = emailPayer.split(' ');

      listKeyword.map((el) => {
        query.push({ emailPayer: new RegExp(el, 'i') });
      });
    }
    if (transactionId && transactionId.trim().length) {
      const listKeyword = transactionId.split(' ');

      listKeyword.map((el) => {
        query.push({ transactionId: new RegExp(el, 'i') });
      });
    }

    let isQuery = null;
    if (emailPayee || emailPayer || transactionId) {
      isQuery = query;
    } else {
      isQuery = [{}];
    }
    const search: Record<string, any> = {
      isDeleted: false,
    };
    if (payType !== PAY_TYPE_ADMIN.ALL) {
      search.type = payType;
    }
    const [{ payTransaction, totalCount }] = await this.PayModel.aggregate([
      {
        $facet: {
          payTransaction: [
            {
              $match: {
                ...search,
                $or: isQuery,
              },
            },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'ownerId',
                foreignField: '_id',
                as: 'owner',
              },
            },
            {
              $unwind: {
                path: '$owner',
                preserveNullAndEmptyArrays: true,
              },
            },
            { $sort: sortType },
            { $skip: offset },
            { $limit: vLimit },
          ],
          totalCount: [
            {
              $match: {
                ...search,
                $or: isQuery,
              },
            },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'ownerId',
                foreignField: '_id',
                as: 'owner',
              },
            },
            {
              $unwind: {
                path: '$owner',
                preserveNullAndEmptyArrays: true,
              },
            },
            { $count: 'totalCount' },
          ],
        },
      },
    ]);
    const pageDetail = paginating(totalCount, vPage, vLimit);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        pageDetail,
        payTransaction,
      },
      message: 'Get pay transaction successfully.',
    });
  }

  async pieChart(userId: string) {
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const countPost = await this.PostModel.countDocuments({ isDeleted: false });
    const countComment = await this.CommentModel.countDocuments({
      isDeleted: false,
    });
    const countShare = await this.PostModel.countDocuments({
      isDeleted: false,
      type: PostTypes.SHARE,
    });
    const countLike = await this.ReactionModel.countDocuments({
      isDeleted: false,
    });

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {
        pie: [
          { count: countPost, labels: 'POST' },
          { count: countComment, labels: 'COMMENT' },
          { count: countShare, labels: 'SHARE' },
          { count: countLike, labels: 'LIKE' },
        ],
      },
      message: 'Get pie chart successfully.',
    });
  }

  async lineChart(userId: string) {
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const month = [
      {
        id: 1,
        month: 'January',
      },
      {
        id: 2,
        month: 'February',
      },
      {
        id: 3,
        month: 'March',
      },
      {
        id: 4,
        month: 'April',
      },
      {
        id: 5,
        month: 'May',
      },
      {
        id: 6,
        month: 'June',
      },
      {
        id: 7,
        month: 'July',
      },
      {
        id: 8,
        month: 'August',
      },
      {
        id: 9,
        month: 'September',
      },
      {
        id: 10,
        month: 'October',
      },
      {
        id: 11,
        month: 'November',
      },
      {
        id: 12,
        month: 'December',
      },
    ];
    const tokenTransaction = await this.TokenTransactionModel.aggregate([
      {
        $match: {
          isDeleted: false,
          type: { $ne: TOKEN_TRANSACTION_TYPE.WITHDRAW },
        },
      },
      {
        $project: {
          createdAt: { $month: '$createdAt' },
          createdAtYear: { $year: '$createdAt' },
          postId: 1,
          type: 1,
          senderId: 1,
          receiverId: 1,
          userTaskId: 1,
          quantityToken: 1,
          isDeleted: 1,
        },
      },
    ]);
    const lineData = await Promise.all(
      month.map((item) => {
        let sum = 0;
        sum = tokenTransaction
          .filter((el) => el.createdAt.toString() === item.id.toString())
          .reduce((accumulator, current) => {
            return accumulator + current.quantityToken;
          }, 0);
        return {
          mount: item.month,
          sum,
        };
      }),
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { lineData },
      message: 'Get line chart successfully.',
    });
  }
  async getDeletedUser(userId: string, getDeletedUserInput: GetDeletedUserDto) {
    const { email, limit, page } = getDeletedUserInput;
    const vPage = page && Number(page) && Number(page) > 0 ? Number(page) : 1;
    const vLimit =
      limit && Number(limit) && Number(limit) > 0 ? Number(limit) : 10;
    const offset = (vPage - 1) * vLimit;
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const query = [];
    if (email && email.length) {
      const splitEmail = email.split(' ');
      splitEmail.forEach((el) => {
        query.push({ email: new RegExp(el, 'i') });
      });
    }
    const isQuery = email ? query : [{}];
    const totalCount = await this.UserModel.countDocuments({
      isDeleted: true,
      $or: isQuery,
    });
    const listUser = await this.UserModel.aggregate([
      {
        $match: {
          isDeleted: true,
          $or: isQuery,
        },
      },
      {
        $lookup: {
          from: ROLE_MODEL,
          localField: '_id',
          foreignField: 'userId',
          as: 'role',
        },
      },
      {
        $unwind: {
          path: '$role',
          preserveNullAndEmptyArrays: true,
        },
      },
      { $sort: { createAt: -1 } },
      { $skip: offset },
      { $limit: vLimit },
      {
        $project: {
          password: 0,
        },
      },
    ]);
    const pageDetail = paginatingFind(totalCount, vPage, vLimit);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { pageDetail, users: listUser },
      message: 'Get list deleted user successfully.',
    });
  }

  async restoreUser(userId: string, restoreUserInput: RestoreUserDto) {
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const { userRestoreId } = restoreUserInput;
    const userFound = await this.UserModel.findOne({
      isDeleted: true,
      _id: userRestoreId,
    });
    if (!userFound) {
      throw new BadRequestException('User restore not found.');
    }
    const restoreUser = await this.UserModel.findOneAndUpdate(
      { _id: userRestoreId },
      { isDeleted: false },
      { new: true },
    );
    if (!restoreUser) {
      throw new BadRequestException('Restore user error.');
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Restore user successfully.',
    });
  }

  async deleteTransactionPay(
    userId: string,
    deletePayTransactionInput: DeletePayTransactionDto,
  ) {
    const { payId } = deletePayTransactionInput;
    const checkRoleAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    if (!checkRoleAdmin) {
      throw new BadRequestException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const payFound = await this.PayModel.findOne({
      _id: payId,
      isDeleted: false,
    });
    if (!payFound) {
      throw new BadRequestException('Pay not found.');
    }
    const deletePay = await this.PayModel.findOneAndUpdate(
      { _id: payId, isDeleted: false },
      {
        isDeleted: true,
      },
      { new: true },
    );
    if (!deletePay) {
      throw new BadRequestException('Delete pay error.');
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Delete pay successfully.',
    });
  }
}
