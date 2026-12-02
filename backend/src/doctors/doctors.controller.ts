import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AvailabilitySearchDto } from '../availability/dto/availability-search.dto.js';
import { AvailabilityService } from '../availability/availability.service.js';
import { Roles } from '../auth/auth.decorators.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { UserRole } from '../database/entities/user-role.enum.js';
import { DoctorSearchDto } from './dto/doctor-search.dto.js';
import { DoctorsService } from './doctors.service.js';

@Controller('doctors')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PATIENT, UserRole.ADMIN)
export class DoctorsController {
  constructor(
    private readonly doctorsService: DoctorsService,
    private readonly availabilityService: AvailabilityService,
  ) {}

  @Get()
  list(@Query() query: DoctorSearchDto) {
    return this.doctorsService.list(query);
  }

  @Get(':doctorId/availability')
  async listAvailability(
    @Param('doctorId', ParseIntPipe) doctorId: number,
    @Query() query: AvailabilitySearchDto,
  ) {
    await this.doctorsService.getDoctor(doctorId);
    return this.availabilityService.listAvailable({
      doctorId,
      from: query.from,
      to: query.to,
      page: query.page,
      limit: query.limit,
    });
  }

  @Get(':doctorId')
  getDoctor(@Param('doctorId', ParseIntPipe) doctorId: number) {
    return this.doctorsService.getDoctor(doctorId);
  }
}
