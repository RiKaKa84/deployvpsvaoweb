import {
  Body,
  Controller,
  Post,
  UseGuards,
  Request,
  Put,
  Get,
  Query,
  Param,
  Delete,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import {
  AcceptFriendRequestDto,
  ReceiverIdDto,
  RefuseFriendRequestDto,
  SenderIdDto,
} from './dtos/accept-request-friend.dto';
import { CreateFriendRequestDto } from './dtos/create-friend-request.dto';
import { GetListFriendsDto, UserParamDto } from './dtos/get-list-friend.dto';
import { PendingFriendDto } from './dtos/pending-friend.dto';
import { RecentAddedFriendsDto } from './dtos/recent-added-friends.dto';
import { RemoveFriendRequestDto } from './dtos/remove-friend-request.dto';
import { UserRelationshipService } from './user-relationship.service';
import { GetBlockedUserDto } from './dtos/get-blocked-user.dto';
import {
  BlockedFriendDto,
  CheckIsBlockedDto,
  UnBlockedFriendDto,
} from './dtos/blocked-user.dto';
import { GetRandomPeopleDto } from './dtos/get-random-people.dto';

@ApiTags('user-relationship')
@Controller('user-relationship')
export class UserRelationshipController {
  constructor(
    private readonly userRelationshipService: UserRelationshipService,
  ) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create Friend Request' })
  @ApiOkResponse({
    description: 'Create Friend Request',
  })
  @Post('/create-friend-request')
  createFriendRequest(
    @Request() req: any,
    @Body() createFriendRequestDto: CreateFriendRequestDto,
  ) {
    return this.userRelationshipService.createFriendRequest(
      req.user._id,
      createFriendRequestDto,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Accept friend request.' })
  @ApiOkResponse({
    description: 'Accepted friend request.',
  })
  @Post('/accept-friend-request')
  acceptFriendRequest(
    @Request() req: any,
    @Body() acceptFriendRequestDto: AcceptFriendRequestDto,
  ) {
    return this.userRelationshipService.acceptFriendRequest({
      userId: req.user._id,
      acceptFriendRequestDto,
    });
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Accept friend request by userId.' })
  @ApiOkResponse({
    description: 'Accepted friend request by userId.',
  })
  @Post('/accept-friend-request-by-user-id')
  acceptFriendRequestByUserId(
    @Request() req: any,
    @Body() senderIdDto: SenderIdDto,
  ) {
    return this.userRelationshipService.acceptFriendRequestByUserId(
      req.user._id,
      senderIdDto,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'blocked user' })
  @Post('/blocked-user')
  async blockedFriend(
    @Request() req: any,
    @Body() blockedFriendInput: BlockedFriendDto,
  ) {
    return await this.userRelationshipService.blockedUser(
      req.user._id,
      blockedFriendInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Refuse friend request.' })
  @ApiOkResponse({
    description: 'Refuse friend request.',
  })
  @Put('/refuse-friend-request')
  refuseFriendRequest(
    @Request() req: any,
    @Body() refuseFriendRequest: RefuseFriendRequestDto,
  ) {
    return this.userRelationshipService.refuseFriendRequest({
      userId: req.user._id,
      refuseFriendRequest,
    });
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Refuse friend request by userId.' })
  @ApiOkResponse({
    description: 'Refuse friend request by userId.',
  })
  @Delete('/refuse-friend-request-by-userId')
  refuseFriendRequestByUserId(
    @Request() req: any,
    @Body() senderIdDto: SenderIdDto,
  ) {
    return this.userRelationshipService.refuseFriendRequestByUserId(
      req.user._id,
      senderIdDto,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'cancel friend request by userId.' })
  @ApiOkResponse({
    description: 'Cancel friend request by userId.',
  })
  @Delete('/cancel-friend-request-by-userId')
  cancelFriendRequestByUserId(
    @Request() req: any,
    @Body() receiverId: ReceiverIdDto,
  ) {
    return this.userRelationshipService.cancelFriendRequestByUserId(
      receiverId,
      req.user._id,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Remove friend.' })
  @ApiOkResponse({
    description: 'Remove friend.',
  })
  @Put('/remove-friend')
  removeFriend(
    @Request() req: any,
    @Body() removeFriendRequestDto: RemoveFriendRequestDto,
  ) {
    return this.userRelationshipService.removeFriend({
      userId: req.user._id,
      removeFriendRequestDto,
    });
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get recent added friends' })
  @Get('/get-recent-added-friends')
  getRecentAddedFriends(
    @Request() req: any,
    @Query() recentAddedFriendsInput: RecentAddedFriendsDto,
  ) {
    return this.userRelationshipService.getRecentAddedFriends(
      recentAddedFriendsInput,
      req.user._id,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get pending friends' })
  @Get('/get-pending-friends')
  async getPendingFriends(
    @Request() req: any,
    @Query() pendingFriendInput: PendingFriendDto,
  ) {
    return await this.userRelationshipService.getPendingFriends(
      req.user._id,
      pendingFriendInput,
    );
  }
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get list friends' })
  @Get('/:userParamId/get-list-friends')
  async getListFriends(
    @Param() userParamInput: UserParamDto,
    @Query() getListFriendsInput: GetListFriendsDto,
    @Request() req: any,
  ) {
    return await this.userRelationshipService.getListFriends(
      userParamInput,
      getListFriendsInput,
      req.user._id,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get blocked User' })
  @Get('/get-blocked-user')
  async getBlockedUsers(
    @Request() req: any,
    @Query() getBlockedUserInput: GetBlockedUserDto,
  ) {
    return await this.userRelationshipService.getBlockedUsers(
      req.user._id,
      getBlockedUserInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get list friend requests' })
  @Get('/get-list-friend-requests')
  async getListFriendRequests(
    @Request() req: any,
    @Query() getListFriendsInput: GetListFriendsDto,
  ) {
    return this.userRelationshipService.getListFriendRequests(
      req.user._id,
      getListFriendsInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('un-blocked-user')
  async unBlockedUser(
    @Request() req: any,
    @Body() unBlockedFriendInput: UnBlockedFriendDto,
  ) {
    return await this.userRelationshipService.unBlockedUser(
      req.user._id,
      unBlockedFriendInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('check-blocked-user')
  async checkIsBlocked(
    @Request() req: any,
    @Body() checkIsBlockedInput: CheckIsBlockedDto,
  ) {
    return await this.userRelationshipService.checkIsBlocked(
      req.user._id,
      checkIsBlockedInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-random-people')
  async getRandomPeople(
    @Request() req: any,
    @Query() getRandomPeopleInput: GetRandomPeopleDto,
  ) {
    return await this.userRelationshipService.getRandomPeople(
      req.user._id,
      getRandomPeopleInput,
    );
  }
}
