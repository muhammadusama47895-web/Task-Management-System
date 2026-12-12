// Test-only configuration, applied before any application module is loaded.
// These values are throwaway and only ever used against a temporary in-memory database.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-that-is-long-enough-1234567890';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.SEED_ADMIN_PASSWORD = 'TestAdmin123';
process.env.SEED_EMPLOYEE_PASSWORD = 'TestEmployee123';
process.env.CORS_ORIGIN = 'http://localhost:5173';
