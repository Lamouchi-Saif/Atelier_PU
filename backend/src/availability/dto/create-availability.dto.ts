import { IsDateString, Matches } from 'class-validator';

const timezoneSuffix = /(?:Z|[+-]\d{2}:\d{2})$/i;

export class CreateAvailabilityDto {
  @IsDateString()
  @Matches(timezoneSuffix)
  startDateTime!: string;

  @IsDateString()
  @Matches(timezoneSuffix)
  endDateTime!: string;
}
