import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { AlbumFileController } from './album-file.controller';
import { AlbumFileService } from './album-file.service';
import { AlbumServices } from './album.service';
import { FilesServices } from './files.service';
import {
  AlbumFileDetailSchema,
  ALBUM_FILE_DETAIL,
} from './schemas/album-files-detail.schema';
import { AlbumSchema, ALBUM_MODEL } from './schemas/album.schema';
import { FilesSchema, FILES_MODEL } from './schemas/file.schema';
import { UsersModule } from '../users/users.module';
import { UserRelationshipModule } from '../user-relationship/user-relationship.module';
import { PostModule } from '../post/post.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: ALBUM_MODEL,
        schema: AlbumSchema,
      },
      {
        name: FILES_MODEL,
        schema: FilesSchema,
      },
      {
        name: ALBUM_FILE_DETAIL,
        schema: AlbumFileDetailSchema,
      },
    ]),
    forwardRef(() => AuthModule),
    forwardRef(() => UsersModule),
    UserRelationshipModule,
    forwardRef(() => PostModule),
  ],
  controllers: [AlbumFileController],
  providers: [AlbumFileService, FilesServices, AlbumServices],
  exports: [AlbumFileService, FilesServices, AlbumServices],
})
export class AlbumFileModule {}
