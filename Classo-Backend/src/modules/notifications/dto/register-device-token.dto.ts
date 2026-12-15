import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class RegisterDeviceTokenDto {
  @ApiProperty({
    description: 'FCM / APNs push registration token của thiết bị',
    example: 'fcm_android_token_example_123456',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  token: string;

  @ApiPropertyOptional({
    description: 'Nền tảng thiết bị',
    enum: ['ANDROID', 'IOS', 'WEB'],
    default: 'ANDROID',
  })
  @IsOptional()
  @IsIn(['ANDROID', 'IOS', 'WEB'])
  platform?: 'ANDROID' | 'IOS' | 'WEB';

  @ApiPropertyOptional({
    description: 'Tên thiết bị (hiển thị trong danh sách thiết bị đang đăng nhập)',
    example: 'Samsung Galaxy S24 / Android 15',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  deviceName?: string;
}

export class UnregisterDeviceTokenDto {
  @ApiProperty({ description: 'FCM / APNs token cần hủy đăng ký' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  token: string;
}
