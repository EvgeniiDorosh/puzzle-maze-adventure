import { describe, expect, it } from 'vitest';
import { assetPath } from './paths';

describe('assetPath', () => {
  it('prefixes the base path and strips leading slashes', () => {
    expect(assetPath('/assets/atlas.png')).toBe(`${import.meta.env.BASE_URL}assets/atlas.png`);
  });

  it('keeps a path without leading slash unchanged', () => {
    expect(assetPath('assets/atlas.json')).toBe(`${import.meta.env.BASE_URL}assets/atlas.json`);
  });
});
