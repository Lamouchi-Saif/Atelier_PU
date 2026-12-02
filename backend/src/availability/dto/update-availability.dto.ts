import { IsDateString, IsOptional, Matches } from 'class-validator';

const timezoneSuffix = /(?:Z|[+-]\d{2}:\d{2})$/i;

export class UpdateAvailabilityDto {
  @IsOptional()
  @IsDateString()
  @Matches(timezoneSuffix)
  startDateTime?: string;

  @IsOptional()
  @IsDateString()
  @Matches(timezoneSuffix)
  endDateTime?: string;
}
