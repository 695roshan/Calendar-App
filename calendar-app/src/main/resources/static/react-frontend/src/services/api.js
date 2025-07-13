import axios from 'axios';

const API_BASE_URL = '/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Simple password hashing function (in production, use proper hashing)
const hashPassword = (password) => {
  // This is a simple hash for demo purposes
  // In production, use proper password hashing on the backend
  return btoa(password + 'salt_key_2024');
};

export const authService = {
  // Register a new user
  register: async (userData) => {
    try {
      const hashedPassword = hashPassword(userData.password);
      
      // Get the last user ID to set the new user ID
      const lastIdResponse = await api.get('/users/getlastuserid');
      const newId = lastIdResponse.data + 1;
      
      const userPayload = {
        id: newId,
        name: userData.name,
        username: userData.username,
        password_hash: hashedPassword,
        preferred_timezone: userData.timezone
      };
      
      await api.post('/users', userPayload);
      
      // Generate a simple token (in production, this should come from backend)
      const token = btoa(userData.username + ':' + Date.now());
      
      return {
        user: {
          id: newId,
          name: userData.name,
          username: userData.username,
          preferred_timezone: userData.timezone
        },
        token
      };
    } catch (error) {
      if (error.response?.status === 400) {
        throw new Error('User already exists');
      }
      throw new Error('Registration failed. Please try again.');
    }
  },

  // Login user
  login: async (credentials) => {
    try {
      // Get user by username first
      const userResponse = await api.get(`/users/getbyusername/${credentials.username}`);
      const user = userResponse.data;
      
      // For returning users, we don't validate password length/constraints
      // Just check if the password matches the stored hash
      const hashedPassword = hashPassword(credentials.password);
      
      // Simple password verification (in production, this should be done on backend)
      if (user.password_hash !== hashedPassword) {
        throw new Error('Incorrect password. Please try again.');
      }
      
      // Generate a simple token (in production, this should come from backend)
      const token = btoa(credentials.username + ':' + Date.now());
      
      return {
        user: {
          id: user.id,
          name: user.name,
          username: user.username,
          preferred_timezone: user.preferred_timezone
        },
        token
      };
    } catch (error) {
      if (error.response?.status === 404) {
        throw new Error('Username not found. Please check your username or register a new account.');
      }
      if (error.message === 'Incorrect password. Please try again.') {
        throw error; // Re-throw the specific password error
      }
      throw new Error('Login failed. Please try again.');
    }
  },

  // Change password
  changePassword: async (userId, oldPassword, newPassword) => {
    try {
      // Get current user data
      const userResponse = await api.get(`/users/${userId}`);
      const user = userResponse.data;
      
      // Verify old password
      const oldHashedPassword = hashPassword(oldPassword);
      if (user.password_hash !== oldHashedPassword) {
        throw new Error('Current password is incorrect');
      }
      
      // Update with new password
      const newHashedPassword = hashPassword(newPassword);
      const updatedUser = {
        ...user,
        password_hash: newHashedPassword
      };
      
      await api.put(`/users/${userId}`, updatedUser);
      
      return { success: true };
    } catch (error) {
      if (error.message === 'Current password is incorrect') {
        throw error;
      }
      throw new Error('Password change failed. Please try again.');
    }
  },

  // Get user profile
  getProfile: async (userId) => {
    try {
      const response = await api.get(`/users/${userId}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch user profile');
    }
  },

  // Update user profile
  updateProfile: async (userId, userData) => {
    try {
      const response = await api.put(`/users/${userId}`, userData);
      return response.data;
    } catch (error) {
      throw new Error('Failed to update profile');
    }
  }
};

export const eventService = {
  // Get all events
  getAllEvents: async () => {
    try {
      const response = await api.get('/events');
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch events');
    }
  },

  // Get event by ID
  getEventById: async (eventId) => {
    try {
      const response = await api.get(`/events/${eventId}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch event');
    }
  },

  // Create new event
  createEvent: async (eventData) => {
    try {
      const response = await api.post('/events', eventData);
      return response.data;
    } catch (error) {
      throw new Error('Failed to create event');
    }
  },

  // Update event
  updateEvent: async (eventId, eventData) => {
    try {
      console.log('Updating event with ID:', eventId);
      console.log('Event data being sent:', JSON.stringify(eventData, null, 2));
      console.log('Making PUT request to:', `/events/${eventId}`);
      
      const response = await api.put(`/events/${eventId}`, eventData);
      console.log('Update successful:', response);
      return response.data;
    } catch (error) {
      console.error('Full error object:', error);
      console.error('Error message:', error.message);
      console.error('Error response:', error.response);
      console.error('Error request:', error.request);
      console.error('Error config:', error.config);
      
      if (error.response) {
        // Server responded with error status
        console.error('Response status:', error.response.status);
        console.error('Response data:', error.response.data);
        console.error('Response headers:', error.response.headers);
      } else if (error.request) {
        // Request was made but no response received
        console.error('No response received:', error.request);
      } else {
        // Something else happened
        console.error('Request setup error:', error.message);
      }
      
      throw new Error(`Failed to update event: ${error.message}`);
    }
  },

  // Delete event
  deleteEvent: async (eventId) => {
    try {
      await api.delete(`/events/${eventId}`);
      return { success: true };
    } catch (error) {
      throw new Error('Failed to delete event');
    }
  },

  // Get last event ID
  getLastEventId: async () => {
    try {
      const response = await api.get('/events/getlasteventid');
      return response.data;
    } catch (error) {
      return 0; // Default to 0 if no events exist
    }
  },

  // Get events by tag
  getEventsByTag: async (tag) => {
    try {
      const response = await api.get(`/events/getbytag/${tag}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch events by tag');
    }
  },

  // Get events by title
  getEventsByTitle: async (title) => {
    try {
      const response = await api.get(`/events/getbytitle/${encodeURIComponent(title)}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch events by title');
    }
  },

  // Get events by recurrence
  getEventsByRecurrence: async (recurrence) => {
    try {
      const response = await api.get(`/events/getbyrecurrence/${recurrence}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch events by recurrence');
    }
  }
};

export const timezoneService = {
  // Get list of common timezones
  getTimezones: () => {
    return [
      'UTC',
      'EST', // Eastern Standard Time
      'CST', // Central Standard Time
      'MST', // Mountain Standard Time
      'PST', // Pacific Standard Time
      'GMT', // Greenwich Mean Time
      'CET', // Central European Time
      'JST', // Japan Standard Time
      'AEST', // Australian Eastern Standard Time
      'IST', // India Standard Time
    ];
  }
};

export default api;
