import { IsMongoId, IsString } from 'class-validator';

export class FriendOnlineDto {
  @IsString()
  @IsMongoId()
  readonly userId: string;
}
