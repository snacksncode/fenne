/** A refusal from the server: codes by field, with `base` for the whole request. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly errors: Record<string, string[]>,
    /** The number of the request in the logs of the server. */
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

/** The server broke down on the same request again and again. */
export class RepeatedCrashError extends ApiError {
  constructor({ status, errors, requestId }: ApiError) {
    super(status, errors, requestId);
    this.name = 'RepeatedCrashError';
  }
}

/** After an update the same request goes through. */
const UPDATE_REQUIRED = 426;
/** Sending the same request again would not help. Everything else, such as a lost connection or a 5xx, may pass. */
export const isFinalError = (error: unknown) =>
  error instanceof SessionChangedError ||
  error instanceof RepeatedCrashError ||
  (error instanceof ApiError && error.status < 500 && ![408, 429, UPDATE_REQUIRED].includes(error.status));
