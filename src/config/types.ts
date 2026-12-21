/** One task type's configuration file, for example config/tasks/addition.json. */
export interface TaskTypeConfig {
  type: string;
  difficulties: TaskDifficultyEntry[];
}

/** A difficulty entry. Parameters beyond `difficulty` are validated by the task type itself. */
export interface TaskDifficultyEntry {
  difficulty: number;
  [parameter: string]: unknown;
}

/** One task type a Level may use, with its difficulty and an optional time limit. */
export interface LevelTaskSpec {
  type: string;
  difficulty: number;
  timeLimitMs?: number;
}

export interface EnemyTimeLimits {
  /** Time per task in the first attempt. */
  initial: number;
  /** Extra time added for each later attempt. */
  increase: number;
  /** Maximum time per task. */
  cap: number;
}

/** Enemy settings for a Level. Enemy tasks come from the Level's taskTypes list. */
export interface EnemyConfig {
  count: number;
  tasksPerSequence: number;
  maxAttempts: number;
  timeLimitMs: EnemyTimeLimits;
}

export interface LevelConfig {
  id: string;
  nameKey: string;
  /** Total grid size including the outer wall. */
  gridWidth: number;
  gridHeight: number;
  seed: number;
  retryLimit: number;
  loopDensity: number;
  braidFactor: number;
  doors: number;
  keys: number;
  items: number;
  requiredKeys: number;
  taskTypes: LevelTaskSpec[];
  enemy: EnemyConfig;
}

export interface WorldConfig {
  id: string;
  nameKey: string;
  levels: LevelConfig[];
}
