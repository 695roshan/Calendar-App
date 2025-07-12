import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { authService, timezoneService } from '../services/api'; // Fixed path
import api from '../services/api'; // Fixed path - Import the default axios instance

// This sets up a mock adapter for the default axios instance.
// Ensure that the 'api' instance (created with axios.create) is used throughout
// your authService methods, otherwise mocking won't work correctly.
const mock = new MockAdapter(api); 

describe('Auth Service', () => {
  // Clear mock responses after each test to ensure test isolation
  afterEach(() => {
    mock.reset(); 
    localStorage.clear(); // Clear localStorage after each test
  });

  describe('Request Interceptor', () => {
    test('should add Authorization header if token exists in localStorage', async () => {
      const testToken = 'fake-jwt-token';
      localStorage.setItem('authToken', testToken);

      // Mock any GET request to verify the header
      mock.onGet('/test-protected-route').reply(200, { message: 'Success' });

      await api.get('/test-protected-route');

      // The request config is captured by the mock. You can assert on it.
      // This is a bit indirect, but we are checking if the interceptor was called
      // and if it modified the config as expected.
      const requestHistory = mock.history.get;
      expect(requestHistory.length).toBe(1);
      expect(requestHistory[0].headers.Authorization).toBe(`Bearer ${testToken}`);
    });

    test('should not add Authorization header if no token exists in localStorage', async () => {
      localStorage.clear(); // Ensure no token is present

      mock.onGet('/test-public-route').reply(200, { message: 'Success' });

      await api.get('/test-public-route');

      const requestHistory = mock.history.get;
      expect(requestHistory.length).toBe(1);
      expect(requestHistory[0].headers.Authorization).toBeUndefined();
    });
  });

  describe('register', () => {
    const userData = {
      name: 'John Doe',
      username: 'johndoe',
      password: 'password123',
      timezone: 'CET',
    };

    test('should register a new user successfully', async () => {
      // Mock the getLastUserId call
      mock.onGet('/users/getlastuserid').reply(200, 0); // Simulate no existing users

      // Mock the POST /users call - need to match exact payload structure
      mock.onPost('/users').reply(201, {}); // Just return success

      const result = await authService.register(userData);

      expect(result).toBeDefined();
      expect(result.user).toEqual({
        id: 1, // Expect new ID to be lastId + 1
        name: userData.name,
        username: userData.username,
        preferred_timezone: userData.timezone,
      });
      expect(result.token).toBeDefined();
      expect(result.token.length).toBeGreaterThan(0);
      
      // Verify the correct API calls were made
      expect(mock.history.get.length).toBe(1);
      expect(mock.history.post.length).toBe(1);
      
      // Verify the POST payload structure
      const postData = JSON.parse(mock.history.post[0].data);
      expect(postData).toMatchObject({
        id: 1,
        name: userData.name,
        username: userData.username,
        preferred_timezone: userData.timezone,
      });
      expect(postData.password_hash).toBeDefined();
    });

    test('should throw error if user already exists (400 status)', async () => {
      mock.onGet('/users/getlastuserid').reply(200, 0);
      mock.onPost('/users').reply(400); // Simulate user already exists

      await expect(authService.register(userData)).rejects.toThrow('User already exists');
    });

    test('should throw generic error for other registration failures', async () => {
      mock.onGet('/users/getlastuserid').reply(500); // Simulate server error

      await expect(authService.register(userData)).rejects.toThrow('Registration failed. Please try again.');
    });
  });

  describe('login', () => {
    const credentials = {
      username: 'testuser',
      password: 'testpassword',
    };
    const mockUser = {
      id: 1,
      name: 'Test User',
      username: 'testuser',
      password_hash: btoa('testpassword' + 'salt_key_2024'), // Fixed: match the exact hash format
      preferred_timezone: 'CET',
    };

    test('should log in a user successfully', async () => {
      // Mock GET user by username
      mock.onGet(`/users/getbyusername/${credentials.username}`).reply(200, mockUser);

      const result = await authService.login(credentials);

      expect(result.user).toEqual({
        id: mockUser.id,
        name: mockUser.name,
        username: mockUser.username,
        preferred_timezone: mockUser.preferred_timezone,
      });
      expect(result.token).toBeDefined();
      expect(result.token.length).toBeGreaterThan(0);
    });

    test('should throw error for incorrect password', async () => {
      mock.onGet(`/users/getbyusername/${credentials.username}`).reply(200, mockUser);

      const invalidCredentials = { ...credentials, password: 'wrongpassword' };

      await expect(authService.login(invalidCredentials)).rejects.toThrow('Incorrect password. Please try again.');
    });

    test('should throw error if username not found (404 status)', async () => {
      mock.onGet(`/users/getbyusername/${credentials.username}`).reply(404);

      await expect(authService.login(credentials)).rejects.toThrow('Username not found. Please check your username or register a new account.');
    });

    test('should throw generic error for other login failures', async () => {
      mock.onGet(`/users/getbyusername/${credentials.username}`).reply(500); // Simulate server error

      await expect(authService.login(credentials)).rejects.toThrow('Login failed. Please try again.');
    });
  });

  describe('changePassword', () => {
    const userId = 1;
    const oldPassword = 'oldpassword';
    const newPassword = 'newpassword';
    const mockUser = {
      id: userId,
      name: 'Test User',
      username: 'testuser',
      password_hash: btoa(oldPassword + 'salt_key_2024'), // Fixed: match the exact hash format
      preferred_timezone: 'CET',
    };

    test('should change password successfully', async () => {
      mock.onGet(`/users/${userId}`).reply(200, mockUser);
      mock.onPut(`/users/${userId}`).reply(200, { ...mockUser, password_hash: btoa(newPassword + 'salt_key_2024') });

      const result = await authService.changePassword(userId, oldPassword, newPassword);
      expect(result).toEqual({ success: true });
    });

    test('should throw error if current password is incorrect', async () => {
      mock.onGet(`/users/${userId}`).reply(200, mockUser);

      await expect(authService.changePassword(userId, 'wrongoldpassword', newPassword)).rejects.toThrow('Current password is incorrect');
    });

    test('should throw generic error for other password change failures', async () => {
      mock.onGet(`/users/${userId}`).reply(500); // Simulate server error on fetching user

      await expect(authService.changePassword(userId, oldPassword, newPassword)).rejects.toThrow('Password change failed. Please try again.');
    });
  });

  describe('getProfile', () => {
    const userId = 1;
    const mockProfile = {
      id: userId,
      name: 'Profile User',
      username: 'profileuser',
      preferred_timezone: 'GMT',
    };

    test('should fetch user profile successfully', async () => {
      mock.onGet(`/users/${userId}`).reply(200, mockProfile);

      const result = await authService.getProfile(userId);
      expect(result).toEqual(mockProfile);
    });

    test('should throw error if fetching profile fails', async () => {
      mock.onGet(`/users/${userId}`).reply(500);

      await expect(authService.getProfile(userId)).rejects.toThrow('Failed to fetch user profile');
    });
  });

  describe('updateProfile', () => {
    const userId = 1;
    const updatedUserData = {
      name: 'Updated Name',
      preferred_timezone: 'PST',
    };
    const mockUpdatedProfile = {
      id: userId,
      username: 'testuser',
      ...updatedUserData,
    };

    test('should update user profile successfully', async () => {
      mock.onPut(`/users/${userId}`).reply(200, mockUpdatedProfile);

      const result = await authService.updateProfile(userId, updatedUserData);
      expect(result).toEqual(mockUpdatedProfile);
    });

    test('should throw error if updating profile fails', async () => {
      mock.onPut(`/users/${userId}`).reply(500);

      await expect(authService.updateProfile(userId, updatedUserData)).rejects.toThrow('Failed to update profile');
    });
  });
});

describe('Timezone Service', () => {
  test('getTimezones should return a list of common timezones', () => {
    const timezones = timezoneService.getTimezones();
    expect(Array.isArray(timezones)).toBe(true);
    expect(timezones.length).toBeGreaterThan(0);
    expect(timezones).toContain('UTC');
    expect(timezones).toContain('CET');
  });
});