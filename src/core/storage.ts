import { reportError, type ErrorKind } from './errors';

const SOURCE = { file: 'localStorage' };

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface VersionedStoreOptions<T> {
  /** Null when storage is unavailable, for example blocked by the browser. */
  storage: KeyValueStorage | null;
  key: string;
  version: number;
  defaults: T;
  isValid: (value: unknown) => value is T;
}

interface Envelope {
  version: number;
  data: unknown;
}

function isEnvelope(value: unknown): value is Envelope {
  return typeof value === 'object' && value !== null && 'version' in value && 'data' in value
    && typeof (value as { version: unknown }).version === 'number';
}

/**
 * Stores all save data under one versioned key. If the stored version differs from the
 * current one, or the data is unreadable, the store returns defaults and logs a warning.
 */
export class VersionedStore<T> {
  constructor(private readonly options: VersionedStoreOptions<T>) {}

  load(): T {
    const { storage, key, version, isValid } = this.options;
    if (storage === null) {
      return this.fallback();
    }

    let raw: string | null;
    try {
      raw = storage.getItem(key);
    } catch (err) {
      this.warn('saveDataProblem', `save data cannot be read, defaults used: ${String(err)}`);
      return this.fallback();
    }
    if (raw === null) {
      return this.fallback();
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      this.warn('saveDataProblem', 'save data is not valid JSON, defaults used');
      return this.fallback();
    }
    if (!isEnvelope(parsed)) {
      this.warn('saveDataProblem', 'save data has an unexpected format, defaults used');
      return this.fallback();
    }
    if (parsed.version !== version) {
      this.warn('saveDataProblem', `save data version ${parsed.version} does not match ${version}, defaults used`);
      return this.fallback();
    }
    if (!isValid(parsed.data)) {
      this.warn('saveDataProblem', 'save data content is invalid, defaults used');
      return this.fallback();
    }
    return parsed.data;
  }

  /** Returns false if the data could not be written. */
  save(data: T): boolean {
    const { storage, key, version } = this.options;
    if (storage === null) {
      return false;
    }
    try {
      const envelope: Envelope = { version, data };
      storage.setItem(key, JSON.stringify(envelope));
      return true;
    } catch (err) {
      this.warn('saveDataProblem', `save data cannot be written: ${String(err)}`);
      return false;
    }
  }

  private fallback(): T {
    return JSON.parse(JSON.stringify(this.options.defaults)) as T;
  }

  private warn(kind: ErrorKind, message: string): void {
    reportError(kind, SOURCE, message);
  }
}

/** Returns the browser's localStorage, or null if it is unavailable or blocked. */
export function getBrowserStorage(): KeyValueStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}
