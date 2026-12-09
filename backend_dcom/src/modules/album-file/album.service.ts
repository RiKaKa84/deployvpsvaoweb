import { Inject, Injectable, forwardRef } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { FilesServices } from "./files.service";
import { AlbumDocument } from "./interfaces/album.interface";
import { FilesDocument } from "./interfaces/files.interface";
import { ALBUM_MODEL } from "./schemas/album.schema";
import { FILES_MODEL } from "./schemas/file.schema";
import { EmitCommand } from 'src/common/common.emit.command';
import { CreateMediaAlbumType, DEFAULT_USER_ALBUM, MediaAlbumType } from './album-file.constants';
import { OnEvent } from "@nestjs/event-emitter";
import { MediaAlbumPayloadDto } from "./dtos/create-media-album.dto";
import { PayLoadUpdateUserAlbumDto } from "./dtos/update-user-album.dto";

@Injectable()
export class AlbumServices {
  constructor(
    @InjectModel(ALBUM_MODEL)
    private readonly AlbumModel: Model<AlbumDocument>,
    @InjectModel(FILES_MODEL)
    private readonly FileModel: Model<FilesDocument>,
    @Inject(forwardRef(() => FilesServices))
    private readonly filesServices: FilesServices,
  ) {}

  @OnEvent(EmitCommand.CREATE_DEFAULT_USER_ALBUM)
  public async createDefaultAlbum({ userId }: any) {
    //Create default album "All media"
    const requirements: Record<string, unknown> = {
      name: DEFAULT_USER_ALBUM.DEFAULT_NAME,
      type: DEFAULT_USER_ALBUM.DEFAULT_TYPE,
      privacy: DEFAULT_USER_ALBUM.DEFAULT_PRIVACY,
      on: MediaAlbumType.PERSONAL,
      isDefault: true,
      ownerId: userId,
    };
    return await this.AlbumModel.insertMany([requirements]);
  }

  async createPostMediaAlbum(
    userId: string,
    payload: MediaAlbumPayloadDto,
    postId: string,
  ) {
    const { name, on, cover, privacy } = payload;
    const requirements: Record<string, any> = {
      ownerId: userId,
      type: MediaAlbumType.POST,
      postId,
    };

    if (name) {
      requirements.name = name;
    }

    if (on) {
      requirements.on = on;
    }

    if (cover) {
      requirements.cover = cover;
    }

    if (privacy) {
      requirements.privacy = privacy;
    }

    const mediaAlbum = await this.AlbumModel.create({
      ...requirements,
      isDefault: true,
    });
    if (!mediaAlbum) {
      return false;
    }

    return mediaAlbum;
  }

  async deleteAlbumById(albumId: string) {
    return await this.AlbumModel.findByIdAndDelete(albumId);
  }

  async deleteAlbumByPostId(postId: string) {
    return await this.AlbumModel.findOneAndUpdate(
      {
        postId,
        on: CreateMediaAlbumType.POST,
        isDeleted: false,
      },
      {
        isDeleted: true,
      },
      {
        new: true,
      },
    );
  }

  async findOneAlbumByPostId(postId: string) {
    return await this.AlbumModel.findOne({
      postId,
      isDeleted: false,
      on: MediaAlbumType.POST,
    });
  }

  async findByAlbumIdAndUpdate(
    albumId: string,
    payLoadUpdateUserAlbumInput: PayLoadUpdateUserAlbumDto,
  ) {
    return await this.AlbumModel.findOneAndUpdate(
      {
        _id: albumId,
        isDeleted: false,
      },
      { ...payLoadUpdateUserAlbumInput },
      { new: true },
    );
  }
  async checkExistedAlbumDefault(userId: string, name: string, type: string) {
    return await this.AlbumModel.findOne({
      isDeleted: { $ne: true },
      isDefault: true,
      type,
      name,
      ownerId: userId,
    });
  }
  }