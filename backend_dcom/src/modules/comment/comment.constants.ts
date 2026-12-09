export enum CommentOn {
  POST = 'POST',
  FILE = 'FILE',
  TASK = 'TASK',
  TOPIC = 'TOPIC',
}

export enum COMMENT_ERROR_MESSAGES {
  POST_TYPE_POST_ID_NOT_EMPTY = 'If type === "POST" & postId is not empty.',
  FILE_TYPE_FILE_ID_NOT_EMPTY = 'If type === "FILE" & fileId is not empty.',
  TASK_TYPE_TASK_ID_NOT_EMPTY = 'If type === "TASK" & taskId is not empty.',
  TOPIC_TYPE_TOPIC_ID_NOT_EMPTY = 'If type === "TOPIC" & topicId is not empty.',
  POST_ID_IS_NOT_MONGO_ID = 'postId must be mongo id.',
  FILE_ID_IS_NOT_MONGO_ID = 'fileId must be mongo id.',
  REF_COMMNET_NOT_FOUND = 'Ref commnet not found.',
  CREATE_POST_SHARE_COMMENT_ERROR = 'Create post share comment error.',
  COMMENT_ID_IS_NOT_MONGOID = 'CommentId is not mongoid.',
  COMMENT_NOT_FOUND = 'Comment not found.',
  PERMISSION_FAIL = 'Permission fail.',
  COMMENT_FILE_NOT_EMPTY = 'Content and file do not be emptied at the same time.',
}

export enum COMMENT_SUCCESS_MESSAGES {
  CREATE_COMMENT_SUCCESS = 'Create comment success.',
  CREATE_SHARE_COMMENT_SUCCESS = 'Create share comment success.',
  GET_COMMENTS_SUCCESS = 'Get comments success.',
  DELETE_COMMENT_SUCCESS = 'Delete comment success.',
  UPDATE_COMMENT_SUCCESS = 'Update comment success.',
}
