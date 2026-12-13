import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateFeedCommentDto, CreateFeedPostDto } from './dto/create-feed-post.dto';
import { FeedService } from './feed.service';

@ApiTags('School Feed — Bảng tin trường học')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('feed')
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  @Get()
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Danh sách bài viết trên Bảng tin trường học' })
  @ApiQuery({ name: 'tag', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  list(
    @Req() req: any,
    @Query('tag') tag?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.feedService.listPosts(req.user, {
      tag,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post()
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Đăng bài mới lên Bảng tin trường học' })
  create(@Req() req: any, @Body() dto: CreateFeedPostDto) {
    const ipAddress =
      (req.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip;
    return this.feedService.createPost(req.user, dto, ipAddress);
  }

  @Post(':id/like')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Thích / Bỏ thích bài viết' })
  toggleLike(@Req() req: any, @Param('id') id: string) {
    return this.feedService.toggleLike(req.user, id);
  }

  @Post(':id/comments')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Thêm bình luận vào bài viết' })
  addComment(@Req() req: any, @Param('id') id: string, @Body() dto: CreateFeedCommentDto) {
    return this.feedService.addComment(req.user, id, dto);
  }

  @Delete(':id')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Xóa bài viết trên Bảng tin' })
  remove(@Req() req: any, @Param('id') id: string) {
    return this.feedService.deletePost(req.user, id);
  }
}
