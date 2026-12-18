export type ActionErrorCode =
  | "UNAUTHENTICATED"
  | "VALIDATION"
  | "NOT_FOUND"
  | "CONFLICT"
  | "LIMIT_REACHED"
  | "USERNAME_TAKEN"
  | "PUBLISH_BLOCKED"
  | "UNKNOWN";

export type ActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: ActionErrorCode;
        message: string;
        fieldErrors?: Record<string, string>;
      };
    };

export function success<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function failure(
  code: ActionErrorCode,
  message: string,
  fieldErrors?: Record<string, string>,
): ActionResult<never> {
  return { ok: false, error: { code, message, fieldErrors } };
}
