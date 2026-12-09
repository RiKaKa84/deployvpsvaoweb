export enum PostActionOn {
  PERSONAL = 'PERSONAL',
  GROUP_HUB = 'GROUP_HUB',
  GROUP_EVENT = 'GROUP_EVENT',
  GROUP_ANNOUNCEMENT = 'GROUP_ANNOUNCEMENT',
}


export enum PostTypes {
  NORMAL = 'NORMAL',
  EVENT = 'EVENT',
  SHARE = 'SHARE',
}

export enum PostPrivacies {
  PUBLIC = 'PUBLIC',
  ONLY_ME = 'ONLY_ME',
  FRIENDS = 'FRIENDS',
  GROUP = 'GROUP',
}


export enum POST_ERROR_MESSAGES {
  POST_NOT_FOUND = 'Post not found.',
  REF_POST__NOT_FOUND = 'Post not found.',
  ORIGIN_POST_NOT_FOUND = 'Origin post not found.',
  CONTENT_AND_FILES_EMPTY = 'Content and file cannot be empty at the same time.',
  CONTENT_AND_ALBUM_IN_POST_EMPTY = 'Content and album in post cannot be empty at the same time.',
  TYPE_NORMAL_ERROR = 'Type must be NORMAL.',
  TYPE_POSTER_ERROR = 'Type must be POSTER.',
  TYPE_SHARE_ERROR = 'Type must be SHARE.',
  CREATE_POST_ERROR = 'Create post error.',
  CREATE_NORMAL_POST_ERROR = 'Create normal post error.',
  CREATE_POST_POSTER_ERROR = 'Create normal post poster error.',
  CREATE_POST_SHARE_ERROR = 'Create normal post share error.',
  UPDATE_NORMAL_EMPTY = 'Data in Update normal is not empty.',
  UPDATE_SHARE_EMPTY = 'Data in Update post share is not empty.',
  UPDATE_POSTER_EMPTY = 'Data in Update post poster is not empty.',
  PERMISSION_IN_FILE = 'Cannot permission in file.',
  UPDATE_POST_ERROR = 'Update post error.',
  UPDATE_POST_POSTER_ERROR = 'Update post poster error.',
  COMMUNITY_REQUIRED = 'ComunityId is required.',
  POST_NORMAL_TYPE_ERROR = 'You can only update post normal.',
  POST_SHARE_TYPE_ERROR = 'You can only update post share.',
  POST_POSTER_TYPE_ERROR = 'You can only update post poster.',
  DELETE_POST_ERROR = 'Delete post error.',
  ONLY_VIEW_POST_PUBLIC = 'You can only view post public.',
  GET_POST_PRIVACIES_FRIEND_ERROR = 'Only friends are allowed to see',
  SHARE_POST_NOT_PUBLIC_ERROR = 'You can share post public',
}

export enum POST_SUCCESS_MESSAGES {
  CREATE_POST_NORMAL_SUCCESS = 'Create post normal success.',
  CREATE_POST_POSTER_SUCCESS = 'Create post normal success.',
  CREATE_POST_SHARE_SUCCESS = 'Share post success.',
  UPDATE_POST_SUCCESS = 'Update post success.',
  DELETE_POST_SUCCESS = 'Delete post success.',
  GET_POSTS_ON_USER_FEED_SUCCESS = 'Get posts on user feed success.',
  GET_POSTS_BY_ID_SUCCESS = 'Get post by id success.',
}

// export enum POST_ERROR_MESSAGESS {
//   POST_NOT_FOUND = 'Post not found.',
//   CONTENT_AND_FILES_EMPTY = 'Content and file cannot be empty at the same time.',
//   TYPE_NORMAL_ERROR = 'Type must be NORMAL.',
//   CREATE_POST_ERROR = 'Create post error.',
//   CREATE_NORMAL_POST_ERROR = 'Create normal post error.',
// }