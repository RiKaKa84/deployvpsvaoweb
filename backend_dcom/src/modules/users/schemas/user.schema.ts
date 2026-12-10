import * as mongoose from 'mongoose';
import { USER_GENDER } from '../enums/gender.enum';
import { IUser } from '../interfaces/user.interface';

const USER_MODEL = 'users';

const UserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    username: {
      type: String,
      required: false,
      default: null,
    },
    firstName: {
      type: String,
      required: false,
      default: null,
    },
    lastName: {
      type: String,
      required: false,
      default: null,
    },

    fullname: {
      type: String,
      required: false,
      default: null,
    },
    avatar: {
      type: String,
      required: false,
      default: `${process.env.AWS_S3_PUBLIC_URL || 'http://localhost:9000'}/${process.env.BUCKETS || 'dcomm'}/avatars/defaultavatar.jpg`,
    },
    coverImage: {
      type: String,
      required: false,
      default: null,
    },
    password: {
      type: String,
      required: true,
    },
    gender: {
      type: String,
      enum: USER_GENDER,
      required: false,
      default: USER_GENDER.OTHER,
    },
    dateOfBirth: {
      type: Date,
      required: false,
      default: null,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
    aboutMe: {
      type: String,
      required: false,
      default: null,
    },
    // Mọi token phát hành trước mốc này bị vô hiệu (đăng xuất mọi thiết bị)
    sessionsRevokedAt: {
      type: Date,
      required: false,
      default: null,
    },

    twoFactorEnabled: {
      type: Boolean,
      required: true,
      default: false,
    },
    twoFactorSecret: {
      type: String,
      required: false,
      default: null,
      select: false,
    },
    twoFactorPendingSecret: {
      type: String,
      required: false,
      default: null,
      select: false,
    },
    twoFactorLastStep: {
      type: Number,
      required: false,
      default: 0,
      select: false,
    },
    twoFactorRecoveryCodes: {
      type: [String],
      required: false,
      default: [],
      select: false,
    },
  },
  { timestamps: true, collection: USER_MODEL },
);

export { UserSchema, USER_MODEL };

UserSchema.pre('save', async function (next) {
  const user = this;
  const { firstName, lastName } = user;
  if (firstName && lastName) {
    user.fullname = `${lastName} ${firstName}`;
  }
  next();
});
