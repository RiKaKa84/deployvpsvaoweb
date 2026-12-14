import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DiscoverModule } from '../discover/discover.module';
import { ChatbotController } from './chatbot.controller';
import { ChatbotService } from './chatbot.service';
import { CHATBOT_MESSAGE_MODEL, ChatbotMessageSchema } from './schemas/chatbot-message.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: CHATBOT_MESSAGE_MODEL, schema: ChatbotMessageSchema }]),
    DiscoverModule,
  ],
  controllers: [ChatbotController],
  providers: [ChatbotService],
})
export class ChatbotModule {}
