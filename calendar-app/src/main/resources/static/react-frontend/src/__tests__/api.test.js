import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { authService, eventService, timezoneService } from '../services/api';
import api from '../services/api';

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

      mock.onGet('/test-protected-route').reply(200, { message: 'Success' });

      await api.get('/test-protected-route');

      const requestHistory = mock.history.get;
      expect(requestHistory.length).toBe(1);
      expect(requestHistory[0].headers.Authorization).toBe(`Bearer ${testToken}`);
    });

    test('should not add Authorization header if no token exists in localStorage', async () => {
      localStorage.clear();

      mock.onGet('/test-public-route').reply(200, { message: 'Success' });

      await api.get('/test-public-route');

      const requestHistory = mock.history.get;
      expect(requestHistory.length).toBe(1);
      expect(requestHistory[0].headers.Authorization).toBeUndefined();
    });

    test('should handle request interceptor error', async () => {
      // Mock the interceptor to throw an error
      const originalInterceptor = api.interceptors.request.handlers[0];
      api.interceptors.request.handlers[0] = {
        fulfilled: () => {
          throw new Error('Interceptor error');
        },
        rejected: originalInterceptor.rejected
      };

      mock.onGet('/test-error-route').reply(200);

      await expect(api.get('/test-error-route')).rejects.toThrow('Interceptor error');

      // Restore the original interceptor
      api.interceptors.request.handlers[0] = originalInterceptor;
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

describe('Event Service', () => {
  afterEach(() => {
    mock.reset();
  });

  describe('getAllEvents', () => {
    test('should fetch all events successfully', async () => {
      const mockEvents = [
        { id: 1, title: 'Event 1', start_date: '2025-07-13T10:00:00' },
        { id: 2, title: 'Event 2', start_date: '2025-07-14T15:00:00' }
      ];

      mock.onGet('/events').reply(200, mockEvents);

      const result = await eventService.getAllEvents();

      expect(result).toEqual(mockEvents);
      expect(mock.history.get.length).toBe(1);
    });

    test('should throw error when fetching events fails', async () => {
      mock.onGet('/events').reply(500);

      await expect(eventService.getAllEvents()).rejects.toThrow('Failed to fetch events');
    });
  });

  describe('getEventById', () => {
    test('should fetch event by ID successfully', async () => {
      const eventId = 1;
      const mockEvent = { id: eventId, title: 'Test Event', start_date: '2025-07-13T10:00:00' };

      mock.onGet(`/events/${eventId}`).reply(200, mockEvent);

      const result = await eventService.getEventById(eventId);

      expect(result).toEqual(mockEvent);
      expect(mock.history.get.length).toBe(1);
    });

    test('should throw error when fetching event by ID fails', async () => {
      const eventId = 999;
      mock.onGet(`/events/${eventId}`).reply(404);

      await expect(eventService.getEventById(eventId)).rejects.toThrow('Failed to fetch event');
    });
  });

  describe('createEvent', () => {
    test('should create event successfully', async () => {
      const eventData = {
        title: 'New Event',
        start_date: '2025-07-13T10:00:00',
        end_date: '2025-07-13T11:00:00',
        description: 'Test event'
      };
      const mockCreatedEvent = { id: 1, ...eventData };

      mock.onPost('/events').reply(201, mockCreatedEvent);

      const result = await eventService.createEvent(eventData);

      expect(result).toEqual(mockCreatedEvent);
      expect(mock.history.post.length).toBe(1);
      expect(JSON.parse(mock.history.post[0].data)).toEqual(eventData);
    });

    test('should throw error when creating event fails', async () => {
      const eventData = { title: 'New Event' };
      mock.onPost('/events').reply(400);

      await expect(eventService.createEvent(eventData)).rejects.toThrow('Failed to create event');
    });
  });

  describe('updateEvent', () => {
    test('should update event successfully', async () => {
      const eventId = 1;
      const eventData = {
        title: 'Updated Event',
        start_date: '2025-07-13T10:00:00',
        end_date: '2025-07-13T11:00:00'
      };
      const mockUpdatedEvent = { id: eventId, ...eventData };

      mock.onPut(`/events/${eventId}`).reply(200, mockUpdatedEvent);

      const result = await eventService.updateEvent(eventId, eventData);

      expect(result).toEqual(mockUpdatedEvent);
      expect(mock.history.put.length).toBe(1);
      expect(JSON.parse(mock.history.put[0].data)).toEqual(eventData);
    });

    test('should throw error when updating event fails', async () => {
      const eventId = 1;
      const eventData = { title: 'Updated Event' };
      mock.onPut(`/events/${eventId}`).reply(500);

      await expect(eventService.updateEvent(eventId, eventData)).rejects.toThrow('Failed to update event');
    });
  });

  describe('deleteEvent', () => {
    test('should delete event successfully', async () => {
      const eventId = 1;

      mock.onDelete(`/events/${eventId}`).reply(200);

      const result = await eventService.deleteEvent(eventId);

      expect(result).toEqual({ success: true });
      expect(mock.history.delete.length).toBe(1);
    });

    test('should throw error when deleting event fails', async () => {
      const eventId = 1;
      mock.onDelete(`/events/${eventId}`).reply(404);

      await expect(eventService.deleteEvent(eventId)).rejects.toThrow('Failed to delete event');
    });
  });

  describe('getLastEventId', () => {
    test('should fetch last event ID successfully', async () => {
      const lastId = 5;

      mock.onGet('/events/getlasteventid').reply(200, lastId);

      const result = await eventService.getLastEventId();

      expect(result).toBe(lastId);
      expect(mock.history.get.length).toBe(1);
    });

    test('should return 0 when fetching last event ID fails', async () => {
      mock.onGet('/events/getlasteventid').reply(500);

      const result = await eventService.getLastEventId();

      expect(result).toBe(0);
    });
  });

  describe('getEventsByTag', () => {
    test('should fetch events by tag successfully', async () => {
      const tag = 'work';
      const mockEvents = [
        { id: 1, title: 'Work Event 1', tag: 'work' },
        { id: 2, title: 'Work Event 2', tag: 'work' }
      ];

      mock.onGet(`/events/getbytag/${tag}`).reply(200, mockEvents);

      const result = await eventService.getEventsByTag(tag);

      expect(result).toEqual(mockEvents);
      expect(mock.history.get.length).toBe(1);
    });

    test('should throw error when fetching events by tag fails', async () => {
      const tag = 'nonexistent';
      mock.onGet(`/events/getbytag/${tag}`).reply(500);

      await expect(eventService.getEventsByTag(tag)).rejects.toThrow('Failed to fetch events by tag');
    });
  });

  describe('getEventsByTitle', () => {
    test('should fetch events by title successfully', async () => {
      const title = 'Meeting';
      const encodedTitle = encodeURIComponent(title);
      const mockEvents = [
        { id: 1, title: 'Team Meeting', description: 'Weekly team sync' }
      ];

      mock.onGet(`/events/getbytitle/${encodedTitle}`).reply(200, mockEvents);

      const result = await eventService.getEventsByTitle(title);

      expect(result).toEqual(mockEvents);
      expect(mock.history.get.length).toBe(1);
    });

    test('should handle special characters in title', async () => {
      const title = 'Meeting & Review';
      const encodedTitle = encodeURIComponent(title);
      const mockEvents = [{ id: 1, title: title }];

      mock.onGet(`/events/getbytitle/${encodedTitle}`).reply(200, mockEvents);

      const result = await eventService.getEventsByTitle(title);

      expect(result).toEqual(mockEvents);
    });

    test('should throw error when fetching events by title fails', async () => {
      const title = 'Nonexistent';
      const encodedTitle = encodeURIComponent(title);
      mock.onGet(`/events/getbytitle/${encodedTitle}`).reply(500);

      await expect(eventService.getEventsByTitle(title)).rejects.toThrow('Failed to fetch events by title');
    });
  });

  describe('getEventsByRecurrence', () => {
    test('should fetch events by recurrence successfully', async () => {
      const recurrence = 'WEEKLY';
      const mockEvents = [
        { id: 1, title: 'Weekly Meeting', repeat: 'WEEKLY' },
        { id: 2, title: 'Weekly Review', repeat: 'WEEKLY' }
      ];

      mock.onGet(`/events/getbyrecurrence/${recurrence}`).reply(200, mockEvents);

      const result = await eventService.getEventsByRecurrence(recurrence);

      expect(result).toEqual(mockEvents);
      expect(mock.history.get.length).toBe(1);
    });

    test('should throw error when fetching events by recurrence fails', async () => {
      const recurrence = 'DAILY';
      mock.onGet(`/events/getbyrecurrence/${recurrence}`).reply(404);

      await expect(eventService.getEventsByRecurrence(recurrence)).rejects.toThrow('Failed to fetch events by recurrence');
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
    expect(timezones).toContain('EST');
    expect(timezones).toContain('PST');
    expect(timezones).toContain('GMT');
    expect(timezones.length).toBe(10);
  });
});