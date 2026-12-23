import {ErrorMessages, SESSION_EXPIRED_MESSAGE, UNEXPECTED_ERROR_MESSAGE} from './error-messages';

export function errorStatus(error: any): number | undefined {
  return error?.status ?? error?.error?.statusCode;
}

export function pickErrorMessage(
  status: number | undefined,
  body: unknown,
  actionMessage: string,
  messages: ErrorMessages,
): string {
  const statusMessage = status === undefined ? undefined : messages[status];
  return apiMessage(body) ?? (actionMessage || statusMessage || UNEXPECTED_ERROR_MESSAGE);
}

export function isWrongCredentials(error: any): boolean {
  const message = apiMessage(error?.error);
  return errorStatus(error) === 401 && message !== null && message !== SESSION_EXPIRED_MESSAGE;
}

export function readErrorBody(error: any, next: (body: unknown) => void): void {
  const body = error?.error;
  if (!(body instanceof Blob)) {
    next(body);
    return;
  }
  body.text().then(text => JSON.parse(text)).catch(() => null).then(next);
}

function apiMessage(body: any): string | null {
  // Browser errors (offline, unreadable reply) also carry a message, in English
  if (body instanceof Error || body instanceof Event) return null;
  const message = body?.message;
  return typeof message === 'string' && message.trim() ? message : null;
}
