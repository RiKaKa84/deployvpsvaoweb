import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';
import { FriendRequest } from '../user-relationship.constant';


const FRIEND_REQUEST_MODEL = 'friend-requests';

const FriendRequestSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Types.ObjectId,
      ref: USER_MODEL,
      required: true,
    },
    receiverId: {
      type: mongoose.Types.ObjectId,
      ref: USER_MODEL,
      required: true,
    },
    type: {
      type: String,
      enum: Object.values(FriendRequest),
      required: false,
      default: FriendRequest.PENDING,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  { timestamps: true, collection: FRIEND_REQUEST_MODEL },
);

export { FriendRequestSchema, FRIEND_REQUEST_MODEL };
