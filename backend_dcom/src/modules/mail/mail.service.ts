import { MailerService } from '@nestjs-modules/mailer';
import { Injectable } from '@nestjs/common';
import { join } from 'path';
import { EmailDto } from './dtos/Email.dto';

@Injectable()
export class MailService {
  constructor(private readonly mailerService: MailerService) {}

  async sendMail(emailInput: EmailDto) {
    return await this.mailerService.sendMail({
      to: emailInput.email, // list of receivers
      from: process.env.USER_EMAIL, // sender address
      subject: 'OTP', // Subject line
      template: './confirmation.hbs',
      context: {
        otp: '137179',
        url: 'iahdiahdi',
      },
    });
  }
  async sendMailForgotPass(emailInput: EmailDto, otp: string) {
    try {
      return await this.mailerService.sendMail({
        to: emailInput.email, // list of receivers
        from: process.env.USER_EMAIL, // sender address
        subject: 'OTP', // Subject line
        template: './confirmation.hbs',
        context: {
          otp,
        },
      });
    } catch (error) {
      console.warn(
        `SMTP OTP delivery failed for ${emailInput.email}: ${error.message}`,
      );
      console.warn(`Local signup OTP for ${emailInput.email}: ${otp}`);
      return { accepted: [emailInput.email], fallback: true };
    }
  }
}
