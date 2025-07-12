import { validateUsername, validatePassword, validateName } from '../utils/validation';

describe('Validation Utils', () => {
  describe('validateUsername', () => {
    test('returns error for empty username', () => {
      expect(validateUsername('')).toBe('Username is required');
      expect(validateUsername(null)).toBe('Username is required');
      expect(validateUsername(undefined)).toBe('Username is required');
    });

    test('returns error for short username', () => {
      expect(validateUsername('ab')).toBe('Username must be at least 3 characters');
    });

    test('returns error for long username', () => {
      const longUsername = 'a'.repeat(21);
      expect(validateUsername(longUsername)).toBe('Username must be less than 20 characters');
    });

    test('returns error for invalid characters', () => {
      expect(validateUsername('user@name')).toBe('Username can only contain letters, numbers, and underscores');
      expect(validateUsername('user name')).toBe('Username can only contain letters, numbers, and underscores');
    });

    test('returns null for valid username', () => {
      expect(validateUsername('valid_user123')).toBe(null);
      expect(validateUsername('user')).toBe(null);
    });
  });

  describe('validatePassword', () => {
    test('returns error for empty password', () => {
      expect(validatePassword('')).toBe('Password is required');
      expect(validatePassword(null)).toBe('Password is required');
    });

    test('returns error for short password', () => {
      expect(validatePassword('1234567')).toBe('Password must be at least 8 characters');
    });

    test('returns error for weak password', () => {
      expect(validatePassword('alllowercase')).toBe('Password must contain at least one uppercase letter, one lowercase letter, and one number');
      expect(validatePassword('ALLUPPERCASE')).toBe('Password must contain at least one uppercase letter, one lowercase letter, and one number');
      expect(validatePassword('NoNumbers')).toBe('Password must contain at least one uppercase letter, one lowercase letter, and one number');
    });

    test('returns null for valid password', () => {
      expect(validatePassword('ValidPass123')).toBe(null);
      expect(validatePassword('AnotherGood1')).toBe(null);
    });
  });

  describe('validateName', () => {
    test('returns error for empty name', () => {
      expect(validateName('')).toBe('Name is required');
      expect(validateName('   ')).toBe('Name is required');
      expect(validateName(null)).toBe('Name is required');
    });

    test('returns error for short name', () => {
      expect(validateName('A')).toBe('Name must be at least 2 characters');
    });

    test('returns null for valid name', () => {
      expect(validateName('John Doe')).toBe(null);
      expect(validateName('Jane')).toBe(null);
    });
  });
});
