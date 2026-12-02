import { UnauthorizedException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { hash } from 'bcryptjs';
import { Test } from '@nestjs/testing';
import { User } from '../database/entities/user.entity.js';
import { UserRole } from '../database/entities/user-role.enum.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let authService: AuthService;
  let user: User;
  const usersRepository = {
    findOneBy: vi.fn(),
  };
  const jwtService = {
    signAsync: vi.fn().mockResolvedValue('signed-access-token'),
  };

  beforeEach(async () => {
    user = {
      id: 7,
      firstName: 'Dev',
      lastName: 'Patient',
      email: 'patient@example.test',
      passwordHash: await hash('valid-development-password', 4),
      role: UserRole.PATIENT,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    usersRepository.findOneBy.mockReset().mockResolvedValue(user);
    jwtService.signAsync.mockClear();

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(User),
          useValue: usersRepository,
        },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    authService = moduleRef.get(AuthService);
  });

  it('authenticates case-insensitive email and returns only public user data', async () => {
    const response = await authService.login({
      email: ' PATIENT@EXAMPLE.TEST ',
      password: 'valid-development-password',
    });

    expect(usersRepository.findOneBy).toHaveBeenCalledWith({
      email: 'patient@example.test',
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({ sub: user.id });
    expect(response).toEqual({
      accessToken: 'signed-access-token',
      tokenType: 'Bearer',
      expiresIn: 900,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: UserRole.PATIENT,
      },
    });
    expect(response.user).not.toHaveProperty('passwordHash');
  });

  it('rejects invalid passwords and inactive accounts with the same response', async () => {
    await expect(
      authService.login({
        email: user.email,
        password: 'wrong-password',
      }),
    ).rejects.toThrow(UnauthorizedException);

    user.isActive = false;
    await expect(
      authService.login({
        email: user.email,
        password: 'valid-development-password',
      }),
    ).rejects.toThrow('Invalid email or password');
  });

  it('rejects passwords that exceed bcrypt input capacity', async () => {
    await expect(
      authService.login({
        email: user.email,
        password: 'x'.repeat(73),
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
