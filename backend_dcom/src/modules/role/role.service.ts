import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  forwardRef,
} from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { EmitCommand } from 'src/common/common.emit.command';
import { UsersService } from '../users/users.service';
import { RoleEnum } from './enums/role.enum';
import { RoleDocument } from './interfaces/role.interface';
import { ROLE_MODEL } from './schemas/role.schema';
@Injectable()
export class RoleService {
  constructor(
    @InjectModel(ROLE_MODEL) private readonly RoleModel: Model<RoleDocument>,
    @Inject(forwardRef(() => UsersService))
    private readonly userService: UsersService,
  ) {}

  @OnEvent(EmitCommand.USER_CREATED, { async: true })
  async createRole(userId: string) {
    const userFound = await this.userService.findUserById(userId);
    if (!userFound) {
      throw new HttpException(
        'user not found !',
        HttpStatus.PRECONDITION_FAILED,
      );
    }
    return await this.RoleModel.create({
      userId: userId,
      name: RoleEnum.USER,
    }).catch((err) => err.toString());
  }

  async create(userId: string) {
    const userFound = await this.userService.findUserById(userId);
    if (!userFound) {
      throw new HttpException(
        'user not found !',
        HttpStatus.PRECONDITION_FAILED,
      );
    }
    return await this.RoleModel.create({
      userId: userId,
      name: RoleEnum.USER,
    }).catch((err) => err.toString());
  }

  async findAll() {
    return await this.RoleModel.find().populate({
      path: 'userId',
      select: '-password',
    });
  }

  async checkRoleAdminByUserId(userId: string) {
    return await this.RoleModel.findOne({
      userId,
      name: RoleEnum.ADMIN,
      isDeleted: false,
    });
  }
}
