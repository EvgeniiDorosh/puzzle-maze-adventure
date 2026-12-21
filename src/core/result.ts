import type { ErrorKind } from './errors';

/** A problem or notice found during validation, tagged with its error code. */
export interface Finding {
  kind: ErrorKind;
  message: string;
}

/**
 * Outcome of validating one configuration object.
 * Warnings are kept even when validation succeeds, for example removed unknown task types.
 */
export type Validated<T> =
  | { ok: true; value: T; warnings: Finding[] }
  | { ok: false; problems: Finding[]; warnings: Finding[] };
