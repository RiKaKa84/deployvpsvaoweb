import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { EmailDto } from './dtos/Email.dto';
import { MailService } from './mail.service';

@ApiTags('mail')
@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}
  @Post()
  async sendMail(@Body()emailInput :EmailDto){
      return await this.mailService.sendMail(emailInput)
  }
}
