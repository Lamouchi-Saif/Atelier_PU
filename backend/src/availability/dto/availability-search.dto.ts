import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  Matches,
  Max,
  Min,
} from 'class-validator';

const timezoneSuffix = /(?:Z|[+-]\d{2}:\d{2})$/i;

export class AvailabilitySearchDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  doctorId?: number;

  @IsOptional()
  @IsDateString()
  @Matches(timezoneSuffix)
  from?: string;

  @IsOptional()
  @IsDateString()
  @Matches(timezoneSuffix)
  to?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 50;
}
