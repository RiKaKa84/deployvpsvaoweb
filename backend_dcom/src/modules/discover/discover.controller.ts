import { Controller, Get, Query, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-guards';
import { DiscoverService } from './discover.service';
import { TrendingQueryDto } from './dtos/trending-query.dto';

@ApiTags('discover')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('discover')
export class DiscoverController {
  constructor(private readonly discoverService: DiscoverService) {}

  @Get('/trending-tags')
  async trending(@Query() q: TrendingQueryDto) {
    return this.discoverService.trendingTags(q.days || 7, q.limit || 8);
  }

  @Get('/birthdays')
  async birthdays(@Request() req: any) {
    return this.discoverService.birthdays(req.user._id);
  }

  @Get('/overview')
  async overview(@Request() req: any) {
    return this.discoverService.overview(req.user._id);
  }
}
