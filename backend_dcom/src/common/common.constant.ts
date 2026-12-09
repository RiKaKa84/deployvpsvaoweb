export enum EReturnStatus {
  SUCCESS = 'success',
  ERROR = 'error',
}

export enum RETURN_STATUS {
  SUCCESS = 'success',
  ERROR = 'error',
}
export enum ACTION_ON {
  PERSONAL = 'PERSONAL',
  GROUP = 'GROUP',
}

export const FILE_TYPES = {
  IMAGE_TYPES: ['jpg', 'png', 'jpeg', 'webp', 'gif', 'svg'],
  VIDEO_TYPES: ['mp4', 'flv', 'mkv', 'avi', 'webm'],
  AUDIO_TYPES: ['acc', 'mpeg', 'mp3'],
  DOCS_TYPES: ['docx', 'doc', 'pdf', 'txt'],
};

export enum GLOBAL_MESSAGES {
  PERMISSION_DENIED = 'Permission denied.',
  ORIGIN_NOT_IN_WHITELIST = 'Origin not in whitelist.',
  UNAUTHORIZED = 'Unauthorized.',
}
