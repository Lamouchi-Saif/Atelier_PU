import { Global, INestApplication, Module } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module.js';
import { AuthModule } from './../src/auth/auth.module.js';
import { JwtAuthGuard } from './../src/auth/jwt-auth.guard.js';
import { RolesGuard } from './../src/auth/roles.guard.js';
import { DatabaseModule } from './../src/database/database.module.js';
import { User } from './../src/database/entities/user.entity.js';

@Global()
@Module({
  providers: [{ provide: DataSource, useValue: {} }],
  exports: [DataSource],
})
class TestDatabaseModule {}

@Module({
  providers: [
    { provide: JwtService, useValue: {} },
    { provide: getRepositoryToken(User), useValue: {} },
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [
    JwtService,
    getRepositoryToken(User),
    JwtAuthGuard,
    RolesGuard,
  ],
})
class TestAuthModule {}

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideModule(DatabaseModule)
      .useModule(TestDatabaseModule)
      .overrideModule(AuthModule)
      .useModule(TestAuthModule)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });
});
