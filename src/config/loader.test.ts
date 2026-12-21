import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KNOWN_TASK_TYPES, validWorldRaw } from './fixtures';
import { loadTaskTypeConfig, loadWorlds, type FetchLike } from './loader';

function fakeFetch(files: Record<string, string>): FetchLike {
  return async (url: string) => {
    const path = Object.keys(files).find((key) => url.endsWith(key));
    if (path === undefined) {
      return { ok: false, status: 404, text: async () => '' };
    }
    return { ok: true, status: 200, text: async () => files[path] };
  };
}

describe('loadWorlds', () => {
  let error: ReturnType<typeof vi.spyOn>;
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    error = vi.spyOn(console, 'error').mockImplementation(() => {});
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    error.mockRestore();
    warn.mockRestore();
  });

  it('loads a valid World listed in the manifest', async () => {
    const results = await loadWorlds(KNOWN_TASK_TYPES, fakeFetch({
      'config/worlds.json': JSON.stringify({ worlds: ['world-1.json'] }),
      'config/worlds/world-1.json': JSON.stringify(validWorldRaw()),
    }));
    expect(results).toHaveLength(1);
    expect(results[0].world?.id).toBe('world-1');
    expect(error).not.toHaveBeenCalled();
  });

  it('marks an invalid World inactive with a critical error, without affecting other Worlds', async () => {
    const bad = { ...validWorldRaw(), id: 'world-2', levels: [] };
    const results = await loadWorlds(KNOWN_TASK_TYPES, fakeFetch({
      'config/worlds.json': JSON.stringify({ worlds: ['world-1.json', 'world-2.json'] }),
      'config/worlds/world-1.json': JSON.stringify(validWorldRaw()),
      'config/worlds/world-2.json': JSON.stringify(bad),
    }));
    expect(results[0].world).not.toBeNull();
    expect(results[1].world).toBeNull();
    expect(String(error.mock.calls[0][0])).toContain('world configuration invalid');
    expect(String(error.mock.calls[0][0])).toContain('world-2.json');
  });

  it('logs an error and returns nothing when the manifest is missing', async () => {
    const results = await loadWorlds(KNOWN_TASK_TYPES, fakeFetch({}));
    expect(results).toEqual([]);
    expect(String(error.mock.calls[0][0])).toContain('world configuration invalid');
  });

  it('logs an error when the manifest has the wrong shape', async () => {
    const results = await loadWorlds(KNOWN_TASK_TYPES, fakeFetch({
      'config/worlds.json': JSON.stringify({ worlds: 'world-1.json' }),
    }));
    expect(results).toEqual([]);
    expect(error).toHaveBeenCalled();
  });

  it('logs a warning for an unknown task type and still loads the World', async () => {
    const world = validWorldRaw();
    (world.levels as Record<string, unknown>[])[0].taskTypes = [
      { type: 'multiplication', difficulty: 1 },
      { type: 'addition', difficulty: 1 },
    ];
    const results = await loadWorlds(KNOWN_TASK_TYPES, fakeFetch({
      'config/worlds.json': JSON.stringify({ worlds: ['world-1.json'] }),
      'config/worlds/world-1.json': JSON.stringify(world),
    }));
    expect(results[0].world).not.toBeNull();
    expect(String(warn.mock.calls[0][0])).toContain('unknown task type removed');
  });
});

describe('loadTaskTypeConfig', () => {
  let error: ReturnType<typeof vi.spyOn>;
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    error = vi.spyOn(console, 'error').mockImplementation(() => {});
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    error.mockRestore();
    warn.mockRestore();
  });

  it('returns the config when the file is valid', async () => {
    const config = await loadTaskTypeConfig('addition', fakeFetch({
      'config/tasks/addition.json': JSON.stringify({
        type: 'addition', difficulties: [{ difficulty: 1, maxValue: 10 }],
      }),
    }));
    expect(config?.type).toBe('addition');
  });

  it('returns null with a warning when the file is missing', async () => {
    const config = await loadTaskTypeConfig('addition', fakeFetch({}));
    expect(config).toBeNull();
    expect(String(warn.mock.calls[0][0])).toContain('task type configuration invalid');
  });

  it('returns null with a warning when the file is not valid JSON', async () => {
    const config = await loadTaskTypeConfig('addition', fakeFetch({
      'config/tasks/addition.json': '{broken',
    }));
    expect(config).toBeNull();
    expect(warn).toHaveBeenCalled();
  });
});
