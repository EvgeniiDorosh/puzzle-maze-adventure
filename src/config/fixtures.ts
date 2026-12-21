/** Sample configuration objects for tests. Each call returns a new object. */

export const KNOWN_TASK_TYPES: readonly string[] = ['addition', 'subtraction'];

export function validLevelRaw(): Record<string, unknown> {
  return {
    id: 'level-1',
    nameKey: 'level.1.name',
    gridWidth: 7,
    gridHeight: 7,
    seed: 12345,
    retryLimit: 3,
    loopDensity: 0.1,
    braidFactor: 0.5,
    doors: 1,
    keys: 3,
    items: 1,
    requiredKeys: 2,
    taskTypes: [
      { type: 'addition', difficulty: 1 },
      { type: 'subtraction', difficulty: 1 },
    ],
    enemy: {
      count: 0,
      tasksPerSequence: 5,
      maxAttempts: 3,
      timeLimitMs: { initial: 20000, increase: 5000, cap: 40000 },
    },
  };
}

export function validWorldRaw(): Record<string, unknown> {
  return {
    id: 'world-1',
    nameKey: 'world.1.name',
    levels: [validLevelRaw()],
  };
}
