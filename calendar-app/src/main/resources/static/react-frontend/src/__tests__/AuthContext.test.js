import React from 'react';
import { renderHook, act, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import AuthProvider, { useAuth, AuthContext } from '../context/AuthContext';

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

// Mock console.error to test error handling
const mockConsoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
    mockConsoleError.mockClear();
  });

  afterAll(() => {
    mockConsoleError.mockRestore();
  });

  describe('Initial State', () => {
    test('provides default auth state', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.loading).toBe(false);
    });

    test('provides all required context values', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      expect(result.current).toHaveProperty('user');
      expect(result.current).toHaveProperty('isAuthenticated');
      expect(result.current).toHaveProperty('loading');
      expect(result.current).toHaveProperty('login');
      expect(result.current).toHaveProperty('logout');
      expect(result.current).toHaveProperty('updateUser');
      expect(typeof result.current.login).toBe('function');
      expect(typeof result.current.logout).toBe('function');
      expect(typeof result.current.updateUser).toBe('function');
    });

    test('starts with loading false when no stored data', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      expect(result.current.loading).toBe(false);
    });
  });

  describe('useAuth Hook', () => {
    test('throws error when used outside AuthProvider', () => {
      // Mock console.error to prevent error output in test
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      expect(() => {
        renderHook(() => useAuth());
      }).toThrow('useAuth must be used within an AuthProvider');
      
      consoleSpy.mockRestore();
    });

    test('works correctly when used within AuthProvider', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      expect(result.current).toBeDefined();
      expect(result.current.user).toBeNull();
    });
  });

  describe('Login Functionality', () => {
    test('login updates auth state', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      const mockUser = { id: 1, name: 'Test User', username: 'testuser' };
      const mockToken = 'mock-token';
      
      act(() => {
        result.current.login(mockUser, mockToken);
      });
      
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
      expect(localStorage.getItem('currentUser')).toBe(JSON.stringify(mockUser));
      expect(localStorage.getItem('authToken')).toBe(mockToken);
    });

    test('login with complex user object', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      const complexUser = {
        id: 123,
        name: 'John Doe',
        username: 'johndoe',
        email: 'john@example.com',
        preferred_timezone: 'America/New_York',
        role: 'admin',
        settings: {
          theme: 'dark',
          notifications: true
        }
      };
      const token = 'complex-token-123';
      
      act(() => {
        result.current.login(complexUser, token);
      });
      
      expect(result.current.user).toEqual(complexUser);
      expect(result.current.isAuthenticated).toBe(true);
      expect(JSON.parse(localStorage.getItem('currentUser'))).toEqual(complexUser);
    });

    test('login with null user data', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      act(() => {
        result.current.login(null, 'token');
      });
      
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(true);
      expect(localStorage.getItem('currentUser')).toBe('null');
    });

    test('login with undefined token', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      const mockUser = { id: 1, name: 'Test User' };
      
      act(() => {
        result.current.login(mockUser, undefined);
      });
      
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
      expect(localStorage.getItem('authToken')).toBe('undefined');
    });

    test('multiple successive logins override previous data', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      const firstUser = { id: 1, name: 'First User' };
      const secondUser = { id: 2, name: 'Second User' };
      
      act(() => {
        result.current.login(firstUser, 'token1');
      });
      
      expect(result.current.user).toEqual(firstUser);
      
      act(() => {
        result.current.login(secondUser, 'token2');
      });
      
      expect(result.current.user).toEqual(secondUser);
      expect(localStorage.getItem('authToken')).toBe('token2');
    });
  });

  describe('Logout Functionality', () => {
    test('logout clears auth state', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      // First login
      act(() => {
        result.current.login({ id: 1, name: 'Test User' }, 'token');
      });
      
      // Then logout
      act(() => {
        result.current.logout();
      });
      
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(localStorage.getItem('currentUser')).toBeNull();
      expect(localStorage.getItem('authToken')).toBeNull();
    });

    test('logout when already logged out', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      // Logout without login
      act(() => {
        result.current.logout();
      });
      
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });

    test('multiple logouts do not cause errors', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      act(() => {
        result.current.login({ id: 1, name: 'Test' }, 'token');
      });
      
      act(() => {
        result.current.logout();
        result.current.logout();
        result.current.logout();
      });
      
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('Update User Functionality', () => {
    test('updateUser updates current user data', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      const initialUser = { id: 1, name: 'John', email: 'john@example.com' };
      
      act(() => {
        result.current.login(initialUser, 'token');
      });
      
      const updatedUser = { id: 1, name: 'John Updated', email: 'john.updated@example.com' };
      
      act(() => {
        result.current.updateUser(updatedUser);
      });
      
      expect(result.current.user).toEqual(updatedUser);
      expect(result.current.isAuthenticated).toBe(true);
      expect(JSON.parse(localStorage.getItem('currentUser'))).toEqual(updatedUser);
    });

    test('updateUser when not logged in', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      const userData = { id: 1, name: 'Test User' };
      
      act(() => {
        result.current.updateUser(userData);
      });
      
      expect(result.current.user).toEqual(userData);
      expect(result.current.isAuthenticated).toBe(false); // Should remain false if never logged in
    });

    test('updateUser with null data', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      act(() => {
        result.current.login({ id: 1, name: 'Test' }, 'token');
      });
      
      act(() => {
        result.current.updateUser(null);
      });
      
      expect(result.current.user).toBeNull();
      expect(localStorage.getItem('currentUser')).toBe('null');
    });

    test('updateUser preserves authentication state', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      act(() => {
        result.current.login({ id: 1, name: 'Test' }, 'token');
      });
      
      const isAuthenticatedBefore = result.current.isAuthenticated;
      
      act(() => {
        result.current.updateUser({ id: 1, name: 'Updated' });
      });
      
      expect(result.current.isAuthenticated).toBe(isAuthenticatedBefore);
      expect(localStorage.getItem('authToken')).toBe('token'); // Token should be preserved
    });
  });

  describe('localStorage Integration', () => {
    test('restores auth state from localStorage', () => {
      const mockUser = { id: 1, name: 'Test User', username: 'testuser' };
      localStorage.setItem('currentUser', JSON.stringify(mockUser));
      localStorage.setItem('authToken', 'stored-token');
      
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
    });

    test('handles corrupted localStorage data gracefully', () => {
      localStorage.setItem('currentUser', 'invalid-json');
      localStorage.setItem('authToken', 'token');
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const { result } = renderHook(() => useAuth(), { wrapper });
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(errorSpy).toHaveBeenCalledWith('Error parsing stored user data:', expect.any(SyntaxError));
      expect(localStorage.getItem('currentUser')).toBeNull();
      expect(localStorage.getItem('authToken')).toBeNull();
      errorSpy.mockRestore();
    });

    test('ignores localStorage if only user data exists without token', () => {
      const mockUser = { id: 1, name: 'Test User' };
      localStorage.setItem('currentUser', JSON.stringify(mockUser));
      // No authToken set
      
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });

    test('ignores localStorage if only token exists without user data', () => {
      localStorage.setItem('authToken', 'token');
      // No currentUser set
      
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });

    test('handles empty string in localStorage', () => {
      localStorage.setItem('currentUser', '');
      localStorage.setItem('authToken', 'token');
      
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });

    test('handles localStorage quota exceeded error', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      // Mock localStorage.setItem to throw QuotaExceededError
      const originalSetItem = localStorage.setItem;
      localStorage.setItem = jest.fn(() => {
        throw new Error('QuotaExceededError');
      });
      
      const mockUser = { id: 1, name: 'Test User' };
      
      // This should not throw an error
      act(() => {
        result.current.login(mockUser, 'token');
      });
      
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
      
      localStorage.setItem = originalSetItem;
    });
  });

  describe('Component Integration', () => {
    test('provides context to child components', () => {
      const TestComponent = () => {
        const { user, isAuthenticated } = useAuth();
        return (
          <div>
            <span data-testid="user">{user ? user.name : 'No user'}</span>
            <span data-testid="auth">{isAuthenticated ? 'Authenticated' : 'Not authenticated'}</span>
          </div>
        );
      };
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );
      
      expect(screen.getByTestId('user')).toHaveTextContent('No user');
      expect(screen.getByTestId('auth')).toHaveTextContent('Not authenticated');
    });

    test('updates child components when auth state changes', () => {
      let authResult;
      
      const TestComponent = () => {
        authResult = useAuth();
        return (
          <div>
            <span data-testid="user">{authResult.user ? authResult.user.name : 'No user'}</span>
          </div>
        );
      };
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );
      
      expect(screen.getByTestId('user')).toHaveTextContent('No user');
      
      act(() => {
        authResult.login({ name: 'John Doe' }, 'token');
      });
      
      expect(screen.getByTestId('user')).toHaveTextContent('John Doe');
    });
  });

  describe('Edge Cases and Error Handling', () => {
    test('handles login with circular reference in user object', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      const circularUser = { id: 1, name: 'Test' };
      circularUser.self = circularUser; // Create circular reference
      expect(() => {
        act(() => {
          result.current.login(circularUser, 'token');
        });
      }).toThrow(/circular structure to JSON/);
      // State should remain null after failed serialization
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });

    test('handles extremely large user object', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      const largeUser = {
        id: 1,
        name: 'Test User',
        data: 'x'.repeat(1000000) // 1MB of data
      };
      
      act(() => {
        result.current.login(largeUser, 'token');
      });
      
      expect(result.current.user).toEqual(largeUser);
      expect(result.current.isAuthenticated).toBe(true);
    });

    test('handles special characters in user data', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      const specialUser = {
        id: 1,
        name: 'Test 测试 🚀',
        description: 'Special chars: "quotes", \'apostrophes\', \\backslashes\\, /slashes/, @symbols@'
      };
      
      act(() => {
        result.current.login(specialUser, 'token-with-special-chars-!@#$%');
      });
      
      expect(result.current.user).toEqual(specialUser);
      expect(result.current.isAuthenticated).toBe(true);
    });

    test('maintains consistent state during rapid operations', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      const user1 = { id: 1, name: 'User 1' };
      const user2 = { id: 2, name: 'User 2' };
      
      act(() => {
        result.current.login(user1, 'token1');
        result.current.updateUser(user2);
        result.current.logout();
        result.current.login(user1, 'token1');
      });
      
      expect(result.current.user).toEqual(user1);
      expect(result.current.isAuthenticated).toBe(true);
    });
  });

  describe('Performance and Memory', () => {

    test('handles rapid authentication state changes', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      // Perform 100 rapid operations
      act(() => {
        for (let i = 0; i < 50; i++) {
          result.current.login({ id: i, name: `User ${i}` }, `token-${i}`);
          result.current.logout();
        }
      });
      
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });
  });
});
