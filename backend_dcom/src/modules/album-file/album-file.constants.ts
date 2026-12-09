export enum MediaAlbumType {
  PERSONAL = 'PERSONAL',
  GROUP = 'GROUP',
  POST = 'POST',
}

export enum MediaAlbumOrderHighlightType {
  PERSONAL = 'PERSONAL',
  GROUP = 'GROUP',
}

export enum MediaAlbumPrivacy {
  PUBLIC = 'PUBLIC',
  ONLY_ME = 'ONLY_ME',
  FRIENDS = 'FRIENDS',
}

export enum CreateMediaAlbumType {
  PERSONAL = 'PERSONAL',
  GROUP = 'GROUP',
  POST = 'POST',
}

export enum TypeOfAlbum {
  PERSONAL = 'PERSONAL',
  GROUP = 'GROUP',
}

export enum MEDIA_ALBUM_SUCCESS_MESSAGES {
  CREATE_MEDIA_ALBUM_SUCCESS = 'Create media album success.',
  DELETE_MEDIA_ALBUM_SUCCESS = 'Delete media album success.',
  CREATE_FILES_SUCCESS = 'Create files success.',
  DELETE_FILES_SUCCESS = 'Delete files success.',
  CHANGE_MEDIA_TO_ANOTHER_ALBUM_SUCCESS = 'Changed media to another album Success.',
  REMOVE_MEDIA_IN_ALBUM_SUCCESS = 'Remove media in album success.',
  GET_USER_ALBUM_HIGHLIGHT_SUCCESS = 'Get user album highlight success.',
  GET_GROUP_ALBUM_HIGHLIGHT_SUCCESS = 'Get group album highlight success.',
  GET_GROUP_PORTFOLIO_ALBUM_HIGHLIGHT_SUCCESS = 'Get group portfolio album highlight success.',
  GET_ALL_MEDIA_IN_ALBUM_SUCCESS = 'Get all media in album success.',
  GET_ALL_ALBUM_SUCCESS = 'Get all album success.',
  GET_ALL_MEDIA_SUCCESS = 'Get all media success.',
}

export enum MEDIA_ALBUM_ERROR_MESSAGES {
  CREATE_MEDIA_ALBUM_ERROR = 'Create media album error.',
  ALBUM_NOT_FOUND = 'Album not found.',
  DELETE_MEDIA_ALBUM_ERROR = 'Delete media album error.',
  CREATE_FILE_ERROR = 'Create files error.',
  DELETE_FILE_ERROR = 'Delete files error.',
  CREATE_ALBUM_FILE_DETAIL_ERROR = 'Create album files detail error.',
  REMOVE_MEDIA_IN_ALBUM_ERROR = 'Remove media in album error.',
  QUERY_INVALID = 'Query invalid',
  PARAM_INVALID = 'Param invalid',
  ALBUM_ID_IN_ORDER_ERROR = 'AlbumId in orders invalid.',
  UPDATE_ORDER_HIGHLIGHT_ALBUM_ERROR = 'Update order highlight album error.',
  TYPE_FILE_ERROR = 'Type file error.',
}

export enum ALBUM_HIGHLIGHT_MESSAGES {
  ADD_MAX_ALBUM_HIGHLIGHT_ERROR = 'You can only choose up to 4 highlight albums.',
  ADD_ALBUM_HIGHLIGHT_ERROR = 'Add album highLight error.',
  ADD_ALBUM_HIGHLIGHT_SUCCESS = 'Add album highLight success.',
  UPDATE_ORDER_HIGHLIGHT_ALBUM_SUCCESS = 'Update order highlight album success.',
}

export enum FileTypes {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  VOICE = 'VOICE',
  AUDIO = 'AUDIO',
  DOCS = 'DOCS',
  TXT = 'TXT',
  OTHER = 'OTHER',
}

export enum FilesPrivacy {
  PUBLIC = 'PUBLIC',
  ONLY_ME = 'ONLY_ME',
  FRIENDS = 'FRIENDS',
}

export enum DEFAULT_USER_ALBUM {
  DEFAULT_NAME = 'All media',
  DEFAULT_TYPE = 'PERSONAL',
  DEFAULT_PRIVACY = 'PUBLIC',
  DEFAULT_AVATAR_NAME_ALBUM = 'Avatar',
  DEFAULT_COVER_NAME_ALBUM = 'Cover',
}
