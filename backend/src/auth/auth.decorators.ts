import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { UserRole } from '../database/entities/user-role.enum.js';
import { AuthenticatedUser } from './auth.types.js';

export const ROLES_METADATA = 'required_roles';

export const Roles = (...roles: UserRole[]) =>
  SetMetadata(ROLES_METADATA, roles);

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    if (!request.user) {
      throw new UnauthorizedException();
    }
    return request.user;
  },
);
