import { Body, Controller, Post, UseGuards, Request } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { ReactionService } from './reaction.service';
import { CreateReactionDto } from './schemas/create-reaction.dto';

@ApiTags('reaction')
@Controller('reaction')
export class ReactionController {
  constructor(private readonly reactionService: ReactionService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Create reaction.',
  })
  @Post('/')
  createReaction(
    @Request() req: any,
    @Body() createReactionDto: CreateReactionDto,
  ) {
    return this.reactionService.createReaction(req.user._id, createReactionDto);
  }
}
