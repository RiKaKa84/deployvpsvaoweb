import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
import { join } from 'path';

export { buildSmtpConfig } from './smtp.config';
import { buildSmtpConfig } from './smtp.config';

@Module({
  imports: [
    MailerModule.forRootAsync({
      useFactory: () => {
        const smtp = buildSmtpConfig();
        const fromName = process.env.MAIL_FROM_NAME || 'DCOMM';
        return {
          transport: smtp as any,
          defaults: {
            from: `"${fromName}" <${smtp.auth.user}>`,
          },
          template: {
            dir: join(__dirname, '/templates'),
            adapter: new HandlebarsAdapter(),
            options: {
              strict: true,
            },
          },
        };
      },
    }),
  ],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
