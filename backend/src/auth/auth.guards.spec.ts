import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { User } from '../database/entities/user.entity.js';
import { UserRole } from '../database/entities/user-role.enum.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RolesGuard } from './roles.guard.js';

const activePatient: User = {
  id: 12,
  firstName: 'Test',
  lastName: 'Patient',
  email: 'patient@example.test',
  passwordHash: 'not-returned',
  role: UserRole.PATIENT,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function createContext(request: {
  headers: { authorization?: string };
  user?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    role: UserRole;
  };
}): ExecutionContext {
  return {
    getHandler: () => createContext,
    getClass: () => Object,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as ExecutionContext;
}

describe('Authentication guards', () => {
  describe('JwtAuthGuard', () => {
    let guard: JwtAuthGuard;
    const jwtService = {
      verifyAsync: vi.fn().mockResolvedValue({ sub: activePatient.id }),
    };
    const usersRepository = {
      findOneBy: vi.fn(),
    };

    beforeEach(async () => {
      usersRepository.findOneBy.mockReset().mockResolvedValue(activePatient);
      jwtService.verifyAsync.mockClear().mockResolvedValue({
        sub: activePatient.id,
      });

      const moduleRef = await Test.createTestingModule({
        providers: [
          JwtAuthGuard,
          { provide: JwtService, useValue: jwtService },
          {
            provide: getRepositoryToken(User),
            useValue: usersRepository,
          },
        ],
      }).compile();
      guard = moduleRef.get(JwtAuthGuard);
    });

    it('rejects requests without a bearer token', async () => {
      await expect(
        guard.canActivate(createContext({ headers: {} })),
      ).rejects.toThrow(UnauthorizedException);
      expect(jwtService.verifyAsync).not.toHaveBeenCalled();
    });

    it('loads the active user from the database for a valid token', async () => {
      const request = {
        headers: { authorization: 'Bearer signed-token' },
      };

      await expect(guard.canActivate(createContext(request))).resolves.toBe(
        true,
      );
      expect(request).toHaveProperty('user', {
        id: activePatient.id,
        firstName: activePatient.firstName,
        lastName: activePatient.lastName,
        email: activePatient.email,
        role: UserRole.PATIENT,
      });
    });

    it('rejects inactive accounts even when their token verifies', async () => {
      const inactivePatient = Object.assign(new User(), activePatient);
      inactivePatient.isActive = false;
      usersRepository.findOneBy.mockResolvedValue(inactivePatient);

      await expect(
        guard.canActivate(
          createContext({
            headers: { authorization: 'Bearer signed-token' },
          }),
        ),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('RolesGuard', () => {
    it('forbids an authenticated user from a different role', async () => {
      const moduleRef = await Test.createTestingModule({
        providers: [
          RolesGuard,
          {
            provide: Reflector,
            useValue: {
              getAllAndOverride: vi.fn().mockReturnValue([UserRole.ADMIN]),
            },
          },
        ],
      }).compile();
      const guard = moduleRef.get(RolesGuard);

      expect(() =>
        guard.canActivate(
          createContext({
            headers: {},
            user: {
              id: activePatient.id,
              firstName: activePatient.firstName,
              lastName: activePatient.lastName,
              email: activePatient.email,
              role: UserRole.PATIENT,
            },
          }),
        ),
      ).toThrow(ForbiddenException);
    });
  });
});
