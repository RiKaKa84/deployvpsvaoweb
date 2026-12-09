import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MentionController } from './mention.controller';
import { MentionService } from './mention.service';
import { MentionSchema, MENTION_MODEL } from './schemas/mention.schema';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: MENTION_MODEL, schema: MentionSchema }]),
    NotificationModule,
  ],
  controllers: [MentionController],
  providers: [MentionService],
  exports: [MentionService],
})
export class MentionModule {}
