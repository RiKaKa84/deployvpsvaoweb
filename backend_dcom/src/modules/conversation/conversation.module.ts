import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConversationController } from './conversation.controller';
import { ConversationService } from './conversation.service';
import {
  ConversationFileSchema,
  CONVERSATION_FILE_MODEL,
} from './schemas/conversation-file.schema';
import {
  ConversationUserSchema,
  CONVERSATION_USER_MODEL,
} from './schemas/conversation-user.schema';
import {
  ConversationSchema,
  CONVERSATION_MODEL,
} from './schemas/conversation.schema';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CONVERSATION_MODEL, schema: ConversationSchema },
      { name: CONVERSATION_USER_MODEL, schema: ConversationUserSchema },
      { name: CONVERSATION_FILE_MODEL, schema: ConversationFileSchema },
    ]),
    UsersModule,
  ],
  controllers: [ConversationController],
  providers: [ConversationService],
  exports: [ConversationService],
})
export class ConversationModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // consumer.apply(CheckCreateReactionMiddleware).forRoutes({
    //   path: '/reaction/',
    //   method: RequestMethod.POST,
    // });
  }
}
