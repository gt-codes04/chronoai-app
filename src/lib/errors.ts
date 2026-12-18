import { ApiError } from './api';

/** Turns any error into one plain sentence a person can act on. */
export function friendlyError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === 'NO_API_URL') return e.message;
    if (e.offline) return e.message;
    if (e.status === 401) return 'Your login has expired. Please log out and log in again.';
    if (e.status === 403) return "You don't have permission to change this event.";
    if (e.status === 404) return 'This event no longer exists. It may have been deleted on another device.';
    if (e.status === 429) return 'Too many requests at once. Please wait a minute and try again.';
    if (e.status >= 500) return 'The server had a problem. Please try again in a moment.';
    if (e.status === 400 || e.status === 422) return `Some details weren't accepted. ${e.message}`;
    return e.message || 'Something went wrong. Please try again.';
  }
  return 'Something went wrong. Please try again.';
}
