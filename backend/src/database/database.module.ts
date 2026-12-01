import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  createDatabaseOptions,
  readDatabaseConfig,
} from './database.options.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        createDatabaseOptions(
          readDatabaseConfig({
            DB_HOST: configService.getOrThrow<string>('DB_HOST'),
            DB_PORT: configService.getOrThrow<string>('DB_PORT'),
            DB_USERNAME: configService.getOrThrow<string>('DB_USERNAME'),
            DB_PASSWORD: configService.getOrThrow<string>('DB_PASSWORD'),
            DB_DATABASE: configService.getOrThrow<string>('DB_DATABASE'),
          }),
        ),
    }),
  ],
})
export class DatabaseModule {}
