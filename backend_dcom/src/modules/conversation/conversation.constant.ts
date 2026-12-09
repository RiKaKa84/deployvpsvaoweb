export enum CONVERSATION_USER_TYPE {
  TEXT = 'TEXT',
  FILE = 'FILE', //luu ca message lan file
  STICKER = 'STICKER', //luu ca message lan file
}

export enum CONVERSATION_MESSAGE_ERROR {
  MESSAGE_AND_FILE_NOT_EMPTY = 'Messages and files cannot be empty at the same time',
  MESSAGE_IN_TYPE_TEXT_NOT_EMPTY = 'Messages in type text not empty.',
  FILE_IN_TYPE_FILE_NOT_EMPTY = 'File in type text not empty.',
  CONVERSATION_ID_NOT_FOUND = 'Conversation not found.',
}
