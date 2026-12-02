import { JwtModule } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { createJwtModuleOptions } from './jwt.options.js';

describe('JWT module options', () => {
  const valid32CharacterSecret =
    'c3817b877e883c23f7e9267030f26a65';
  const valid64CharacterSecret =
    'aa713e851db512ecc31f992ade9c3587341be074ee89f87dd4ea6fffadd3e56d';

  it('accepts a sufficiently diverse secret at the 32-character boundary', () => {
    const options = createJwtModuleOptions(valid32CharacterSecret);

    expect(options.secret).toBe(valid32CharacterSecret);
    expect(options.signOptions?.expiresIn).toBe(900);
  });

  it('accepts a securely generated 64-character hexadecimal secret', () => {
    expect(createJwtModuleOptions(valid64CharacterSecret).secret).toBe(
      valid64CharacterSecret,
    );
  });

  it.each([
    ['missing', undefined],
    ['null', null],
    ['empty', ''],
    ['whitespace-only', ' '.repeat(64)],
    ['too short', valid32CharacterSecret.slice(0, 31)],
    ['example placeholder', 'replace_with_a_random_secret_at_least_32_characters_long'],
    ['repeated character', 'A'.repeat(64)],
    ['repeated pattern', '0123456789abcdef'.repeat(4)],
    ['low diversity', 'a'.repeat(24) + 'b'.repeat(24) + 'c'.repeat(16)],
  ])('rejects %s secrets', (_description, secret) => {
    expect(() => createJwtModuleOptions(secret)).toThrow(
      'JWT_SECRET must be a non-placeholder, high-entropy value of at least 32 characters',
    );
  });

  it('prevents Nest module startup when JWT_SECRET is invalid', async () => {
    const moduleRef = Test.createTestingModule({
      imports: [
        JwtModule.registerAsync({
          useFactory: () => createJwtModuleOptions('x'.repeat(64)),
        }),
      ],
    });

    await expect(moduleRef.compile()).rejects.toThrow(
      'JWT_SECRET must be a non-placeholder, high-entropy value of at least 32 characters',
    );
  });
});
