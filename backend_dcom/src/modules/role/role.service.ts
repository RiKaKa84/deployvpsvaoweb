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

  /** Danh sách vai trò đang hiệu lực của user (mặc định USER) */
  async getRolesByUserId(userId: string): Promise<string[]> {
    const docs = await this.RoleModel.find({ userId, isDeleted: false })
      .select('name')
      .lean();
    const names = docs.map((d: any) => d.name);
    return names.length ? Array.from(new Set(names)) : [RoleEnum.USER];
  }

  async isBanned(userId: string): Promise<boolean> {
    const found = await this.RoleModel.findOne({
      userId,
      name: RoleEnum.BANNED,
      isDeleted: false,
    }).lean();
    return !!found;
  }

  /**
   * Cấp / thu hồi một vai trò (ADMIN hoặc BANNED) cho user. Chỉ admin gọi được (RolesGuard).
   */
  async setRole(userId: string, role: RoleEnum, enabled: boolean) {
    const userFound = await this.userService.findUserById(userId);
    if (!userFound) {
      throw new HttpException('user not found !', HttpStatus.BAD_REQUEST);
    }
    if (role === RoleEnum.USER) {
      throw new HttpException(
        'Role USER là mặc định, không cần cấp.',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (enabled) {
      await this.RoleModel.updateOne(
        { userId, name: role },
        { $set: { isDeleted: false } },
        { upsert: true },
      );
    } else {
      await this.RoleModel.updateMany(
        { userId, name: role },
        { $set: { isDeleted: true } },
      );
    }
    return { userId, roles: await this.getRolesByUserId(userId) };
  }

  /** Danh sách user đang có một vai trò (vd: BANNED) */
  async listUsersByRole(role: RoleEnum) {
    return await this.RoleModel.find({ name: role, isDeleted: false })
      .sort({ updatedAt: -1 })
      .populate({ path: 'userId', select: 'email fullname avatar createdAt' })
      .lean();
  }

  async checkRoleAdminByUserId(userId: string) {
    return await this.RoleModel.findOne({
      userId,
      name: RoleEnum.ADMIN,
      isDeleted: false,
    });
  }
}
