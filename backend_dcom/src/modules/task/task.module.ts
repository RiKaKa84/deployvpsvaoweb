import { Module, forwardRef } from '@nestjs/common';
import { TaskController } from './task.controller';
import { TaskService } from './task.service';
import { MongooseModule } from '@nestjs/mongoose';
import { TASK_MODEL, TaskSchema } from './schemas/task.schema';
import { RoleModule } from '../role/role.module';
import { UsersModule } from '../users/users.module';
@Module({
  imports: [
    MongooseModule.forFeature([{ name: TASK_MODEL, schema: TaskSchema }]),
    forwardRef(() => RoleModule),
    forwardRef(() => UsersModule),
  ],
  controllers: [TaskController],
  providers: [TaskService],
  exports: [TaskService],
})
export class TaskModule {}
