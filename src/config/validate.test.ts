import { describe, expect, it } from 'vitest';
import { KNOWN_TASK_TYPES, validLevelRaw, validWorldRaw } from './fixtures';
import { validateLevel, validateTaskTypeConfig, validateWorld } from './validate';

describe('validateLevel', () => {
  it('accepts a valid Level without warnings', () => {
    const result = validateLevel(validLevelRaw(), KNOWN_TASK_TYPES);
    expect(result.ok).toBe(true);
    expect(result.warnings).toEqual([]);
  });

  it('accepts even and odd grid sizes', () => {
    const even = validateLevel({ ...validLevelRaw(), gridWidth: 8, gridHeight: 8 }, KNOWN_TASK_TYPES);
    const odd = validateLevel({ ...validLevelRaw(), gridWidth: 9, gridHeight: 9 }, KNOWN_TASK_TYPES);
    expect(even.ok).toBe(true);
    expect(odd.ok).toBe(true);
  });

  it('rejects a grid smaller than the 7×7 minimum', () => {
    const result = validateLevel({ ...validLevelRaw(), gridWidth: 6 }, KNOWN_TASK_TYPES);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems[0].kind).toBe('worldConfigInvalid');
  });

  it('rejects braidFactor above the hardcoded 0.8 limit', () => {
    const result = validateLevel({ ...validLevelRaw(), braidFactor: 0.9 }, KNOWN_TASK_TYPES);
    expect(result.ok).toBe(false);
  });

  it('rejects requiredKeys greater than keys', () => {
    const result = validateLevel({ ...validLevelRaw(), keys: 1, requiredKeys: 2 }, KNOWN_TASK_TYPES);
    expect(result.ok).toBe(false);
  });

  it('accepts requiredKeys of 0, so a fallback Level without keys stays winnable', () => {
    const result = validateLevel({ ...validLevelRaw(), keys: 0, requiredKeys: 0 }, KNOWN_TASK_TYPES);
    expect(result.ok).toBe(true);
  });

  it('removes an unknown task type with a warning and keeps the rest', () => {
    const raw = validLevelRaw();
    raw.taskTypes = [{ type: 'multiplication', difficulty: 1 }, { type: 'addition', difficulty: 1 }];
    const result = validateLevel(raw, KNOWN_TASK_TYPES);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.taskTypes.map((t) => t.type)).toEqual(['addition']);
      expect(result.warnings[0].kind).toBe('unknownTaskType');
      expect(result.warnings[0].message).toContain('multiplication');
    }
  });

  it('fails when every task type is unknown', () => {
    const raw = validLevelRaw();
    raw.taskTypes = [{ type: 'multiplication', difficulty: 1 }];
    const result = validateLevel(raw, KNOWN_TASK_TYPES);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.some((p) => p.kind === 'noTaskTypesLeft')).toBe(true);
  });

  it('fails when taskTypes is empty', () => {
    const result = validateLevel({ ...validLevelRaw(), taskTypes: [] }, KNOWN_TASK_TYPES);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.some((p) => p.kind === 'noTaskTypesLeft')).toBe(true);
  });

  it('rejects an enemy whose time cap is below its initial time', () => {
    const raw = validLevelRaw();
    raw.enemy = {
      count: 1, tasksPerSequence: 5, maxAttempts: 3,
      timeLimitMs: { initial: 20000, increase: 5000, cap: 10000 },
    };
    const result = validateLevel(raw, KNOWN_TASK_TYPES);
    expect(result.ok).toBe(false);
  });

  it('rejects a non-integer difficulty', () => {
    const raw = validLevelRaw();
    raw.taskTypes = [{ type: 'addition', difficulty: 1.5 }];
    const result = validateLevel(raw, KNOWN_TASK_TYPES);
    expect(result.ok).toBe(false);
  });
});

describe('validateWorld', () => {
  it('accepts a valid World', () => {
    const result = validateWorld(validWorldRaw(), KNOWN_TASK_TYPES);
    expect(result.ok).toBe(true);
  });

  it('fails when a World has no levels', () => {
    const result = validateWorld({ ...validWorldRaw(), levels: [] }, KNOWN_TASK_TYPES);
    expect(result.ok).toBe(false);
  });

  it('fails when one Level is invalid, so the whole World is inactive', () => {
    const bad = { ...validLevelRaw(), id: 'level-2', gridWidth: 3 };
    const result = validateWorld({ ...validWorldRaw(), levels: [validLevelRaw(), bad] }, KNOWN_TASK_TYPES);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems[0].message).toContain('level-2');
  });

  it('fails on duplicate Level ids', () => {
    const result = validateWorld(
      { ...validWorldRaw(), levels: [validLevelRaw(), validLevelRaw()] },
      KNOWN_TASK_TYPES,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems[0].message).toContain('duplicate level id');
  });
});

describe('validateTaskTypeConfig', () => {
  const valid = {
    type: 'addition',
    difficulties: [{ difficulty: 1, minValue: 0, maxValue: 10, optionCount: 3 }],
  };

  it('accepts a valid task type file', () => {
    const result = validateTaskTypeConfig(valid, 'addition');
    expect(result.ok).toBe(true);
  });

  it('fails when the type field does not match the file', () => {
    const result = validateTaskTypeConfig(valid, 'subtraction');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems[0].kind).toBe('taskConfigInvalid');
  });

  it('fails on duplicate difficulties', () => {
    const result = validateTaskTypeConfig(
      { type: 'addition', difficulties: [{ difficulty: 1 }, { difficulty: 1 }] },
      'addition',
    );
    expect(result.ok).toBe(false);
  });

  it('fails when difficulties is missing', () => {
    const result = validateTaskTypeConfig({ type: 'addition' }, 'addition');
    expect(result.ok).toBe(false);
  });
});
