import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VersionedStore, type KeyValueStorage } from './storage';

interface Progress {
  language: 'en' | 'uk';
}

const defaults: Progress = { language: 'en' };
const isProgress = (value: unknown): value is Progress =>
  typeof value === 'object' && value !== null && 'language' in value;

class MemoryStorage implements KeyValueStorage {
  private data = new Map<string, string>();
  getItem(key: string): string | null { return this.data.get(key) ?? null; }
  setItem(key: string, value: string): void { this.data.set(key, value); }
  raw(key: string, value: string): void { this.data.set(key, value); }
}

function makeStore(storage: KeyValueStorage | null, version = 1): VersionedStore<Progress> {
  return new VersionedStore<Progress>({
    storage, key: 'puzzle-maze-adventure:save', version, defaults, isValid: isProgress,
  });
}

describe('VersionedStore', () => {
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    warn.mockRestore();
  });

  it('returns defaults when nothing is saved', () => {
    expect(makeStore(new MemoryStorage()).load()).toEqual(defaults);
    expect(warn).not.toHaveBeenCalled();
  });

  it('round-trips saved data', () => {
    const storage = new MemoryStorage();
    const store = makeStore(storage);
    expect(store.save({ language: 'uk' })).toBe(true);
    expect(store.load()).toEqual({ language: 'uk' });
  });

  it('returns defaults and warns on corrupt JSON', () => {
    const storage = new MemoryStorage();
    storage.raw('puzzle-maze-adventure:save', '{not json');
    expect(makeStore(storage).load()).toEqual(defaults);
    expect(warn).toHaveBeenCalledOnce();
    expect(String(warn.mock.calls[0][0])).toContain('save data unusable');
  });

  it('returns defaults and warns when the version differs', () => {
    const storage = new MemoryStorage();
    makeStore(storage, 1).save({ language: 'uk' });
    expect(makeStore(storage, 2).load()).toEqual(defaults);
    expect(warn).toHaveBeenCalledOnce();
  });

  it('returns defaults and warns when the content fails validation', () => {
    const storage = new MemoryStorage();
    storage.raw('puzzle-maze-adventure:save', JSON.stringify({ version: 1, data: { wrong: true } }));
    expect(makeStore(storage).load()).toEqual(defaults);
    expect(warn).toHaveBeenCalledOnce();
  });

  it('returns defaults and warns when reading throws', () => {
    const broken: KeyValueStorage = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => {},
    };
    expect(makeStore(broken).load()).toEqual(defaults);
    expect(warn).toHaveBeenCalledOnce();
  });

  it('works without storage, returning defaults and refusing to save', () => {
    const store = makeStore(null);
    expect(store.load()).toEqual(defaults);
    expect(store.save({ language: 'uk' })).toBe(false);
  });

  it('returns a copy of defaults, so callers cannot change them', () => {
    const store = makeStore(null);
    const loaded = store.load();
    loaded.language = 'uk';
    expect(store.load()).toEqual(defaults);
  });
});
