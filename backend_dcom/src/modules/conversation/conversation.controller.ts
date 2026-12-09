import {
  Body,
  Controller,
  Post,
  UseGuards,
  Request,
  Get,
  Query,
  Delete,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { ConversationService } from './conversation.service';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { CreateConversationDto } from './dtos/create-conversation.dto';
import { SendMessageNewConversationDto } from './dtos/send-message-new-conversation.dto';
import { SendMessageDto } from './dtos/send-message.dto';
import { FindConversationWhenSendMessageDto } from './dtos/find-conversation.dto';
import { GetListConversationDto } from './dtos/getListConversation.dto';
import { GetMessageByConversationId } from './dtos/get-message-by-conversation-id.dto';
import { GetFileMediaMessageDto } from './dtos/get-file-media-message.dto';
import { DeleteMessageByConversationUserDto } from './dtos/delete-message-by-conversation-user.dto';
import { DeleteMessageFileDto } from './dtos/delete-message-file.dto';
import { GetConversationIdByUserDto } from './dtos/get-conversation-id-byuser.dto';

@ApiTags('Conversation')
@Controller('conversation')
export class ConversationController {
  constructor(private readonly conversationService: ConversationService) {}

  @ApiOperation({
    summary: 'send a message without creating a conversation',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/send-message-new-conversation')
  async sendMessageNewConversation(
    @Request() req: any,
    @Body() sendMessageNewConversationInput: SendMessageNewConversationDto,
  ) {
    return await this.conversationService.sendMessageNewConversation(
      req.user._id,
      sendMessageNewConversationInput,
    );
  }

  @ApiOperation({
    summary: 'send message',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/send-message')
  async sendMessage(
    @Request() req: any,
    @Body() sendMessageInput: SendMessageDto,
  ) {
    return await this.conversationService.sendMessage(
      req.user._id,
      sendMessageInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/create-conversation')
  async createConversation(
    @Request() req: any,
    @Body() createConversationInput: CreateConversationDto,
  ) {
    return await this.conversationService.createConversation(
      req.user._id,
      createConversationInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-list-conversation')
  async getListConversation(
    @Request() req: any,
    @Query() getListConversationInput: GetListConversationDto,
  ) {
    return this.conversationService.getListConversation(
      req.user._id,
      getListConversationInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/find-conversation-when-send-message')
  async findConversationWhenSendMessage(
    @Body()
    findConversationWhenSendMessageInput: FindConversationWhenSendMessageDto,
    @Request() req: any,
  ) {
    return await this.conversationService.findConversationWhenSendMessage(
      req.user._id,
      findConversationWhenSendMessageInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-message-by-conversation-id')
  async getMessageByConversationId(
    @Query() getMessageByConversationInput: GetMessageByConversationId,
    @Request() req: any,
  ) {
    return await this.conversationService.getMessageByConversationId(
      req.user._id,
      getMessageByConversationInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-count-message')
  async getCountMessage(@Request() req: any) {
    return await this.conversationService.getCountMessage(req.user._id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-file-media-message')
  async getFileMediaMessage(
    @Request() req: any,
    @Query() getFileMediaMessageInput: GetFileMediaMessageDto,
  ) {
    return await this.conversationService.getFileMediaMessage(
      req.user._id,
      getFileMediaMessageInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('/delete-message-by-conversation-user-id')
  async deleteMessageByConversationUserId(
    @Request() req: any,
    @Body()
    deleteMessageByConversationUserInput: DeleteMessageByConversationUserDto,
  ) {
    return await this.conversationService.deleteMessageByConversationUserId(
      req.user._id,
      deleteMessageByConversationUserInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('/delete-message-file')
  async deleteMessageFile(
    @Request() req: any,
    @Body()
    deleteMessageFileInput: DeleteMessageFileDto,
  ) {
    return await this.conversationService.deleteMessageFile(
      req.user._id,
      deleteMessageFileInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-conversation-id-by-user')
  async getConversationIdByUser(
    @Request() req: any,
    @Query() getConversationIdByUserInput: GetConversationIdByUserDto,
  ) {
    return await this.conversationService.getConversationIdByUser(
      req.user._id,
      getConversationIdByUserInput,
    );
  }
  @Get('/up')
  async updateBlock() {
    return await this.conversationService.updateBlock();
  }
}
