import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';

const errorMiddleware = (err, req, res, next) => {
  let error = err;

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    error = ApiError.validationError('Validation failed', details);
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    error = ApiError.conflict(`${field} already exists`);
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    error = ApiError.badRequest(`Invalid ${err.path}: ${err.value}`);
  }

  const statusCode = error.statusCode || 500;
  const response = {
    success: false,
    error: {
      code: error.code || 'INTERNAL_ERROR',
      message: error.message || 'Something went wrong',
    },
  };

  if (error.details) {
    response.error.details = error.details;
  }

  if (env.NODE_ENV === 'development') {
    response.error.stack = err.stack;
  }

  if (statusCode === 500) {
    console.error('💥 Unhandled error:', err);
  }

  res.status(statusCode).json(response);
};

export default errorMiddleware;
