import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TokenDocument } from './interfaces/token.interface';
import { TOKEN_MODEL } from './schemas/token.schema';
import { CreateTokenDto } from './dtos/create-token.dto';
import { OnEvent } from '@nestjs/event-emitter';
import { EmitCommand } from 'src/common/common.emit.command';
import { TOKEN_TRANSACTION_MODEL } from './schemas/token-transaction.schema';
import { TokenTransactionDocument } from './interfaces/token-post.interface';
import { DonateTokenDto } from './dtos/donate-token.dto';
import { CommonReturn, paginatingFind } from 'src/common/helpers';
import { EReturnStatus } from 'src/common/common.constant';
import { PostService } from '../post/post.service';
import { EarnTokenDto } from './dtos/earn-token.dto';
import { TOKEN_TRANSACTION_TYPE } from './token.constant';
import { StakeTokenDto } from './dtos/stake-token.dto';
import { GetTransactionTokenQueryDto } from './dtos/get-transaction-token.dto';
import * as mongoose from 'mongoose';
import { POST_MODEL } from '../post/schemas/post.schema';
import { USER_MODEL } from '../users/schemas/user.schema';
import { USER_TASK_MODEL } from '../users/schemas/user-task.schema';
import { TASK_MODEL } from '../task/schemas/task.schema';
import { DepositTokenDto } from './dtos/deposit-token.dto';
@Injectable()
export class TokenUserService {
  constructor(
    @InjectModel(TOKEN_MODEL)
    private readonly TokenModel: Model<TokenDocument>,
    @InjectModel(TOKEN_TRANSACTION_MODEL)
    private readonly TokenTransactionModel: Model<TokenTransactionDocument>,
    private readonly postService: PostService,
  ) {}

  @OnEvent(EmitCommand.USER_CREATE_TOKEN_SCHEMA, { async: true })
  async createToken(createTokenInput: CreateTokenDto) {
    const { ownerId } = createTokenInput;
    return await this.TokenModel.create({ ownerId });
  }

  async earnToken(earnTokenInput: EarnTokenDto) {
    const {
      quantityToken,
      type,
      ownerIdToken,
      postId,
      receiverId,
      senderId,
      userTaskId,
    } = earnTokenInput;
    const tokenFound = await this.TokenModel.findOne({
      isDeleted: false,
      ownerId: ownerIdToken,
    });
    if (type === TOKEN_TRANSACTION_TYPE.TASK) {
      if (!quantityToken || !userTaskId) {
        throw new BadRequestException('param in body error.');
      }
      const newTotal = tokenFound.total + quantityToken;
      const newCurrentTotal = tokenFound.currentTotal + quantityToken;
      const updateToken = await this.TokenModel.findOneAndUpdate(
        {
          ownerId: ownerIdToken,
          isDeleted: false,
        },
        {
          total: newTotal,
          currentTotal: newCurrentTotal,
        },
        { new: true },
      );
      const tokenTransaction = await this.TokenTransactionModel.create({
        type,
        userTaskId,
        receiverId: ownerIdToken,
        quantityToken,
      });
      return tokenTransaction;
    }
    if (type === TOKEN_TRANSACTION_TYPE.DONATE) {
      if (!quantityToken || !senderId || !receiverId || !postId) {
        throw new BadRequestException('param in body error.');
      }
      const newTotal = tokenFound.total + quantityToken;
      const newCurrentTotal = tokenFound.currentTotal + quantityToken;
      const updateToken = await this.TokenModel.findOneAndUpdate(
        {
          ownerId: ownerIdToken,
          isDeleted: false,
        },
        {
          total: newTotal,
          currentTotal: newCurrentTotal,
        },
        { new: true },
      );
      const tokenTransaction = await this.TokenTransactionModel.create({
        type,
        receiverId,
        senderId,
        postId,
        quantityToken,
      });
      return tokenTransaction;
    }
    if (type === TOKEN_TRANSACTION_TYPE.STAKE) {
      if (!quantityToken || !senderId || !postId) {
        throw new BadRequestException('param in body error.');
      }
      const tokenTransaction = await this.TokenTransactionModel.create({
        type,
        senderId,
        postId,
        quantityToken,
      });
      return tokenTransaction;
    }
  }
  async findTokenByUserId(userId: string) {
    return await this.TokenModel.findOne({
      ownerId: userId,
      isDeleted: false,
    });
  }

  async donateToken(userId: string, donateTokenInput: DonateTokenDto) {
    // API cũ (đọc số dư rồi mới ghi → có thể tặng vượt số dư khi bấm nhanh). Dùng POST /wallet/donate.
    throw new HttpException('API đã thay bằng /wallet/donate.', HttpStatus.GONE);
    const userToken = await this.findTokenByUserId(userId);
    const { postId, quantityToken } = donateTokenInput;
    const postFound = await this.postService.findPostByPostId(postId);
    if (!postFound) {
      throw new BadRequestException('post not found.');
    }
    if (postFound.ownerId.toString() === userId.toString()) {
      throw new BadRequestException('Owner post can not donate.');
    }
    if (userToken.currentTotal < quantityToken) {
      throw new BadRequestException('you do not have enough tokens.');
    }
    const earnTokenParm: EarnTokenDto = {
      postId,
      quantityToken,
      senderId: userId,
      receiverId: postFound.ownerId,
      ownerIdToken: postFound.ownerId,
      type: TOKEN_TRANSACTION_TYPE.DONATE,
    };
    const updateToken = await this.earnToken(earnTokenParm);
    await this.TokenModel.findOneAndUpdate(
      {
        ownerId: userId,
        isDeleted: false,
      },
      {
        currentTotal: userToken.currentTotal - quantityToken,
      },
    );
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.CREATED,
      data: { updateToken },
      message: 'Donate token successfully.',
    });
  }

  async stakeToken(userId: string, stakeTokenInput: StakeTokenDto) {
    const userToken = await this.findTokenByUserId(userId);
    const { postId, quantityToken } = stakeTokenInput;
    const postFound = await this.postService.findPostByPostId(postId);
    if (!postFound) {
      throw new BadRequestException('post not found.');
    }
    if (!Number.isInteger(quantityToken) || quantityToken <= 0) {
      throw new BadRequestException('Số token không hợp lệ.');
    }
    // Trừ nguyên tử: chỉ thành công khi đủ số dư (chống bấm nhanh nhiều lần)
    const debited = await this.TokenModel.updateOne(
      { ownerId: userId, isDeleted: false, currentTotal: { $gte: quantityToken } },
      { $inc: { currentTotal: -quantityToken } },
    );
    if (debited.modifiedCount !== 1) {
      throw new BadRequestException('Số dư token không đủ.');
    }
    const earnTokenParm: EarnTokenDto = {
      postId,
      quantityToken,
      senderId: userId,
      ownerIdToken: postFound.ownerId,
      type: TOKEN_TRANSACTION_TYPE.STAKE,
    };
    const updateToken = await this.earnToken(earnTokenParm);
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.CREATED,
      data: { updateToken },
      message: 'stake token successfully.',
    });
  }

  async getTransactionToken(
    userId: string,
    getTransactionTokenQueryInput: GetTransactionTokenQueryDto,
  ) {
    const { page, limit } = getTransactionTokenQueryInput;
    const vPage = page && Number(page) && Number(page) > 0 ? Number(page) : 1;
    const vLimit =
      limit && Number(limit) && Number(limit) > 0 ? Number(limit) : 10;
    const offset = (vPage - 1) * limit;

    const tokenTransaction = await this.TokenTransactionModel.aggregate([
      {
        $match: {
          isDeleted: false,
          $or: [
            { receiverId: new mongoose.Types.ObjectId(userId) },
            {
              senderId: new mongoose.Types.ObjectId(userId),
            },
          ],
        },
      },
      { $sort: { createdAt: -1 } },
      { $skip: offset },
      { $limit: vLimit },
      {
        $lookup: {
          from: POST_MODEL,
          localField: 'postId',
          foreignField: '_id',
          as: 'post',
        },
      },
      {
        $lookup: {
          from: USER_TASK_MODEL,
          localField: 'userTaskId',
          foreignField: '_id',
          as: 'userTask',
          pipeline: [
            {
              $match: {
                isDeleted: false,
              },
            },
            {
              $lookup: {
                from: TASK_MODEL,
                localField: 'taskId',
                foreignField: '_id',
                as: 'task',
              },
            },
            {
              $unwind: {
                path: '$task',
                preserveNullAndEmptyArrays: true,
              },
            },
          ],
        },
      },
      {
        $unwind: {
          path: '$userTask',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$post',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'receiverId',
          foreignField: '_id',
          as: 'userReceiver',
        },
      },
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'senderId',
          foreignField: '_id',
          as: 'userSender',
        },
      },
      {
        $lookup: {
          from: USER_MODEL,
          localField: 'receiverId',
          foreignField: '_id',
          as: 'checkIsReceiver',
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
        $unwind: {
          path: '$userReceiver',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$checkIsReceiver',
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
        $addFields: {
          isReceiver: {
            $cond: {
              if: '$checkIsReceiver',
              then: true,
              else: false,
            },
          },
        },
      },
      {
        $project: {
          checkIsReceiver: 0,
        },
      },
    ]);
    const totalCount = await this.TokenTransactionModel.countDocuments({
      isDeleted: false,
      $or: [
        { receiverId: new mongoose.Types.ObjectId(userId) },
        {
          senderId: new mongoose.Types.ObjectId(userId),
        },
      ],
    });
    const pageDetail = paginatingFind(totalCount, vPage, vLimit);

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { pageDetail, tokenTransaction },
      message: 'get token transaction successfully',
    });
  }

  @OnEvent(EmitCommand.DEPOSIT_TOKEN, { async: true })
  async depositToken(depositTokenInput: DepositTokenDto) {
    const { payId, quantityToken, receiverId, type } = depositTokenInput;
    const tokenTran = await this.TokenTransactionModel.create(
      depositTokenInput,
    );
    const tokenFound = await this.TokenModel.findOne({
      ownerId: receiverId,
      isDeleted: false,
    });
    const token = await this.TokenModel.findOneAndUpdate(
      {
        ownerId: receiverId,
        isDeleted: false,
      },
      {
        currentTotal: tokenFound.currentTotal + quantityToken,
        total: tokenFound.total + quantityToken,
      },
    );
    return true;
  }

  @OnEvent(EmitCommand.WITHDRAW_TOKEN, { async: true })
  async withdrawToken(depositTokenInput: DepositTokenDto) {
    const { payId, quantityToken, receiverId, type } = depositTokenInput;
    const tokenTran = await this.TokenTransactionModel.create(
      depositTokenInput,
    );
    const tokenFound = await this.TokenModel.findOne({
      ownerId: receiverId,
      isDeleted: false,
    });
    const token = await this.TokenModel.findOneAndUpdate(
      {
        ownerId: receiverId,
        isDeleted: false,
      },
      {
        currentTotal: tokenFound.currentTotal - quantityToken,
      },
    );
    return true;
  }

  async getUserToken(userId: string) {
    const token = await this.TokenModel.findOne({
      ownerId: userId,
      isDeleted: false,
    });
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { token },
      message: 'Get user token successfully.',
    });
  }
  async getCurrentTokenByUserId(userId: string) {
    return await this.TokenModel.findOne({ ownerId: userId, isDeleted: false });
  }
}
