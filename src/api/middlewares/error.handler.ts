import { Elysia } from "elysia";
import { ZodError } from "zod";
import { mapZodErrorToIssues } from "../../domain/shared/validation/validation.mapper";
import { type ApiErrorResponse, HttpError } from "../errors/http-error";

const buildErrorResponse = (
  code: ApiErrorResponse["error"]["code"],
  message: string,
  details?: ApiErrorResponse["error"]["details"],
): ApiErrorResponse => ({
  error: {
    code,
    message,
    ...(details && details.length > 0 ? { details } : {}),
  },
});

export const errorHandlerPlugin = new Elysia({ name: "error-handler" }).onError(
  { as: "global" },
  ({ code, error, set }) => {
    if (error instanceof HttpError) {
      set.status = error.status;
      return buildErrorResponse(error.code, error.message, error.details);
    }

    if (error instanceof ZodError) {
      set.status = 400;
      return buildErrorResponse(
        "VALIDATION_ERROR",
        "Los datos enviados no cumplen las reglas de validación",
        mapZodErrorToIssues("body", error),
      );
    }

    if (code === "NOT_FOUND") {
      set.status = 404;
      return buildErrorResponse("NOT_FOUND", "Recurso o ruta no encontrada");
    }

    if (code === "VALIDATION" || code === "PARSE") {
      set.status = 400;
      return buildErrorResponse(
        "VALIDATION_ERROR",
        "Formato de solicitud inválido",
      );
    }

    set.status = 500;
    return buildErrorResponse("INTERNAL_ERROR", "Error interno del servidor");
  },
);
