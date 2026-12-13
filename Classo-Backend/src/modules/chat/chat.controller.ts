import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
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
import { SendChatMessageDto } from './dto/send-chat-message.dto';
import { ChatService } from './chat.service';

@ApiTags('Realtime Chat — Chat Lớp học & 1-1 GV - Phụ huynh')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('rooms')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Danh sách phòng chat của người dùng kèm tin mới nhất & số chưa đọc' })
  listRooms(@Req() req: any) {
    return this.chatService.listRooms(req.user);
  }

  @Get('rooms/:roomKey/messages')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Lấy lịch sử tin nhắn của phòng chat (class:<id> hoặc dm:<u1>_<u2>)' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getMessages(
    @Req() req: any,
    @Param('roomKey') roomKey: string,
    @Query('limit') limit?: string,
  ) {
    return this.chatService.getMessages(req.user, roomKey, limit ? Number(limit) : 50);
  }

  @Post('rooms/:roomKey/messages')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Gửi tin nhắn realtime vào phòng chat' })
  sendMessage(
    @Req() req: any,
    @Param('roomKey') roomKey: string,
    @Body() dto: SendChatMessageDto,
  ) {
    return this.chatService.sendMessage(req.user, roomKey, dto);
  }

  @Patch('rooms/:roomKey/read')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Đánh dấu đã đọc tất cả tin nhắn trong phòng chat' })
  markRead(@Req() req: any, @Param('roomKey') roomKey: string) {
    return this.chatService.markRoomAsRead(req.user, roomKey);
  }
}
