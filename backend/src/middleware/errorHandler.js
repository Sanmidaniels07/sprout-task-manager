import { AppError } from '../errors/AppError.js';

const send = (res, status, code, message, details) =>
  res.status(status).json({
    error: { code, message, ...(details !== undefined && { details }) },
  });

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return send(res, err.statusCode, err.code, err.message, err.details);
  }

  if (err.type === 'entity.parse.failed') {
    return send(res, 400, 'INVALID_JSON', 'Request body contains invalid JSON');
  }

  if (err.type === 'entity.too.large') {
    return send(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }

  console.error(err);
  return send(res, 500, 'INTERNAL_ERROR', 'Something went wrong');
}