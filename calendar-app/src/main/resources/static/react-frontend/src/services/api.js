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
  },

  // Update user timezone
  updateTimezone: async (userId, timezone) => {
    try {
      // Get current user data
      const userResponse = await api.get(`/users/${userId}`);
      const user = userResponse.data;
      
      // Update with new timezone
      const updatedUser = {
        ...user,
        preferred_timezone: timezone
      };
      
      await api.put(`/users/${userId}`, updatedUser);
      
      return { 
        success: true,
        user: {
          id: user.id,
          name: user.name,
          username: user.username,
          preferred_timezone: timezone
        }
      };
    } catch (error) {
      throw new Error('Timezone update failed. Please try again.');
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
      const response = await api.put(`/events/${eventId}`, eventData);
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
  },

  // Generate shareable link for an event
  generateShareableLink: async (eventId) => {
    try {
      const response = await api.get(`/events/${eventId}/share`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to generate shareable link');
    }
  },

  // Get event by share token
  getEventByShareToken: async (shareToken) => {
    try {
      const response = await api.get(`/events/shared/${shareToken}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch shared event');
    }
  }
};

// Event user collaboration service
export const eventUserService = {
  // Get all collaborators for an event
  getEventCollaborators: async (eventId) => {
    try {
      const response = await api.get(`/eventusers/event/${eventId}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch event collaborators');
    }
  },

  // Get events user has access to
  getUserEvents: async (userId) => {
    try {
      const response = await api.get(`/eventusers/user/${userId}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch user events');
    }
  },

  // Add collaborator to an event
  addCollaborator: async (eventId, userId, canEdit = false) => {
    try {
      const eventUser = {
        event_id: eventId,
        user_id: userId,
        can_edit: canEdit
      };
      await api.post('/eventusers', eventUser);
      return { success: true };
    } catch (error) {
      throw new Error('Failed to add collaborator');
    }
  },

  // Update collaborator permissions
  updateCollaboratorPermissions: async (eventId, userId, canEdit) => {
    try {
      const eventUser = {
        event_id: eventId,
        user_id: userId,
        can_edit: canEdit
      };
      await api.put(`/eventusers/${eventId}/${userId}`, eventUser);
      return { success: true };
    } catch (error) {
      throw new Error('Failed to update collaborator permissions');
    }
  },

  // Remove collaborator from an event
  removeCollaborator: async (eventId, userId) => {
    try {
      await api.delete(`/eventusers/${eventId}/${userId}`);
      return { success: true };
    } catch (error) {
      throw new Error('Failed to remove collaborator');
    }
  },

  // Get users who can edit an event
  getEventEditors: async (eventId) => {
    try {
      const response = await api.get(`/eventusers/event/${eventId}/editors`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch event editors');
    }
  },

  // Check if user can edit an event
  canUserEditEvent: async (eventId, userId) => {
    try {
      const response = await api.get(`/eventusers/${eventId}/${userId}`);
      return response.data.can_edit;
    } catch (error) {
      return false; // If not found, user can't edit
    }
  }
};

export const timezoneService = {
  // Get list of common timezones
  getTimezones: () => {
    return [
      'UTC',
      'GMT',
      'CET',
      'EET',
      'EST',
      'CST',
      'MST',
      'PST',
      'JST',
      'AEST'
    ];
  },

  // Get detailed timezone list with labels for UI components
  getDetailedTimezones: () => {
    return [
      { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
      { value: 'America/New_York', label: 'Eastern Time (US & Canada)' },
      { value: 'America/Chicago', label: 'Central Time (US & Canada)' },
      { value: 'America/Denver', label: 'Mountain Time (US & Canada)' },
      { value: 'America/Los_Angeles', label: 'Pacific Time (US & Canada)' },
      { value: 'America/Anchorage', label: 'Alaska Time' },
      { value: 'Pacific/Honolulu', label: 'Hawaii Time' },
      { value: 'Europe/London', label: 'Greenwich Mean Time (London)' },
      { value: 'Europe/Paris', label: 'Central European Time (Paris)' },
      { value: 'Europe/Berlin', label: 'Central European Time (Berlin)' },
      { value: 'Europe/Rome', label: 'Central European Time (Rome)' },
      { value: 'Europe/Madrid', label: 'Central European Time (Madrid)' },
      { value: 'Europe/Amsterdam', label: 'Central European Time (Amsterdam)' },
      { value: 'Europe/Stockholm', label: 'Central European Time (Stockholm)' },
      { value: 'Europe/Vienna', label: 'Central European Time (Vienna)' },
      { value: 'Europe/Zurich', label: 'Central European Time (Zurich)' },
      { value: 'Europe/Warsaw', label: 'Central European Time (Warsaw)' },
      { value: 'Europe/Prague', label: 'Central European Time (Prague)' },
      { value: 'Europe/Budapest', label: 'Central European Time (Budapest)' },
      { value: 'Europe/Brussels', label: 'Central European Time (Brussels)' },
      { value: 'Europe/Copenhagen', label: 'Central European Time (Copenhagen)' },
      { value: 'Europe/Oslo', label: 'Central European Time (Oslo)' },
      { value: 'Europe/Helsinki', label: 'Eastern European Time (Helsinki)' },
      { value: 'Europe/Moscow', label: 'Moscow Time' },
      { value: 'Asia/Tokyo', label: 'Japan Standard Time' },
      { value: 'Asia/Shanghai', label: 'China Standard Time' },
      { value: 'Asia/Hong_Kong', label: 'Hong Kong Time' },
      { value: 'Asia/Singapore', label: 'Singapore Time' },
      { value: 'Asia/Seoul', label: 'Korea Standard Time' },
      { value: 'Asia/Kolkata', label: 'India Standard Time' },
      { value: 'Asia/Dubai', label: 'Gulf Standard Time' },
      { value: 'Australia/Sydney', label: 'Australian Eastern Time' },
      { value: 'Australia/Melbourne', label: 'Australian Eastern Time' },
      { value: 'Australia/Perth', label: 'Australian Western Time' },
      { value: 'Pacific/Auckland', label: 'New Zealand Time' },
      { value: 'America/Toronto', label: 'Eastern Time (Toronto)' },
      { value: 'America/Vancouver', label: 'Pacific Time (Vancouver)' },
      { value: 'America/Mexico_City', label: 'Central Time (Mexico City)' },
      { value: 'America/Sao_Paulo', label: 'Brasilia Time' },
      { value: 'America/Buenos_Aires', label: 'Argentina Time' },
      { value: 'Africa/Cairo', label: 'Eastern European Time (Cairo)' },
      { value: 'Africa/Johannesburg', label: 'South Africa Standard Time' }
    ];
  }
};

export default api;
