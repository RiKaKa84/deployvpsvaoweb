import {
  BadGatewayException,
  HttpStatus,
  Inject,
  Injectable,
  forwardRef,
} from '@nestjs/common';
import mongoose, { Model, mongo } from 'mongoose';
import { TaskDocument } from './interfaces/task.interface';
import { CreateTaskDto } from './dtos/create-task.dto';
import { RoleService } from '../role/role.service';
import { EReturnStatus, GLOBAL_MESSAGES } from 'src/common/common.constant';
import { TASK_MODEL } from './schemas/task.schema';
import { InjectModel } from '@nestjs/mongoose';
import {
  TASK_ERROR_MESSAGE,
  TASK_SUCCESS_MESSAGE,
  TaskAction,
  TaskName,
} from './task.constant';
import { CommonReturn } from 'src/common/helpers';
import { USER_TASK_MODEL } from '../users/schemas/user-task.schema';
import { UsersService } from '../users/users.service';

@Injectable()
export class TaskService {
  constructor(
    @InjectModel(TASK_MODEL)
    private readonly TaskModel: Model<TaskDocument>,
    @Inject(forwardRef(() => RoleService))
    private readonly roleService: RoleService,
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
  ) {}

  async createTask(userId: string, createTaskInput: CreateTaskDto) {
    const checkPermissionAdmin = await this.roleService.checkRoleAdminByUserId(
      userId,
    );
    const { action, numberTask, quantityToken, description } = createTaskInput;

    const requirement: Record<any, any> = {};
    if (quantityToken) {
      requirement.quantityToken = quantityToken;
    }
    if (description) {
      requirement.description = description;
    }
    requirement.action = action;
    requirement.numberTask = numberTask;
    if (!checkPermissionAdmin) {
      throw new BadGatewayException(GLOBAL_MESSAGES.PERMISSION_DENIED);
    }
    const createTask = await this.TaskModel.create({ ...requirement });
    if (!createTask) {
      throw new BadGatewayException(TASK_ERROR_MESSAGE.CREATE_TASK_ERROR);
    }
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { task: createTask },
      message: TASK_SUCCESS_MESSAGE.CREATE_TASK_SUCCESS,
    });
  }

  async findTaskById(taskId: string) {
    return await this.TaskModel.findOne({ _id: taskId, isDeleted: false });
  }

  async getListTask() {
    return await this.TaskModel.find({ isDeleted: false });
  }

  async getTaskDaily(userId: string) {
    const currentDate = new Date().getTime();
    const getDay = new Date(currentDate).getDate();
    const getMonth = new Date(currentDate).getMonth();
    const getYear = new Date(currentDate).getFullYear();
    const firstDate = new Date(getYear, getMonth, getDay, 0, 0, 0);
    const lastDate = new Date(getYear, getMonth, getDay, 23, 59);

    const getTaskDaily = await this.TaskModel.aggregate([
      {
        $match: {
          isDeleted: false,
        },
      },
      {
        $lookup: {
          from: USER_TASK_MODEL,
          localField: '_id',
          foreignField: 'taskId',
          as: 'userTask',
          pipeline: [
            {
              $match: {
                isDeleted: false,
                userId: new mongoose.Types.ObjectId(userId),
                $and: [
                  {
                    createdAt: { $gte: firstDate },
                  },
                  {
                    createdAt: { $lte: lastDate },
                  },
                ],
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
        $addFields: {
          isDone: {
            $cond: {
              if: '$userTask',
              then: true,
              else: false,
            },
          },
        },
      },
      {
        $project: {
          userTask: 0,
        },
      },
    ]);
    const countUserAction = await this.usersService.countUserAction(userId);

    getTaskDaily.map((el) => {
      if (el.action === TaskAction.CREATE_POST) {
        el.numberTaskDone = countUserAction.countPost;
      }
      if (el.action === TaskAction.CREATE_COMMENT) {
        el.numberTaskDone = countUserAction.countComment;
      }
      if (el.action === TaskAction.LIKE_POST) {
        el.numberTaskDone = countUserAction.countReaction;
      }
      if (el.action === TaskAction.SHARE_POST) {
        el.numberTaskDone = countUserAction.countSharePost;
      }
    });

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { getTaskDaily },
      message: 'Get task successfully',
    });
  }
}
