import type { ErrorKind } from '../core/errors';
import type { Finding, Validated } from '../core/result';
import { LIMITS } from './limits';
import type {
  EnemyConfig,
  LevelConfig,
  LevelTaskSpec,
  TaskDifficultyEntry,
  TaskTypeConfig,
  WorldConfig,
} from './types';

type Obj = Record<string, unknown>;

const isObject = (value: unknown): value is Obj =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isInt = (value: unknown): value is number => Number.isInteger(value);
const isNumberIn = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

function addFinding(list: Finding[], kind: ErrorKind, message: string): void {
  list.push({ kind, message });
}

function finish<T>(value: T, problems: Finding[], warnings: Finding[]): Validated<T> {
  return problems.length === 0
    ? { ok: true, value, warnings }
    : { ok: false, problems, warnings };
}

/**
 * Reads task specs from a Level. Unknown task types are removed with a warning.
 * Returns an empty list if nothing valid remains; the caller decides whether that is a critical error.
 */
function readTaskSpecs(
  raw: unknown,
  label: string,
  knownTaskTypes: readonly string[],
  problems: Finding[],
  warnings: Finding[],
): LevelTaskSpec[] {
  if (!Array.isArray(raw)) {
    addFinding(problems, 'worldConfigInvalid', `${label}: taskTypes must be an array`);
    return [];
  }

  const specs: LevelTaskSpec[] = [];
  raw.forEach((item: unknown, index: number) => {
    const at = `${label}: taskTypes[${index}]`;
    if (!isObject(item)) {
      addFinding(problems, 'worldConfigInvalid', `${at} must be an object`);
      return;
    }
    const { type, difficulty, timeLimitMs } = item;
    if (!isNonEmptyString(type)) {
      addFinding(problems, 'worldConfigInvalid', `${at}.type must be a non-empty string`);
      return;
    }
    if (!knownTaskTypes.includes(type)) {
      addFinding(warnings, 'unknownTaskType', `${label}: unknown task type "${type}" removed`);
      return;
    }
    if (!isInt(difficulty) || difficulty < 1) {
      addFinding(problems, 'worldConfigInvalid', `${at}.difficulty must be an integer of 1 or more`);
      return;
    }
    if (timeLimitMs !== undefined && !(isInt(timeLimitMs) && timeLimitMs > 0)) {
      addFinding(problems, 'worldConfigInvalid', `${at}.timeLimitMs must be a positive integer when set`);
      return;
    }
    specs.push(timeLimitMs === undefined
      ? { type, difficulty }
      : { type, difficulty, timeLimitMs: timeLimitMs as number });
  });
  return specs;
}

function readEnemy(raw: unknown, label: string, problems: Finding[]): EnemyConfig | null {
  const at = `${label}: enemy`;
  if (!isObject(raw)) {
    addFinding(problems, 'worldConfigInvalid', `${at} must be an object`);
    return null;
  }
  const before = problems.length;
  const { count, tasksPerSequence, maxAttempts, timeLimitMs } = raw;

  if (!isInt(count) || count < 0) {
    addFinding(problems, 'worldConfigInvalid', `${at}.count must be an integer of 0 or more`);
  }
  if (!isInt(tasksPerSequence) || tasksPerSequence < 1) {
    addFinding(problems, 'worldConfigInvalid', `${at}.tasksPerSequence must be an integer of 1 or more`);
  }
  if (!isInt(maxAttempts) || maxAttempts < 1) {
    addFinding(problems, 'worldConfigInvalid', `${at}.maxAttempts must be an integer of 1 or more`);
  }
  if (!isObject(timeLimitMs)) {
    addFinding(problems, 'worldConfigInvalid', `${at}.timeLimitMs must be an object`);
  } else {
    const { initial, increase, cap } = timeLimitMs;
    if (!isInt(initial) || initial < 1) {
      addFinding(problems, 'worldConfigInvalid', `${at}.timeLimitMs.initial must be a positive integer`);
    }
    if (!isInt(increase) || increase < 0) {
      addFinding(problems, 'worldConfigInvalid', `${at}.timeLimitMs.increase must be an integer of 0 or more`);
    }
    if (!isInt(cap) || (isInt(initial) && cap < initial)) {
      addFinding(problems, 'worldConfigInvalid', `${at}.timeLimitMs.cap must be an integer, not below initial`);
    }
  }

  if (problems.length !== before) {
    return null;
  }
  const limits = timeLimitMs as Obj;
  return {
    count: count as number,
    tasksPerSequence: tasksPerSequence as number,
    maxAttempts: maxAttempts as number,
    timeLimitMs: {
      initial: limits.initial as number,
      increase: limits.increase as number,
      cap: limits.cap as number,
    },
  };
}

export function validateLevel(raw: unknown, knownTaskTypes: readonly string[]): Validated<LevelConfig> {
  const problems: Finding[] = [];
  const warnings: Finding[] = [];

  if (!isObject(raw)) {
    return { ok: false, problems: [{ kind: 'worldConfigInvalid', message: 'Level must be an object' }], warnings };
  }

  const label = typeof raw.id === 'string' ? `Level "${raw.id}"` : 'Level';
  const requireInt = (value: unknown, name: string, min: number, max = Infinity): void => {
    if (!isInt(value) || value < min || value > max) {
      addFinding(problems, 'worldConfigInvalid', `${label}: ${name} must be an integer from ${min} to ${max}`);
    }
  };
  const requireNumber = (value: unknown, name: string, min: number, max: number): void => {
    if (!isNumberIn(value, min, max)) {
      addFinding(problems, 'worldConfigInvalid', `${label}: ${name} must be a number from ${min} to ${max}`);
    }
  };

  if (!isNonEmptyString(raw.id)) {
    addFinding(problems, 'worldConfigInvalid', 'Level: id must be a non-empty string');
  }
  if (!isNonEmptyString(raw.nameKey)) {
    addFinding(problems, 'worldConfigInvalid', `${label}: nameKey must be a non-empty string`);
  }
  requireInt(raw.gridWidth, 'gridWidth', LIMITS.minGridSide, LIMITS.maxGridSide);
  requireInt(raw.gridHeight, 'gridHeight', LIMITS.minGridSide, LIMITS.maxGridSide);
  requireNumber(raw.loopDensity, 'loopDensity', 0, 1);
  requireNumber(raw.braidFactor, 'braidFactor', 0, LIMITS.maxBraidFactor);
  requireInt(raw.seed, 'seed', -Number.MAX_SAFE_INTEGER);
  requireInt(raw.retryLimit, 'retryLimit', 0);
  requireInt(raw.doors, 'doors', 0);
  requireInt(raw.keys, 'keys', 0);
  requireInt(raw.items, 'items', 0);
  requireInt(raw.requiredKeys, 'requiredKeys', 0);
  if (isInt(raw.keys) && isInt(raw.requiredKeys) && raw.requiredKeys > raw.keys) {
    addFinding(problems, 'worldConfigInvalid', `${label}: requiredKeys cannot be more than keys`);
  }

  const enemy = readEnemy(raw.enemy, label, problems);

  const taskProblemsBefore = problems.length;
  const taskSpecs = readTaskSpecs(raw.taskTypes, label, knownTaskTypes, problems, warnings);
  if (taskSpecs.length === 0 && problems.length === taskProblemsBefore) {
    addFinding(problems, 'noTaskTypesLeft', `${label}: no task types left after unknown types were removed`);
  }

  if (problems.length > 0 || enemy === null) {
    return { ok: false, problems, warnings };
  }

  return finish<LevelConfig>({
    id: raw.id as string,
    nameKey: raw.nameKey as string,
    gridWidth: raw.gridWidth as number,
    gridHeight: raw.gridHeight as number,
    seed: raw.seed as number,
    retryLimit: raw.retryLimit as number,
    loopDensity: raw.loopDensity as number,
    braidFactor: raw.braidFactor as number,
    doors: raw.doors as number,
    keys: raw.keys as number,
    items: raw.items as number,
    requiredKeys: raw.requiredKeys as number,
    taskTypes: taskSpecs,
    enemy,
  }, problems, warnings);
}

export function validateWorld(raw: unknown, knownTaskTypes: readonly string[]): Validated<WorldConfig> {
  const problems: Finding[] = [];
  const warnings: Finding[] = [];

  if (!isObject(raw)) {
    return { ok: false, problems: [{ kind: 'worldConfigInvalid', message: 'World must be an object' }], warnings };
  }
  const label = typeof raw.id === 'string' ? `World "${raw.id}"` : 'World';

  if (!isNonEmptyString(raw.id)) {
    addFinding(problems, 'worldConfigInvalid', 'World: id must be a non-empty string');
  }
  if (!isNonEmptyString(raw.nameKey)) {
    addFinding(problems, 'worldConfigInvalid', `${label}: nameKey must be a non-empty string`);
  }
  if (!Array.isArray(raw.levels) || raw.levels.length === 0) {
    addFinding(problems, 'worldConfigInvalid', `${label}: levels must be a non-empty array`);
    return { ok: false, problems, warnings };
  }

  const levels: LevelConfig[] = [];
  raw.levels.forEach((levelRaw: unknown) => {
    const result = validateLevel(levelRaw, knownTaskTypes);
    warnings.push(...result.warnings);
    if (result.ok) {
      levels.push(result.value);
    } else {
      problems.push(...result.problems.map((p) => ({ ...p, message: `${label}: ${p.message}` })));
    }
  });

  const ids = new Set<string>();
  for (const level of levels) {
    if (ids.has(level.id)) {
      addFinding(problems, 'worldConfigInvalid', `${label}: duplicate level id "${level.id}"`);
    }
    ids.add(level.id);
  }

  if (problems.length > 0) {
    return { ok: false, problems, warnings };
  }
  return finish<WorldConfig>({ id: raw.id as string, nameKey: raw.nameKey as string, levels }, problems, warnings);
}

function readDifficultyEntry(raw: unknown, index: number, label: string, problems: Finding[]): TaskDifficultyEntry | null {
  if (!isObject(raw) || !isInt(raw.difficulty) || raw.difficulty < 1) {
    addFinding(problems, 'taskConfigInvalid', `${label}: difficulties[${index}].difficulty must be an integer of 1 or more`);
    return null;
  }
  return raw as TaskDifficultyEntry;
}

/**
 * Validates the common part of a task type file. Task-specific parameters are validated by the task type itself.
 * Problems are non-critical: the task type falls back to its stub for the affected difficulty.
 */
export function validateTaskTypeConfig(raw: unknown, expectedType: string): Validated<TaskTypeConfig> {
  const problems: Finding[] = [];
  const warnings: Finding[] = [];
  const label = `task type "${expectedType}"`;

  if (!isObject(raw)) {
    return { ok: false, problems: [{ kind: 'taskConfigInvalid', message: `${label}: file must be an object` }], warnings };
  }
  if (raw.type !== expectedType) {
    addFinding(problems, 'taskConfigInvalid', `${label}: type field must be "${expectedType}"`);
  }
  if (!Array.isArray(raw.difficulties) || raw.difficulties.length === 0) {
    addFinding(problems, 'taskConfigInvalid', `${label}: difficulties must be a non-empty array`);
    return { ok: false, problems, warnings };
  }

  const entries: TaskDifficultyEntry[] = [];
  raw.difficulties.forEach((item: unknown, index: number) => {
    const entry = readDifficultyEntry(item, index, label, problems);
    if (entry) entries.push(entry);
  });

  const seen = new Set<number>();
  for (const entry of entries) {
    if (seen.has(entry.difficulty)) {
      addFinding(problems, 'taskConfigInvalid', `${label}: duplicate difficulty ${entry.difficulty}`);
    }
    seen.add(entry.difficulty);
  }

  if (problems.length > 0) {
    return { ok: false, problems, warnings };
  }
  return finish<TaskTypeConfig>({ type: expectedType, difficulties: entries }, problems, warnings);
}
