import { describe, it, expect } from 'vitest';
import { getServerEnv } from '../env';

describe('getServerEnv', () => {
  it('throws when DATABASE_URL is missing', () => {
    const prev = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    expect(() => getServerEnv()).toThrow(/DATABASE_URL|Invalid environment/);
    if (prev !== undefined) process.env.DATABASE_URL = prev;
  });
});
