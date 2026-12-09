import {
  Controller,
  Get,
  Query,
  UseGuards,
  Request,
  Body,
  Delete,
  Param,
  Post,
} from '@nestjs/common';
import { NotificationService } from './notification.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { GetNotificationDto } from './dtos/get-notification.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { GetNotificationByIdDto } from './dtos/getnotification-by-id.dto';

@ApiTags('notification')
@Controller('notification')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/notification')
  async getNotification(
    @Request() req: any,
    @Query() getNotificationInput: GetNotificationDto,
  ) {
    return this.notificationService.getNotification(
      req.user._id,
      getNotificationInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-count-notification')
  async getCountNotification(@Request() req: any) {
    return await this.notificationService.getCountNotification(req.user._id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('get-notification-by-id')
  async getNotificationById(
    @Request() req: any,
    @Query() getNotificationByIdInput: GetNotificationByIdDto,
  ) {
    return await this.notificationService.getNotificationById2(
      req.user._id,
      getNotificationByIdInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('/:notificationId')
  async deleteNotification(
    @Request() req: any,
    @Param() getNotificationByIdInput: GetNotificationByIdDto,
  ) {
    return this.notificationService.deleteNotification(
      req.user._id,
      getNotificationByIdInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('read-all-notification')
  async readAllNotification(@Request() req: any) {
    return await this.notificationService.readAllNotification(req.user._id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('read-notification-by-id')
  async readNotificationById(
    @Request() req: any,
    @Body() getNotificationByIdInput: GetNotificationByIdDto,
  ) {
    return await this.notificationService.readNotificationById(
      req.user._id,
      getNotificationByIdInput,
    );
  }
}
