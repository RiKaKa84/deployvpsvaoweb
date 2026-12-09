import * as mongoose from 'mongoose';
import { Document } from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';
import { RoleEnum } from '../enums/role.enum';

const ROLE_MODEL = 'roles';

const RoleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      enum: RoleEnum,
      required: false,
      default: RoleEnum.USER,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: USER_MODEL,
      required: true,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  { timestamps: true, collection: ROLE_MODEL },
);

export { ROLE_MODEL, RoleSchema };
