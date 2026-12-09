import { Module, forwardRef } from '@nestjs/common';
import { RoleService } from './role.service';
import { RoleController } from './role.controller';
import mongoose from 'mongoose';
import { MongooseModule } from '@nestjs/mongoose';
import { RoleSchema, ROLE_MODEL } from './schemas/role.schema';
import { UserSchema } from '../users/schemas/user.schema';
import { UsersModule } from '../users/users.module';
import { RolesGuard } from 'src/common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: ROLE_MODEL, schema: RoleSchema }]),
    forwardRef(() => UsersModule),
  ],
  controllers: [RoleController],
  providers: [RoleService, RolesGuard],
  exports: [RoleService, RolesGuard],
})
export class RoleModule {}
