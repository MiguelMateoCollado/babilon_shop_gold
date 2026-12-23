import type { ValidationIssue } from "../../domain/shared/validation/validation.mapper";

export type HttpErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR";

export interface ApiErrorResponse {
  readonly error: {
    readonly code: HttpErrorCode;
    readonly message: string;
    readonly details?: readonly ValidationIssue[];
  };
}

export class HttpError extends Error {
  readonly status: number;
  readonly code: HttpErrorCode;
  readonly details?: readonly ValidationIssue[];

  constructor(
    status: number,
    code: HttpErrorCode,
    message: string,
    details?: readonly ValidationIssue[],
  ) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (
  message: string,
  details?: readonly ValidationIssue[],
): HttpError => new HttpError(400, "BAD_REQUEST", message, details);

export const validationError = (
  message: string,
  details: readonly ValidationIssue[],
): HttpError => new HttpError(400, "VALIDATION_ERROR", message, details);

export const notFound = (message: string): HttpError =>
  new HttpError(404, "NOT_FOUND", message);

export const conflict = (message: string): HttpError =>
  new HttpError(409, "CONFLICT", message);
