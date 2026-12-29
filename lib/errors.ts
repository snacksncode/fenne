export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly errors: Record<string, string[]>,
    readonly requestId?: string
  ) {
    super(`${status} ${JSON.stringify(errors)}`);
    this.name = 'ApiError';
  }
}

export class SessionChangedError extends Error {
  constructor() {
    super('The session changed while the request was running');
    this.name = 'SessionChangedError';
  }
}

export class RepeatedCrashError extends ApiError {
  constructor({ status, errors, requestId }: ApiError) {
    super(status, errors, requestId);
    this.name = 'RepeatedCrashError';
  }
}

const UPDATE_REQUIRED = 426;
export const isFinalError = (error: unknown) =>
  error instanceof SessionChangedError ||
  error instanceof RepeatedCrashError ||
  (error instanceof ApiError && error.status < 500 && ![408, 429, UPDATE_REQUIRED].includes(error.status));
