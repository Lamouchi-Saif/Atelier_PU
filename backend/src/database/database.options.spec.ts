import {
  createDatabaseOptions,
  readDatabaseConfig,
} from './database.options.js';

describe('database options', () => {
  const environment = {
    DB_HOST: '127.0.0.1',
    DB_PORT: '3306',
    DB_USERNAME: 'medirdv_app',
    DB_PASSWORD: '',
    DB_DATABASE: 'medirdv',
  };

  it('requires explicit connection settings and parses the port', () => {
    expect(readDatabaseConfig(environment)).toEqual({
      host: '127.0.0.1',
      port: 3306,
      username: 'medirdv_app',
      password: '',
      database: 'medirdv',
    });

    expect(() =>
      readDatabaseConfig({ ...environment, DB_PORT: 'not-a-port' }),
    ).toThrow('DB_PORT must be an integer');

    expect(() =>
      readDatabaseConfig({ ...environment, DB_DATABASE: '' }),
    ).toThrow('Missing required database setting: DB_DATABASE');
  });

  it('keeps schema synchronization and automatic migrations disabled', () => {
    const options = createDatabaseOptions(readDatabaseConfig(environment));

    expect(options.type).toBe('mysql');
    expect(options.synchronize).toBe(false);
    expect(options.migrationsRun).toBe(false);
  });
});
