import {
  Body,
  Controller,
  Post,
  UseGuards,
  Request,
  Delete,
  Query,
  Get,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { CommentService } from './comment.service';
import { CreateCommentDto } from './dtos/create-comment.dto';
import { GetCommentByPostIdDto } from './dtos/get-comment-by-post-id.dto';
import { GetReplyCommentDto } from './dtos/get-reply-comment.dto';
import { UpdateCommentDto } from './dtos/update-comment.dto';

@ApiTags('comment')
@Controller('comment')
export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Create comment',
  })
  @Post('/')
  async createComment(
    @Request() req: any,
    @Body() createCommentDto: CreateCommentDto,
  ) {
    return this.commentService.createComment(req.user._id, createCommentDto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Delete comment',
    description: 'Delete comment.',
  })
  @Delete('/delete-comment')
  async deleteComment(
    @Request() req: any,
    @Query('commentId') commentId: string,
  ) {
    return await this.commentService.deleteComment(req.user._id, commentId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-comment-by-post-id')
  async getCommentByPostId(
    @Query() getCommentByPostIdInput: GetCommentByPostIdDto,
    @Request() req: any,
  ) {
    return await this.commentService.getCommentByPostId(
      req.user._id,
      getCommentByPostIdInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/get-reply-comment')
  async getReplyComment(
    @Query() getReplyCommentInput: GetReplyCommentDto,
    @Request() req: any,
  ) {
    return await this.commentService.getReplyComment(
      req.user._id,
      getReplyCommentInput,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'update comment',
  })
  @Put('/update-comment')
  async updateComment(
    @Request() req: any,
    @Body() updateCommentInput: UpdateCommentDto,
  ) {
    return this.commentService.updateComment(req.user._id, updateCommentInput);
  }
}
