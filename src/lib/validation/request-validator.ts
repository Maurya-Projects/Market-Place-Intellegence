import { z } from 'zod';

/** Typed validation failure for API trust boundaries. */
export class ValidationError extends Error {
  readonly issues: string[];
  readonly code = 'INVALID_INPUT' as const;

  constructor(issues: string[]) {
    const list = issues.length > 0 ? issues : ['Invalid request'];
    super(list[0]);
    this.name = 'ValidationError';
    this.issues = list;
  }
}

/**
 * OOP wrapper around a Zod schema: parse unknown input → typed output.
 * Use at HTTP / external JSON boundaries, not for every React prop.
 */
export class RequestValidator<T extends z.ZodType> {
  constructor(private readonly schema: T) {}

  parse(input: unknown): z.infer<T> {
    const result = this.schema.safeParse(input);
    if (!result.success) {
      throw new ValidationError(
        result.error.issues.map((issue) => {
          const path = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
          return `${path}${issue.message}`;
        })
      );
    }
    return result.data;
  }

  safeParse(input: unknown): { success: true; data: z.infer<T> } | { success: false; error: ValidationError } {
    try {
      return { success: true, data: this.parse(input) };
    } catch (err) {
      if (err instanceof ValidationError) return { success: false, error: err };
      throw err;
    }
  }
}

export async function parseJsonBody<T extends z.ZodType>(
  req: Request,
  schema: T
): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ValidationError(['Request body must be valid JSON']);
  }
  return new RequestValidator(schema).parse(body);
}

export function validationErrorResponse(err: ValidationError): Response {
  return Response.json(
    { error: { code: err.code, message: err.message, issues: err.issues } },
    { status: 400 }
  );
}
