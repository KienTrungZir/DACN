import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateFeedPostDto {
  @ApiProperty({ example: 'Lễ phát động Hội thi Khoa học Kỹ thuật cấp Trường 2026' })
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề bài viết không được để trống' })
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 'Học sinh các khối 10, 11, 12 đăng ký đề tài STEM trước ngày 20/12/2026.' })
  @IsString()
  @IsNotEmpty({ message: 'Nội dung bài viết không được để trống' })
  @MaxLength(5000)
  content: string;

  @ApiPropertyOptional({ example: ['Sự kiện', 'Câu lạc bộ'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ example: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1' })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  pinned?: boolean;

  @ApiPropertyOptional({ description: 'Nếu để trống sẽ đăng cho Toàn trường' })
  @IsOptional()
  @IsUUID()
  classId?: string;
}

export class CreateFeedCommentDto {
  @ApiProperty({ example: 'Chúc mừng các em học sinh lớp 10A1!' })
  @IsString()
  @IsNotEmpty({ message: 'Nội dung bình luận không được để trống' })
  @MaxLength(1000)
  content: string;
}
