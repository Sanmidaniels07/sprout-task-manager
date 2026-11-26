import { AppError } from '../errors/AppError.js';

const SOURCES = ['body', 'params', 'query'];

// Usage: validate({ body: schema, params: schema, query: schema })
export const validate = (schemas) => (req, res, next) => {
  const validated = {};
  const details = [];

  for (const source of SOURCES) {
    const schema = schemas[source];
    if (!schema) continue;

    // req.body is undefined (not {}) when there is no JSON body.
    const input = source === 'body' ? (req.body ?? {}) : req[source];
    const result = schema.safeParse(input);

    if (result.success) {
      validated[source] = result.data;
    } else {
      for (const issue of result.error.issues) {
        details.push({ field: issue.path.join('.') || source, message: issue.message });
      }
    }
  }

  if (details.length > 0) {
    return next(new AppError(400, 'VALIDATION_ERROR', 'Invalid request', details));
  }

  req.validated = validated;
  next();
};