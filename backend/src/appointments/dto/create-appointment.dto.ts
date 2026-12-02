import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class CreateAppointmentDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  availabilityId!: number;
}
