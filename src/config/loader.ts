import { assetPath } from '../core/paths';
import { reportError } from '../core/errors';
import type { TaskTypeConfig, WorldConfig } from './types';
import { validateTaskTypeConfig, validateWorld } from './validate';

export interface HttpResponseLike {
  ok: boolean;
  status: number;
  text(): Promise<string>;
}

export type FetchLike = (url: string) => Promise<HttpResponseLike>;

const WORLD_MANIFEST = 'config/worlds.json';
const WORLD_DIR = 'config/worlds/';
const TASK_DIR = 'config/tasks/';

export type ReadResult = { ok: true; data: unknown } | { ok: false; reason: string };

/** Reads and parses a JSON file from the project's public folder, respecting the base path. */
export async function readJson(path: string, fetchFn: FetchLike): Promise<ReadResult> {
  try {
    const response = await fetchFn(assetPath(path));
    if (!response.ok) {
      return { ok: false, reason: `HTTP ${response.status}` };
    }
    return { ok: true, data: JSON.parse(await response.text()) };
  } catch (err) {
    return { ok: false, reason: `cannot read or parse: ${String(err)}` };
  }
}

export interface WorldLoadResult {
  file: string;
  /** Null when the World is inactive because its configuration is invalid. */
  world: WorldConfig | null;
}

function readWorldList(data: unknown): string[] | null {
  if (typeof data !== 'object' || data === null || !('worlds' in data)) return null;
  const worlds = (data as { worlds: unknown }).worlds;
  if (!Array.isArray(worlds) || !worlds.every((item) => typeof item === 'string')) return null;
  return worlds as string[];
}

async function loadWorldFile(file: string, knownTaskTypes: readonly string[], fetchFn: FetchLike): Promise<WorldLoadResult> {
  const source = { file: WORLD_DIR + file };
  const read = await readJson(WORLD_DIR + file, fetchFn);
  if (!read.ok) {
    reportError('worldConfigInvalid', source, `world file cannot be loaded: ${read.reason}`);
    return { file, world: null };
  }

  const result = validateWorld(read.data, knownTaskTypes);
  for (const warning of result.warnings) {
    reportError(warning.kind, source, warning.message);
  }
  if (!result.ok) {
    for (const problem of result.problems) {
      reportError(problem.kind, source, problem.message);
    }
    return { file, world: null };
  }
  return { file, world: result.value };
}

/**
 * Loads every World listed in config/worlds.json. A World with invalid configuration is
 * returned with world: null, and the other Worlds are not affected.
 */
export async function loadWorlds(
  knownTaskTypes: readonly string[],
  fetchFn: FetchLike = (url) => fetch(url),
): Promise<WorldLoadResult[]> {
  const manifest = await readJson(WORLD_MANIFEST, fetchFn);
  if (!manifest.ok) {
    reportError('worldConfigInvalid', { file: WORLD_MANIFEST }, `world list cannot be loaded: ${manifest.reason}`);
    return [];
  }
  const files = readWorldList(manifest.data);
  if (files === null) {
    reportError('worldConfigInvalid', { file: WORLD_MANIFEST }, 'world list must be {"worlds": [file name, ...]}');
    return [];
  }

  const results: WorldLoadResult[] = [];
  for (const file of files) {
    results.push(await loadWorldFile(file, knownTaskTypes, fetchFn));
  }
  return results;
}

/**
 * Loads one task type's configuration. On failure it logs a warning and returns null, so the task type
 * uses its stub for the affected difficulty.
 */
export async function loadTaskTypeConfig(
  type: string,
  fetchFn: FetchLike = (url) => fetch(url),
): Promise<TaskTypeConfig | null> {
  const file = TASK_DIR + type + '.json';
  const source = { file, object: `task type "${type}"` };
  const read = await readJson(file, fetchFn);
  if (!read.ok) {
    reportError('taskConfigInvalid', source, `configuration cannot be loaded: ${read.reason}`);
    return null;
  }

  const result = validateTaskTypeConfig(read.data, type);
  for (const warning of result.warnings) {
    reportError(warning.kind, source, warning.message);
  }
  if (!result.ok) {
    for (const problem of result.problems) {
      reportError(problem.kind, source, problem.message);
    }
    return null;
  }
  return result.value;
}
