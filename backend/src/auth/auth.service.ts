import { UnauthorizedException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { compare } from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { User } from '../database/entities/user.entity.js';
import { LoginDto } from './dto/login.dto.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  LoginResponse,
  toAuthenticatedUser,
} from './auth.types.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto): Promise<LoginResponse> {
    const email = loginDto.email.trim().toLowerCase();
    const user = await this.usersRepository.findOneBy({ email });

    if (
      !user ||
      !user.isActive ||
      Buffer.byteLength(loginDto.password, 'utf8') > 72 ||
      !(await compare(loginDto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken = await this.jwtService.signAsync({ sub: user.id });
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      user: toAuthenticatedUser(user),
    };
  }
}
