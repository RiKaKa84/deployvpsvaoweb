import {
  Body,
  Request,
  Controller,
  Post,
  UseGuards,
  Delete,
  Param,
  Put,
  Get,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { CreateNormalPostDto } from './dtos/create-normal-post.dto';
import { CreateSharePostDto } from './dtos/create-share-post.dto';
import { DeletePostByIdDto } from './dtos/delete-post-by-id.dto';
import { PostIdParamDto, UpdatePostDto } from './dtos/update-post-normal.dto';
import { UpdatePostShareDto } from './dtos/update-post-share.dto';
import { PostService } from './post.service';
import { UserParamDto } from '../user-relationship/dtos/get-list-friend.dto';
import { GetPostsInUserFeedDto } from './dtos/get-posts-in-feed.dto';
import { SearchGlobalDto } from '../users/dtos/search-global.dto';
import { GetPostDeletedReportDto } from './dtos/get-post-deleted-report.dto';

@ApiTags('post')
@Controller('post')
export class PostController {
  constructor(private readonly postService: PostService) {}
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create normal post' })
  @Post('/create-normal-post')
  async createNormalPost(
    @Request() req: any,
    @Body() createNormalPostInput: CreateNormalPostDto,
  ) {
    return this.postService.createNormalPost(
      req.user._id,
      createNormalPostInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Create share post',
  })
  @Post('/create-share-post')
  async createSharePost(
    @Request() req: any,
    @Body() createSharePostInput: CreateSharePostDto,
  ) {
    return await this.postService.createSharePost(
      req.user._id,
      createSharePostInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'update post normal.',
  })
  @Put('/update-post-normal/:postId')
  async updatePostNormal(
    @Request() req: any,
    @Body() updatePostInput: UpdatePostDto,
    @Param() postIdParam: PostIdParamDto,
  ) {
    return await this.postService.updatePostNormal(
      req.user._id,
      updatePostInput,
      postIdParam,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'update share post ',
  })
  @Put('/update-share-post/:postId')
  async updateSharePost(
    @Request() req: any,
    @Body() updatePostShareInput: UpdatePostShareDto,
    @Param() postIdParam: PostIdParamDto,
  ) {
    return await this.postService.updateSharePost(
      req.user._id,
      updatePostShareInput,
      postIdParam,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'delete posts.',
  })
  @Delete('/delete-post-by-id')
  async deletePostById(
    @Request() req: any,
    @Body() deletePostByIdInput: DeletePostByIdDto,
  ) {
    return this.postService.deletePostById(req.user._id, deletePostByIdInput);
  }

  @ApiBearerAuth()
  // @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'get posts by Id.',
  })
  @Get('/get-post-by-id/:postId')
  async getPostById(
    @Request() req: any,
    @Param() postIdParamInput: PostIdParamDto,
  ) {
    return this.postService.getPostById(req, postIdParamInput);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get posts by user Id.',
    description: 'Get post by userId',
  })
  @Get('/get-posts-by-user-id/:userParamId')
  async getPostsByUserId(
    @Request() req: any,
    @Param() userParamInput: UserParamDto,
    @Query() getPostsInUserFeedDto: GetPostsInUserFeedDto,
  ) {
    return this.postService.getPostByUserId(
      req.user._id,
      userParamInput,
      getPostsInUserFeedDto,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get post feeds.',
  })
  @Get('/get-posts-in-user-feed')
  async getPostsInUserFeed(
    @Request() req: any,
    @Query() getPostsInUserFeedDto: GetPostsInUserFeedDto,
  ) {
    return this.postService.getPostsInUserFeed(
      req.user._id,
      getPostsInUserFeedDto,
    );
  }

  @Get('/search-post-global')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async searchGlobal(
    @Request() req: any,
    @Query() searchGlobalInput: SearchGlobalDto,
  ) {
    return await this.postService.searchGlobal(req.user._id, searchGlobalInput);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-post-deleted-report')
  async getPostDeletedReport(
    @Request() req: any,
    @Query() getPostDeletedReportInput: GetPostDeletedReportDto,
  ) {
    return await this.postService.getPostDeletedReport(
      req.user._id,
      getPostDeletedReportInput,
    );
  }
}
