/**
 * Error catalogue. Each kind has a severity and a short text that is written to the console.
 * Critical errors block play in their scope. Non-critical errors use a fallback, and the game continues.
 */
export const ERROR_CATALOG = {
  worldConfigInvalid: { severity: 'critical', text: 'world configuration invalid' },
  noTaskTypesLeft: { severity: 'critical', text: 'no task types left after removing unknown types' },
  unknownTaskType: { severity: 'non-critical', text: 'unknown task type removed' },
  taskConfigInvalid: { severity: 'non-critical', text: 'task type configuration invalid, stub used' },
  saveDataProblem: { severity: 'non-critical', text: 'save data unusable, defaults used' },
} as const;

export type ErrorKind = keyof typeof ERROR_CATALOG;

export interface ErrorSource {
  /** File the problem comes from, for example "config/worlds/world-1.json". */
  file: string;
  /** Object affected, for example 'World "world-1"' or 'task type "addition"'. */
  object?: string;
}

export function formatError(kind: ErrorKind, source: ErrorSource, message: string): string {
  const { text } = ERROR_CATALOG[kind];
  const where = source.object ? `${source.file}, ${source.object}` : source.file;
  return `[${text}] ${where}: ${message}`;
}

/** Writes the error to the console. Critical errors use console.error, others use console.warn. */
export function reportError(kind: ErrorKind, source: ErrorSource, message: string): void {
  const text = formatError(kind, source, message);
  if (ERROR_CATALOG[kind].severity === 'critical') {
    console.error(text);
  } else {
    console.warn(text);
  }
}
