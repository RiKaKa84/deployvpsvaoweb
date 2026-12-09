import mongoose from 'mongoose';

export enum UserResponseString {
  USER_EXISTED = 'User existed',
  USER_NOT_EXISTED = 'User not existed',
}

export enum USER_REPORT_TYPE {
  POST = 'POST',
  USER = 'USER',
}

export interface IUpdatePassword {
  newPassword: string;
  userId: string | mongoose.Types.ObjectId;
}

export enum USER_SUCCESS_MESSAGES {
  USER_BAD_REQUEST = 'Can not access.',
  UNAUTHORIZED = 'Unauthorized.',
  USER_CREATED = 'User created.',
  GET_USER_SUCCESS = 'Get user success.',
  CREATE_USER_COMMUNITY_SUCCESS = 'Create user community success.',
  UPDATE_NEW_EMAIL_SUCCESS = 'Updated new email success.',
  UPDATED_USER_INFO_SUCCESS = 'Updated user info success.',
  EMAIL_CAN_USE = 'Email can use.',
  EMAIL_EXISTED = 'Email existed.',
  DOB_INVALID = 'Date of birth invalid. Following format mm-dd-yyyy.',
}
export enum USER_ERROR_MESSAGES {
  WRONG_PASSWORD = 'Wrong password',
  PASSWORD_NOT_MATCH = 'New password must be not same old password.',
  USER_NOT_FOUND = 'User not found .',
  CHECK_LIST_USER_ERROR = 'Check list mentions invalid.',
  USER_MENTION_ID_ERROR = 'User mention Id invalid.',
  USER_NOT_IN_COMMUNITY = 'User not in community.',
  USER_BLOCKED = 'User blocked.',
  USER_ID_INVALID = 'userId invalid.',
}
