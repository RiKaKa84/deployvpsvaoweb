import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RoleModule } from '../role/role.module';
import { UsersModule } from '../users/users.module';
import { SecurityController } from './security.controller';
import { SecurityService } from './security.service';
import {
  SECURITY_EVENT_MODEL,
  SecurityEventSchema,
} from './schemas/security-event.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SECURITY_EVENT_MODEL, schema: SecurityEventSchema },
    ]),
    RoleModule,
    forwardRef(() => UsersModule),
  ],
  controllers: [SecurityController],
  providers: [SecurityService],
  exports: [SecurityService],
})
export class SecurityModule {}
