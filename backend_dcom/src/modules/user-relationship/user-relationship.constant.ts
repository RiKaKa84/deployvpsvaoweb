export enum FriendRequest {
  PENDING = 'pending',
  ACCEPT = 'accept',
  IGNORED = 'ignored',
}

export enum UserRelationship {
  FRIEND = 'friend',
  LOVER = 'lover',
  BROTHERHOOD = 'brother-hood',
  SISTERS = 'sisters',
  FAMILY = 'family',
  BLOCKED = 'blocked',
}
export enum USER_REQUEST_ERROR_MESSAGES {
  CANCEL_FRIEND_REQUEST_ERROR = 'Cancel friend request error.',
}
export enum USER_REQUEST_SUCCESS_MESSAGES {
  CREATE_FRIEND_REQUEST_SUCCESS = 'Create friend request success.',
  CREATE_RELATIONSHIP_SUCCESS = 'Create relationship successfully.',
  REFUSE_RELATIONSHIP_SUCCESSFULLY = 'Refuse relationship successfully.',
  REMOVE_FRIEND_SUCCESS = 'Remove friend success.',
  CHECK_FRIEND_SUCCESSFULLY = 'Check friends successfully.',
  GET_FRIEND_LIST_SUCCESSFULLY = 'Get friend list successfully.',
  GET_FRIEND_ADD_RECENT_SUCCESSFULLY = 'Get friend added recent successfully.',
  GET_FRIEND_IGNORED_SUCCESSFULLY = 'Get friend ignored  successfully.',
  BLOCKED_FRIEND_SUCCESSFULLY = 'Blocked friend successfully.',
  GET_LIST_USER_BLOCKED_SUCCESSFULLY = 'Get list user blocked  successfully.',
  GET_LIST_FRIEND_SUCCESSFULLY = 'Get list friend successfully.',
  GET_PENDING_FRIEND_SUCCESSFULLY = 'Get pending friend successfully.',
  GET_LIST_FRIEND_REQUESTS_SUCCESS = 'Get list friend requests success.',
  CANCEL_FRIEND_REQUEST_SUCCESS = 'Cancel friend request success.',
}
