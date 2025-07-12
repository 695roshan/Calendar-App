import { renderHook, act } from '@testing-library/react';
import AuthProvider, { useAuth } from '../context/AuthContext';

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('provides default auth state', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.loading).toBe(false);
  });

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

  test('restores auth state from localStorage', () => {
    const mockUser = { id: 1, name: 'Test User', username: 'testuser' };
    localStorage.setItem('currentUser', JSON.stringify(mockUser));
    localStorage.setItem('authToken', 'stored-token');
    
    const { result } = renderHook(() => useAuth(), { wrapper });
    
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.isAuthenticated).toBe(true);
  });
});
