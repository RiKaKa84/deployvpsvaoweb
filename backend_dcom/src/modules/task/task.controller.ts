import { Body, Controller, Post, UseGuards, Request, Get } from '@nestjs/common';
import { TaskService } from './task.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { CreateTaskDto } from './dtos/create-task.dto';

@ApiTags('Task')
@Controller('task')
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('/create-task')
  async createTask(
    @Request() req: any,
    @Body() createTaskInput: CreateTaskDto,
  ) {
    return await this.taskService.createTask(req.user._id, createTaskInput);
  }
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-task-daily')
  async getTaskDaily(@Request() req: any) {
    return await this.taskService.getTaskDaily(req.user._id);
  }
}
