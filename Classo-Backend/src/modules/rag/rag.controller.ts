import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Ip,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AskRagDto, CreateRagDocumentDto } from './dto/rag.dto';
import { RagService } from './rag.service';

@ApiTags('RAG AI — Trợ lý Hỏi đáp & Tìm kiếm Ngữ nghĩa')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rag')
export class RagController {
  constructor(private readonly ragService: RagService) {}

  @Post('ask')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({
    summary: 'Hỏi đáp AI Hybrid (RAG Pre-Filter + Role-Scoped Tool Calling) có PII Masking & trích dẫn',
  })
  async ask(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: AskRagDto,
    @Ip() ip: string,
  ) {
    const data = await this.ragService.ask(user, dto, ip);
    return { success: true, data };
  }

  @Get('digest')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Tóm tắt nhanh "Hôm nay bạn bỏ lỡ gì?" cho Phụ huynh & Học sinh' })
  async getDigest(@CurrentUser() user: JwtUserPayload) {
    const data = await this.ragService.getDailyDigest(user);
    return { success: true, data };
  }

  @Get('search')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiQuery({ name: 'q', required: true })
  @ApiQuery({ name: 'sourceType', required: false })
  @ApiQuery({ name: 'topK', required: false, type: Number })
  @ApiOperation({ summary: 'Tìm kiếm ngữ nghĩa Hybrid (pgvector + Full-Text) theo quyền JWT' })
  async search(
    @CurrentUser() user: JwtUserPayload,
    @Query('q') q: string,
    @Query('sourceType') sourceType?: string,
    @Query('topK') topK?: string,
  ) {
    if (!q || !q.trim()) {
      throw new BadRequestException('Vui lòng nhập từ khóa tìm kiếm (q).');
    }
    const data = await this.ragService.semanticSearch(
      user,
      q.trim(),
      sourceType,
      topK ? Number(topK) : 8,
    );
    return { success: true, data };
  }

  @Get('documents')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Danh sách tài liệu & số lượng vector chunk của trường' })
  async listDocuments(@CurrentUser('schoolId') schoolId: string) {
    const data = await this.ragService.listDocuments(schoolId);
    return { success: true, data };
  }

  @Post('documents')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'BGH thêm tài liệu quy chế/hướng dẫn vào kho tri thức RAG' })
  async createDocument(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: CreateRagDocumentDto,
    @Ip() ip: string,
  ) {
    const data = await this.ragService.createDocument(user, dto, ip);
    return { success: true, message: 'Đã nạp & tạo vector cho tài liệu thành công', data };
  }

  @Post('documents/upload')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'BGH tải tệp văn bản (.txt, .md, .pdf, .docx) lên kho tri thức' })
  async uploadDocument(
    @CurrentUser() user: JwtUserPayload,
    @UploadedFile() file: Express.Multer.File,
    @Body('title') title?: string,
    @Body('audience') audience?: string,
    @Body('gradeLevel') gradeLevel?: string,
    @Body('classId') classId?: string,
    @Ip() ip?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn tệp tài liệu để tải lên.');
    }
    const data = await this.ragService.uploadFileDocument(
      user,
      file,
      title,
      audience || 'ALL_SCHOOL',
      gradeLevel ? Number(gradeLevel) : undefined,
      classId || undefined,
      ip,
    );
    return { success: true, message: 'Đã tải lên và nhúng vector thành công', data };
  }

  @Post('reindex-school')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  @ApiOperation({
    summary: 'Nạp 4 bộ quy chế mẫu + đồng bộ lại Thông báo, Bảng tin, Nhận xét vào pgvector',
  })
  async reindexSchool(@CurrentUser() user: JwtUserPayload, @Ip() ip: string) {
    const data = await this.ragService.reindexSchool(user, ip);
    return {
      success: true,
      message: 'Đã đồng bộ kho tri thức AI của nhà trường thành công',
      data,
    };
  }

  @Delete('documents/:id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Xóa tài liệu và toàn bộ vector chunks liên quan' })
  async deleteDocument(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
    @Ip() ip: string,
  ) {
    const data = await this.ragService.deleteDocument(user, id, ip);
    return { success: true, data };
  }
}
