import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { HttpLoggerMiddleware } from './common/logger/http-logger.middleware';
import { SecurityHeadersMiddleware } from './common/security/security-headers.middleware';
import { RateLimitMiddleware } from './common/security/rate-limit.middleware';
import { SanitizeMiddleware } from './common/security/sanitize.middleware';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { RoleModule } from './modules/role/role.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { MailModule } from './modules/mail/mail.module';
import { OtpModule } from './modules/otp/otp.module';
import { AwsSdkModule } from 'nest-aws-sdk';
import { S3 } from 'aws-sdk';
import { UploadFilesModule } from './modules/upload-files/upload-files.module';
import { UserRelationshipModule } from './modules/user-relationship/user-relationship.module';
import { PostModule } from './modules/post/post.module';
import { AlbumFileModule } from './modules/album-file/album-file.module';
import { MentionModule } from './modules/mention/mention.module';
import { CommentModule } from './modules/comment/comment.module';
import { ReactionModule } from './modules/reaction/reaction.module';
import { ConversationModule } from './modules/conversation/conversation.module';
import { TaskModule } from './modules/task/task.module';
import { ChatGatewayModule } from './modules/chat-gateway/chat-gateway.module';
import { GatewayModule } from './modules/gateway/gateway.module';
import { StickerModule } from './modules/sticker/sticker.module';
import { NotificationModule } from './modules/notification/notification.module';
import { AdminModule } from './modules/admin/admin.module';
import { TokenModule } from './modules/token/token.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { ChatbotModule } from './modules/chatbot/chatbot.module';
import { PaypalModule } from './modules/paypal/paypal.module';
import { SecurityModule } from './modules/security/security.module';
import { DiscoverModule } from './modules/discover/discover.module';
@Module({
  imports: [
    EventEmitterModule.forRoot(),
    ConfigModule.forRoot(),
    MongooseModule.forRootAsync({
      useFactory: async () => ({
        uri: process.env.MONGODB_URI,
        useNewUrlParser: true,
      }),
    }),
    AwsSdkModule.forRoot({
      defaultServiceOptions: {
        // region: 'us-east-1',
        // AWS_S3_ENDPOINT: để trống khi dùng AWS thật, set http://minio:9000 khi dùng MinIO
        ...(process.env.AWS_S3_ENDPOINT && {
          endpoint: process.env.AWS_S3_ENDPOINT,
          s3ForcePathStyle: true,
          signatureVersion: 'v4',
        }),
        credentials: {
          accessKeyId: process.env.AWS_S3_ACCESS_KEY,
          secretAccessKey: process.env.AWS_S3_SECRET_ACCESS_KEY,
        },
      },
      services: [S3],
    }),
    UsersModule,
    AuthModule,
    RoleModule,
    MailModule,
    OtpModule,
    UploadFilesModule,
    UserRelationshipModule,
    PostModule,
    AlbumFileModule,
    MentionModule,
    CommentModule,
    ReactionModule,
    ConversationModule,
    TaskModule,
    ChatGatewayModule,
    GatewayModule,
    StickerModule,
    NotificationModule,
    AdminModule,
    TokenModule,
    WalletModule,
    ChatbotModule,
    PaypalModule,
    SecurityModule,
    DiscoverModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  // Thứ tự: header bảo mật → ghi log → giới hạn tần suất → lọc NoSQL injection
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(
        SecurityHeadersMiddleware,
        HttpLoggerMiddleware,
        RateLimitMiddleware,
        SanitizeMiddleware,
      )
      .forRoutes('*');
  }
}
