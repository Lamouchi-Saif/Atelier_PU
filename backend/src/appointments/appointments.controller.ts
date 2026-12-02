import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { UserRole } from '../database/entities/user-role.enum.js';
import { AppointmentSearchDto } from './dto/appointment-search.dto.js';
import { CreateAppointmentDto } from './dto/create-appointment.dto.js';
import { AppointmentsService } from './appointments.service.js';

@Controller('appointments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get('my')
  @Roles(UserRole.PATIENT, UserRole.DOCTOR)
  listMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: AppointmentSearchDto,
  ) {
    return this.appointmentsService.listForUser(user, query);
  }

  @Post()
  @Roles(UserRole.PATIENT)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateAppointmentDto,
  ) {
    return this.appointmentsService.create(user, dto);
  }

  @Patch(':appointmentId/cancel')
  @Roles(UserRole.PATIENT)
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('appointmentId', ParseIntPipe) appointmentId: number,
  ) {
    return this.appointmentsService.cancel(user, appointmentId);
  }

  @Get(':appointmentId')
  @Roles(UserRole.PATIENT, UserRole.DOCTOR, UserRole.ADMIN)
  getAppointment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('appointmentId', ParseIntPipe) appointmentId: number,
  ) {
    return this.appointmentsService.getForUser(user, appointmentId);
  }
}
