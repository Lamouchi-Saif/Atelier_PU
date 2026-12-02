import { JwtModuleOptions } from '@nestjs/jwt';
import { ACCESS_TOKEN_TTL_SECONDS } from './auth.types.js';

const MIN_SECRET_LENGTH = 32;
const MIN_SECRET_ENTROPY_BITS_PER_CHARACTER = 3.5;
const MIN_UNIQUE_CHARACTERS = 12;
const PLACEHOLDER_MARKERS = [
  'replace',
  'changeme',
  'example',
  'placeholder',
  'default',
  'password',
  'secret',
];

export function createJwtModuleOptions(candidate: unknown): JwtModuleOptions {
  const secret = validateJwtSecret(candidate);

  return {
    secret,
    signOptions: { expiresIn: ACCESS_TOKEN_TTL_SECONDS },
  };
}

function validateJwtSecret(candidate: unknown): string {
  if (typeof candidate !== 'string') {
    throw invalidSecretError();
  }

  const secret = candidate.trim();
  const characters = Array.from(secret);
  if (characters.length < MIN_SECRET_LENGTH) {
    throw invalidSecretError();
  }

  const normalized = secret.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (PLACEHOLDER_MARKERS.some((marker) => normalized.includes(marker))) {
    throw invalidSecretError();
  }

  const frequencies = new Map<string, number>();
  for (const character of characters) {
    frequencies.set(character, (frequencies.get(character) ?? 0) + 1);
  }

  if (
    frequencies.size < MIN_UNIQUE_CHARACTERS ||
    calculateShannonEntropy(characters, frequencies) <
      MIN_SECRET_ENTROPY_BITS_PER_CHARACTER ||
    hasRepeatedPattern(characters)
  ) {
    throw invalidSecretError();
  }

  return secret;
}

function calculateShannonEntropy(
  characters: string[],
  frequencies: Map<string, number>,
): number {
  let entropy = 0;
  for (const frequency of frequencies.values()) {
    const probability = frequency / characters.length;
    entropy -= probability * Math.log2(probability);
  }
  return entropy;
}

function hasRepeatedPattern(characters: string[]): boolean {
  const prefixLengths = Array.from(
    { length: characters.length },
    () => 0,
  );

  for (let index = 1, prefixLength = 0; index < characters.length; index += 1) {
    while (
      prefixLength > 0 &&
      characters[index] !== characters[prefixLength]
    ) {
      prefixLength = prefixLengths[prefixLength - 1];
    }

    if (characters[index] === characters[prefixLength]) {
      prefixLength += 1;
    }
    prefixLengths[index] = prefixLength;
  }

  const period = characters.length - prefixLengths[characters.length - 1];
  return period < characters.length && characters.length % period === 0;
}

function invalidSecretError(): Error {
  return new Error(
    'JWT_SECRET must be a non-placeholder, high-entropy value of at least 32 characters',
  );
}
