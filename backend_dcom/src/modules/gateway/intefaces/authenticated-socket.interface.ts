import { Socket } from 'socket.io';
import { IUser, UserDocument } from 'src/modules/users/interfaces/user.interface';

export interface AuthenticatedSocket extends Socket {
  user?: IUser;
}
