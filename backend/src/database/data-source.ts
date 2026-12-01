import 'dotenv/config';
import { DataSource } from 'typeorm';
import {
  createDatabaseOptions,
  readDatabaseConfig,
} from './database.options.js';

export const AppDataSource = new DataSource(
  createDatabaseOptions(readDatabaseConfig()),
);
