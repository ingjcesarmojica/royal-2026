import { IsString, IsOptional, IsArray, IsBoolean, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { TemplateChannel } from '../entities/message-template.entity';

export class UpdateTemplateDto {
  @ApiProperty({ required: false, enum: TemplateChannel })
  @IsEnum(TemplateChannel)
  @IsOptional()
  channel?: TemplateChannel;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  subject?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  body?: string;

  @ApiProperty({ required: false })
  @IsArray()
  @IsOptional()
  variables?: string[];

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;
}
