// import { BadRequestException, Injectable } from '@nestjs/common';
// import { NextFunction, Request, Response } from 'express';
// import * as mongoose from 'mongoose';
// import { GLOBAL_MESSAGES } from 'src/common/common.constant';
// import { TokenService } from 'src/modules/auth/token.service';
// import { USER_ERROR_MESSAGES } from 'src/modules/users/user.constants';
// import { UsersService } from 'src/modules/users/users.service';
// import { ConversationService } from '../conversation.service';
// import { CreateConversationDto } from '../dtos/create-conversation.dto';

// @Injectable()
// export class CheckConversationWhenSendMessage {
//   constructor(
//     private readonly tokenService: TokenService,
//     private readonly usersService: UsersService,
//     private readonly conversationService: ConversationService,
//   ) {}
//   async use(req: Request, res: Response, next: NextFunction) {
//     const token = req.headers?.authorization;
//     if (!token) {
//       throw new BadRequestException(GLOBAL_MESSAGES.UNAUTHORIZED);
//     }
//     const user = await this.tokenService.decodeToken(
//       token.replace(/^Bearer\s/, ''),
//     );
//     const userId = user['_id'];
//     if (!userId) {
//       throw new BadRequestException(GLOBAL_MESSAGES.UNAUTHORIZED);
//     }
//     const userParamId = req.params.userParamId;
//     if (!mongoose.Types.ObjectId.isValid(userParamId)) {
//       throw new BadRequestException('userParamId invalid.');
//     }
//     const userParamFound = await this.usersService.findUserById(userParamId);
//     if (!userParamFound) {
//       throw new BadRequestException(USER_ERROR_MESSAGES.USER_NOT_FOUND);
//     }
//     const checkExistConversation =
//       await this.conversationService.checkExistedConversation([
//         userId,
//         userParamId,
//       ]);
//     if (!checkExistConversation) {
//       const createConversation: CreateConversationDto = {
//         userIds: [userId, userParamId],
//         creatorId: userId,
//       };
//       await this.conversationService.createConversation(createConversation);
//     }
//     next();
//   }
// }
