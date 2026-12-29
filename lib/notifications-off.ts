/** Temporary: no notification from the server in a development build. Those of the timers work, because they come only to somebody who has started one. Delete this file and its two uses to bring the rest back. */
export const NOTIFICATIONS_OFF = __DEV__ && process.env.NODE_ENV !== 'test';
