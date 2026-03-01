import { success, error, paginated, created, validationError } from '@/lib/utils/response';

describe('Response Utils', () => {
  describe('success', () => {
    it('should return a successful response with default message', () => {
      const data = { id: 1, name: 'Test' };
      const result = success(data);

      expect(result.code).toBe(200);
      expect(result.message).toBe('Success');
      expect(result.data).toEqual(data);
      expect(result.timestamp).toBeDefined();
    });

    it('should return a successful response with custom message', () => {
      const data = { id: 1 };
      const result = success(data, 'Custom message');

      expect(result.code).toBe(200);
      expect(result.message).toBe('Custom message');
      expect(result.data).toEqual(data);
    });
  });

  describe('created', () => {
    it('should return a 201 created response', () => {
      const data = { id: 1, created: true };
      const result = created(data);

      expect(result.code).toBe(201);
      expect(result.message).toBe('Created successfully');
      expect(result.data).toEqual(data);
    });
  });

  describe('error', () => {
    it('should return an error response with default code', () => {
      const result = error('Something went wrong');

      expect(result.code).toBe(500);
      expect(result.message).toBe('Something went wrong');
      expect(result.data).toBeNull();
    });

    it('should return an error response with custom code', () => {
      const result = error('Not found', 404, { resource: 'user' });

      expect(result.code).toBe(404);
      expect(result.message).toBe('Not found');
      expect(result.data).toEqual({ resource: 'user' });
    });
  });

  describe('paginated', () => {
    it('should return a paginated response', () => {
      const list = [{ id: 1 }, { id: 2 }];
      const result = paginated(list, 100, 1, 10);

      expect(result.code).toBe(200);
      expect(result.data.list).toEqual(list);
      expect(result.data.total).toBe(100);
      expect(result.data.page).toBe(1);
      expect(result.data.pageSize).toBe(10);
      expect(result.data.totalPages).toBe(10);
    });

    it('should calculate total pages correctly', () => {
      const result = paginated([], 95, 1, 10);
      expect(result.data.totalPages).toBe(10);
    });
  });

  describe('validationError', () => {
    it('should return a validation error response', () => {
      const errors = { email: 'Invalid email', password: 'Too short' };
      const result = validationError('Validation failed', errors);

      expect(result.code).toBe(400);
      expect(result.message).toBe('Validation failed');
      expect(result.data.errors).toEqual(errors);
    });
  });
});
