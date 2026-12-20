import type { z } from "zod";

export interface ValidationIssue {
  readonly path: string;
  readonly message: string;
}

export const mapZodErrorToIssues = (
  prefix: string,
  error: z.ZodError,
): readonly ValidationIssue[] =>
  error.issues.map((issue) => ({
    path: [prefix, ...issue.path.map(String)].join("."),
    message: issue.message,
  }));