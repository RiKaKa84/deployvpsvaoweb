import { Body, Controller, Get, Post, Request, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { ChatbotService } from './chatbot.service';

/** Trợ lý DCOMM AI — chỉ người đã đăng nhập mới dùng được */
@ApiTags('chatbot')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('chatbot')
export class ChatbotController {
  constructor(private readonly chatbotService: ChatbotService) {}

  /** Gửi tin nhắn, nhận câu trả lời dạng stream (text/event-stream) */
  @Post()
  async chat(@Request() req: any, @Body() body: any, @Res() res: any) {
    return this.chatbotService.chat(req.user._id, body, req, res);
  }

  /** Cuộc trò chuyện gần nhất */
  @Get('/latest')
  async latest(@Request() req: any) {
    return this.chatbotService.latest(req.user._id);
  }

  /** Bắt đầu cuộc trò chuyện mới */
  @Post('/new')
  newConversation() {
    return { conversationId: this.chatbotService.newConversationId(), configured: this.chatbotService.configured };
  }
}
