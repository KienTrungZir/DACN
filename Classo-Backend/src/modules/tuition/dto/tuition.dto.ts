import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class TuitionLineItemDto {
  @ApiProperty({ example: 'Học phí tháng 12/2026' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 1500000 })
  @IsInt()
  @Min(1000)
  amount: number;
}

export class BulkCreateTuitionDto {
  @ApiProperty({ example: 'Học phí & Bán trú tháng 12/2026' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional({ description: 'Tạo cho 1 lớp cụ thể; bỏ trống để áp dụng theo studentId' })
  @IsOptional()
  @IsUUID()
  classId?: string;

  @ApiPropertyOptional({ description: 'Tạo cho 1 học sinh cụ thể' })
  @IsOptional()
  @IsUUID()
  studentId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  semesterId?: string;

  @ApiProperty({ example: '2026-12-31' })
  @IsDateString()
  dueDate: string;

  @ApiProperty({ type: [TuitionLineItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => TuitionLineItemDto)
  items: TuitionLineItemDto[];
}

export class VerifyManualPaymentDto {
  @ApiProperty({ example: 1500000 })
  @IsInt()
  @Min(1000)
  amount: number;

  @ApiProperty({ enum: ['BANK_TRANSFER_MANUAL', 'CASH'], default: 'BANK_TRANSFER_MANUAL' })
  @IsIn(['BANK_TRANSFER_MANUAL', 'CASH'])
  method: 'BANK_TRANSFER_MANUAL' | 'CASH';

  @ApiPropertyOptional({ example: 'UNC-VCB-20261223-01' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  externalTxId?: string;

  @ApiPropertyOptional({ example: 'Đã đối chiếu sao kê Vietcombank ngày 23/12' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class BankWebhookPayloadDto {
  @ApiPropertyOptional({ description: 'ID giao dịch từ ngân hàng/SePay/payOS/Casso' })
  @IsOptional()
  id?: string | number;

  @ApiPropertyOptional({ description: 'Mã tham chiếu giao dịch' })
  @IsOptional()
  @IsString()
  referenceCode?: string;

  @ApiPropertyOptional({ description: 'Nội dung chuyển khoản chứa invoiceCode (VD: CLS26120001)' })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ description: 'Mô tả chuyển khoản (alias cho Casso/payOS)' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Số tiền chuyển khoản (VND)' })
  @IsOptional()
  transferAmount?: number;

  @ApiPropertyOptional({ description: 'Số tiền (alias cho Casso/payOS)' })
  @IsOptional()
  amount?: number;

  @ApiPropertyOptional({ description: 'Chiều giao dịch SePay: in / out' })
  @IsOptional()
  @IsString()
  transferType?: string;
}

export class UpdateBankConfigDto {
  @ApiProperty({ example: '970436' })
  @IsString()
  @IsNotEmpty()
  bin: string;

  @ApiProperty({ example: 'Vietcombank' })
  @IsString()
  @IsNotEmpty()
  bankName: string;

  @ApiProperty({ example: '0011001932418' })
  @IsString()
  @IsNotEmpty()
  accountNo: string;

  @ApiProperty({ example: 'TRUONG TIEU HOC KIM DONG' })
  @IsString()
  @IsNotEmpty()
  accountName: string;
}
