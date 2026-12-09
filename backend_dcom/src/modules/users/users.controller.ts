import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { UsersService } from './users.service';
import { SearchGlobalDto } from './dtos/search-global.dto';
import { AcceptTaskDailyDto } from './dtos/accept-task-daily.dto';
import { UpdateUserInfoDto } from './dtos/update-user-info.dto';
import { CreateReportPostDto } from './dtos/create-report.dto';
import { ReportUserDto } from './dtos/report-user.dto';

@ApiTags('User')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiBearerAuth()
  @Get('profile/:userId')
  async getUserById(@Param('userId') userId: string, @Request() req: Request) {
    return await this.usersService.handleGetUserByUserId(userId, req);
  }
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/me')
  async getMe(@Request() req: any) {
    return this.usersService.getMe(req.user._id);
  }

  @Get('/search-global')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async searchGlobal(
    @Request() req: any,
    @Query() searchGlobalInput: SearchGlobalDto,
  ) {
    return await this.usersService.searchGlobal(
      req.user._id,
      searchGlobalInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/accept-task-daily')
  async acceptTaskDaily(
    @Request() req: any,
    @Body() acceptTaskDailyInput: AcceptTaskDailyDto,
  ) {
    return await this.usersService.acceptTaskDaily(
      req.user._id,
      acceptTaskDailyInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Put('/update-user-info')
  async updateUserInfo(
    @Request() req: any,
    @Body() updateUserInfoInput: UpdateUserInfoDto,
  ) {
    const userId = req.user._id;
    return await this.usersService.updateUserInfo(userId, updateUserInfoInput);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/report-post')
  async reportPost(
    @Request() req: any,
    @Body() createReportPostInput: CreateReportPostDto,
  ) {
    return await this.usersService.reportPost(
      req.user._id,
      createReportPostInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/report-user')
  async reportUser(
    @Request() req: any,
    @Body() reportUserInput: ReportUserDto,
  ) {
    return await this.usersService.reportUser(req.user._id, reportUserInput);
  }
}
