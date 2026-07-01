import { env } from '../config/env.js';

export const errorHandler = (error, _req, res, _next) => {
  const status = error.status ?? error.response?.status ?? 500;
  const response = {
    message: status >= 500 ? 'Une erreur interne est survenue' : error.message
  };
  if (env.nodeEnv !== 'production' && error.stack) response.stack = error.stack;
  res.status(status).json(response);
};
