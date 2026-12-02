import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
import { AvailabilityService } from './availability.service.js';
import { AvailabilitySearchDto } from './dto/availability-search.dto.js';
import { CreateAvailabilityDto } from './dto/create-availability.dto.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';

@Controller('availability')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Get()
  @Roles(UserRole.PATIENT, UserRole.ADMIN)
  listAvailable(@Query() query: AvailabilitySearchDto) {
    return this.availabilityService.listAvailable(query);
  }

  @Get('my')
  @Roles(UserRole.DOCTOR)
  listMyAvailability(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: AvailabilitySearchDto,
  ) {
    return this.availabilityService.listForDoctor(user.id, query);
  }

  @Post()
  @Roles(UserRole.DOCTOR)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateAvailabilityDto,
  ) {
    return this.availabilityService.create(user.id, dto);
  }

  @Patch(':availabilityId')
  @Roles(UserRole.DOCTOR)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('availabilityId', ParseIntPipe) availabilityId: number,
    @Body() dto: UpdateAvailabilityDto,
  ) {
    return this.availabilityService.update(user.id, availabilityId, dto);
  }

  @Delete(':availabilityId')
  @Roles(UserRole.DOCTOR)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('availabilityId', ParseIntPipe) availabilityId: number,
  ) {
    return this.availabilityService.remove(user.id, availabilityId);
  }
}
