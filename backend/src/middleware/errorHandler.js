const logger = require('../utils/logger');

function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message = err.message || 'Internal server error';

  logger.error({
    msg: 'Request failed',
    code,
    status,
    path: req.path,
    method: req.method,
    err: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });

  res.status(status).json({
    success: false,
    error: message,
    code
  });
}

module.exports = errorHandler;


