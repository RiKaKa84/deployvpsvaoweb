import * as mongoose from 'mongoose';
import { USER_MODEL } from 'src/modules/users/schemas/user.schema';
import { UserRelationship } from '../user-relationship.constant';

const USER_RELATIONSHIP_MODEL = 'user-relationships';

const UserRelationshipSchema = new mongoose.Schema(
  {
    users: {
      type: [mongoose.Schema.Types.ObjectId],
      required: true,
      ref: USER_MODEL,
      maxLength: 2,
      minLength: 2,
    },
    relationship: {
      type: String,
      enum: Object.values(UserRelationship),
      required: false,
      default: UserRelationship.FRIEND,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      required: false,
      ref: USER_MODEL,
      default: null,
    },
    isBlocked: {
      type: Boolean,
      required: false,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: USER_RELATIONSHIP_MODEL,
    collation: { locale: 'en_US', strength: 1 },
  },
);

export { UserRelationshipSchema, USER_RELATIONSHIP_MODEL };
