import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatError, reportError } from './errors';

describe('formatError', () => {
  it('names the problem, file, object, and message', () => {
    const text = formatError('worldConfigInvalid', { file: 'world-1.json', object: 'World "world-1"' }, 'levels is empty');
    expect(text).toBe('[world configuration invalid] world-1.json, World "world-1": levels is empty');
  });

  it('omits the object when it is not given', () => {
    expect(formatError('saveDataProblem', { file: 'localStorage' }, 'bad data'))
      .toBe('[save data unusable, defaults used] localStorage: bad data');
  });
});

describe('reportError', () => {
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

  it('uses console.error for critical errors', () => {
    reportError('worldConfigInvalid', { file: 'world-1.json' }, 'bad');
    expect(error).toHaveBeenCalledOnce();
    expect(warn).not.toHaveBeenCalled();
  });

  it('uses console.warn for non-critical errors', () => {
    reportError('unknownTaskType', { file: 'world-1.json' }, 'bad');
    expect(warn).toHaveBeenCalledOnce();
    expect(error).not.toHaveBeenCalled();
  });
});
