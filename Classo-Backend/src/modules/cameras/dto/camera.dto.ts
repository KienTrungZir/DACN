import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export const CAMERA_ZONE_TYPES = [
  'CLASSROOM',
  'GATE',
  'CANTEEN',
  'PLAYGROUND',
  'HALLWAY',
] as const;

export const CAMERA_PROTOCOLS = ['DEMO_LIVE', 'HLS', 'WEBRTC', 'RTSP_PROXY'] as const;
export const CAMERA_STATUSES = ['ONLINE', 'OFFLINE', 'MAINTENANCE'] as const;
export const ALERT_EVENT_TYPES = ['FIGHT_SUSPECTED', 'FALL_DETECTED', 'CROWD_ANOMALY'] as const;
export const ALERT_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export const ALERT_REVIEW_STATUSES = ['CONFIRMED', 'FALSE_ALARM', 'RESOLVED'] as const;

export interface ParentViewSchedule {
  allowedDays: number[]; // 2..7 (Thứ 2..Thứ 7), 1 = Chủ nhật
  windows: Array<{ start: string; end: string }>; // VD: [{ start: "07:30", end: "11:00" }, { start: "14:00", end: "16:15" }]
  hideDuringNapTime?: boolean;
}

export interface CameraAiConfig {
  armSpeedThr: number;
  pairDistThr: number;
  pairIouThr: number;
  minHitSec: number;
  blurFaces: boolean;
  stage2Mode: 'GEMINI_VISION' | 'BIGRU_LOCAL' | 'DISABLED';
}

export const DEFAULT_PARENT_SCHEDULE: ParentViewSchedule = {
  allowedDays: [2, 3, 4, 5, 6],
  windows: [
    { start: '07:30', end: '11:00' },
    { start: '14:00', end: '16:15' },
  ],
  hideDuringNapTime: true,
};

export const DEFAULT_AI_CONFIG_BY_ZONE: Record<string, CameraAiConfig> = {
  CLASSROOM: {
    armSpeedThr: 2.4,
    pairDistThr: 0.85,
    pairIouThr: 0.08,
    minHitSec: 0.45,
    blurFaces: true,
    stage2Mode: 'GEMINI_VISION',
  },
  HALLWAY: {
    armSpeedThr: 2.1,
    pairDistThr: 1.0,
    pairIouThr: 0.05,
    minHitSec: 0.35,
    blurFaces: true,
    stage2Mode: 'GEMINI_VISION',
  },
  PLAYGROUND: {
    armSpeedThr: 2.8,
    pairDistThr: 1.05,
    pairIouThr: 0.06,
    minHitSec: 0.5,
    blurFaces: true,
    stage2Mode: 'GEMINI_VISION',
  },
  GATE: {
    armSpeedThr: 2.5,
    pairDistThr: 1.0,
    pairIouThr: 0.05,
    minHitSec: 0.4,
    blurFaces: true,
    stage2Mode: 'GEMINI_VISION',
  },
  CANTEEN: {
    armSpeedThr: 2.3,
    pairDistThr: 0.9,
    pairIouThr: 0.06,
    minHitSec: 0.45,
    blurFaces: true,
    stage2Mode: 'GEMINI_VISION',
  },
};

export class CreateCameraDto {
  @ApiProperty({ example: 'Camera 01 — Lớp 1A1 (P.101)' })
  @IsString()
  @MaxLength(160)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  classId?: string | null;

  @ApiPropertyOptional({ enum: CAMERA_ZONE_TYPES, default: 'CLASSROOM' })
  @IsOptional()
  @IsIn(CAMERA_ZONE_TYPES)
  zoneType?: (typeof CAMERA_ZONE_TYPES)[number];

  @ApiPropertyOptional({ example: 'Góc bảng trước lớp · Tầng 1 Nhà A' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @ApiPropertyOptional({ enum: CAMERA_PROTOCOLS, default: 'DEMO_LIVE' })
  @IsOptional()
  @IsIn(CAMERA_PROTOCOLS)
  streamProtocol?: (typeof CAMERA_PROTOCOLS)[number];

  @ApiProperty({ example: 'demo://kimdong/class-1a1' })
  @IsString()
  @MaxLength(500)
  streamUrl: string;

  @ApiPropertyOptional({ enum: CAMERA_STATUSES, default: 'ONLINE' })
  @IsOptional()
  @IsIn(CAMERA_STATUSES)
  status?: (typeof CAMERA_STATUSES)[number];

  @ApiPropertyOptional({ default: '1080p' })
  @IsOptional()
  @IsString()
  resolution?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isAudioEnabled?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  parentViewEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  parentViewSchedule?: ParentViewSchedule;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  aiEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  aiConfig?: Partial<CameraAiConfig>;
}

export class UpdateCameraDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  classId?: string | null;

  @IsOptional()
  @IsIn(CAMERA_ZONE_TYPES)
  zoneType?: (typeof CAMERA_ZONE_TYPES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @IsOptional()
  @IsIn(CAMERA_PROTOCOLS)
  streamProtocol?: (typeof CAMERA_PROTOCOLS)[number];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  streamUrl?: string;

  @IsOptional()
  @IsIn(CAMERA_STATUSES)
  status?: (typeof CAMERA_STATUSES)[number];

  @IsOptional()
  @IsString()
  resolution?: string;

  @IsOptional()
  @IsBoolean()
  isAudioEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  parentViewEnabled?: boolean;

  @IsOptional()
  @IsObject()
  parentViewSchedule?: ParentViewSchedule;

  @IsOptional()
  @IsBoolean()
  aiEnabled?: boolean;

  @IsOptional()
  @IsObject()
  aiConfig?: Partial<CameraAiConfig>;
}

export class IngestAiCameraEventDto {
  @ApiProperty({ description: 'ID của ClassroomCamera trong DB' })
  @IsString()
  cameraId: string;

  @ApiPropertyOptional({ enum: ALERT_EVENT_TYPES, default: 'FIGHT_SUSPECTED' })
  @IsOptional()
  @IsIn(ALERT_EVENT_TYPES)
  eventType?: (typeof ALERT_EVENT_TYPES)[number];

  @ApiPropertyOptional({ enum: ALERT_SEVERITIES, default: 'MEDIUM' })
  @IsOptional()
  @IsIn(ALERT_SEVERITIES)
  severity?: (typeof ALERT_SEVERITIES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  stage1Score?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  peakArmSpeed?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  maxPairIou?: number;

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @IsArray()
  trackIds?: number[];

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  stage2Verified?: boolean;

  @ApiPropertyOptional({ example: 'PUSHING' })
  @IsOptional()
  @IsString()
  stage2Category?: string;

  @ApiPropertyOptional({ example: 'Hai học sinh đẩy nhau gần hành lang (đã làm mờ mặt theo NĐ 13).' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  stage2Reason?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  clipUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  thumbnailUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  occurredAt?: string;
}

export class ReviewCameraAlertDto {
  @ApiProperty({ enum: ALERT_REVIEW_STATUSES })
  @IsIn(ALERT_REVIEW_STATUSES)
  status: (typeof ALERT_REVIEW_STATUSES)[number];

  @ApiPropertyOptional({ example: 'GVCN đã kịp thời nhắc nhở, hai em hòa giải.' })
  @IsOptional()
  @IsString()
  @MaxLength(400)
  reviewNote?: string;
}
