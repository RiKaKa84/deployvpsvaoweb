export enum ReactionOn {
  POST = 'POST',
  COMMENT = 'COMMENT',
}

export enum ReactionTypes {
  OK = 'OK',
  NOT_OK = 'NOT_OK',
  LOVE_IT = 'LOVE_IT',
  WOW = 'WOW',
  SAD = 'SAD',
  U_FUNNY = 'U_FUNNY',
}

export enum REACTION_ERROR_MESSAGES {
  POST_TYPE_POST_ID_NOT_EMPTY = 'If type === "POST", postId is not empty.',
  FILE_TYPE_FILE_ID_NOT_EMPTY = 'If type === "FILE", fileId is not empty.',
  COMMENT_TYPE_COMMENT_ID_NOT_EMPTY = 'If type === "COMMENT", commentId is not empty.',
  POST_ID_IS_NOT_MONGO_ID = 'Post id is not mongo id.',
  FILE_ID_IS_NOT_MONGO_ID = 'File id is not mongo id.',
  COMMENT_ID_IS_NOT_MONGO_ID = 'Comment id is not mongo id.',
  POST_ID_REQUIRED = 'If on === "POST" postId must required.',
  FILE_ID_REQUIRED = 'If on === "FILE" fileId must required.',
  COMMENT_ID_REQUIRED = 'If on === "COMMENT" commentId must required.',
}

export enum REACTION_SUCCESS_MESSAGES {
  CREATE_REATION_SUCCESS = 'Create reaction success.',
  REMOVE_REACTION_SUCCESS = 'Remove reaction success.',
  GET_REACTION_SUCCESS = 'Get reaction success.',
  GET_REACTION_BY_TYPE_SUCCESS = 'Get reaction by type success.',
}
