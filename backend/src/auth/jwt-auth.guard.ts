import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { User } from '../database/entities/user.entity.js';
import {
  AccessTokenPayload,
  AuthenticatedUser,
  toAuthenticatedUser,
} from './auth.types.js';

interface AuthenticatedRequest {
  headers: { authorization?: string };
  user?: AuthenticatedUser;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request =
      context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization?.match(
      /^Bearer\s+([^\s]+)$/i,
    );
    if (!authorization) {
      throw new UnauthorizedException('Bearer access token required');
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(
        authorization[1],
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    if (!Number.isSafeInteger(payload.sub) || payload.sub < 1) {
      throw new UnauthorizedException('Invalid access token');
    }

    const user = await this.usersRepository.findOneBy({ id: payload.sub });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is unavailable');
    }

    request.user = toAuthenticatedUser(user);
    return true;
  }
}
