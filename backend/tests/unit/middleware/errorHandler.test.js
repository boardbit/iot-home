import { handleError, withErrorHandler } from '@/lib/middleware/errorHandler';
import { AppError, NotFoundError, ValidationError } from '@/lib/utils/errors';
import logger from '@/lib/utils/logger';
import { NextResponse } from 'next/server';

// Mock dependencies
jest.mock('@/lib/utils/logger', () => ({
  error: jest.fn(),
}));

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body, init) => ({ body, init })),
  },
}));

describe('Error Handler Middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('handleError', () => {
    it('should handle AppError with correct status code', () => {
      const appError = new NotFoundError('User not found');
      
      const result = handleError(appError);

      expect(logger.error).toHaveBeenCalledWith('API Error:', {
        message: 'User not found',
        stack: appError.stack,
        name: 'NotFoundError',
      });

      expect(NextResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 404,
          message: 'User not found',
          data: 'NOT_FOUND',
        }),
        { status: 404 }
      );
    });

    it('should handle ValidationError with errors field', () => {
      const validationErrors = { email: 'Invalid email format' };
      const validationError = new ValidationError('Validation failed', validationErrors);
      
      const result = handleError(validationError);

      expect(NextResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 400,
          message: 'Validation failed',
        }),
        { status: 400 }
      );
    });

    it('should hide detailed error in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      
      const genericError = new Error('Database connection failed');
      
      handleError(genericError);

      expect(NextResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Internal server error',
        }),
        { status: 500 }
      );

      process.env.NODE_ENV = originalEnv;
    });

    it('should show detailed error in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      
      const genericError = new Error('Database connection failed');
      
      handleError(genericError);

      expect(NextResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Database connection failed',
        }),
        { status: 500 }
      );

      process.env.NODE_ENV = originalEnv;
    });

    it('should handle generic Error with 500 status', () => {
      const genericError = new Error('Something went wrong');
      
      handleError(genericError);

      expect(NextResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 500,
          data: null,
        }),
        { status: 500 }
      );
    });

    it('should include timestamp in error response', () => {
      const appError = new AppError('Test error');
      
      handleError(appError);

      const responseBody = NextResponse.json.mock.calls[0][0];
      expect(responseBody.timestamp).toBeDefined();
      expect(typeof responseBody.timestamp).toBe('number');
    });
  });

  describe('withErrorHandler', () => {
    it('should pass through successful handler result', async () => {
      const successResponse = { data: 'success' };
      const handler = jest.fn().mockResolvedValue(successResponse);
      const wrappedHandler = withErrorHandler(handler);
      
      const result = await wrappedHandler('arg1', 'arg2');

      expect(handler).toHaveBeenCalledWith('arg1', 'arg2');
      expect(result).toBe(successResponse);
    });

    it('should catch and handle errors from handler', async () => {
      const error = new NotFoundError('Resource not found');
      const handler = jest.fn().mockRejectedValue(error);
      const wrappedHandler = withErrorHandler(handler);
      
      const result = await wrappedHandler();

      expect(handler).toHaveBeenCalled();
      expect(NextResponse.json).toHaveBeenCalled();
      expect(result.body.code).toBe(404);
    });

    it('should catch generic errors from handler', async () => {
      const error = new Error('Unexpected error');
      const handler = jest.fn().mockRejectedValue(error);
      const wrappedHandler = withErrorHandler(handler);
      
      await wrappedHandler();

      expect(NextResponse.json).toHaveBeenCalled();
    });
  });
});
