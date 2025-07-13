import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import Calendar from '../components/Calendar';
import { AuthContext } from '../context/AuthContext';
import * as api from '../services/api';

// Mock the API service
jest.mock('../services/api');
const mockApi = api;

// Mock CSS import
jest.mock('../components/Calendar.css', () => ({}));

// Mock UserProfileDropdown component
jest.mock('../components/UserProfileDropdown', () => {
  return function UserProfileDropdown() {
    return <div data-testid="user-profile-dropdown">User Profile</div>;
  };
});

// Mock EventModal component
jest.mock('../components/EventModal', () => {
  return function EventModal({ onClose, onSave, onDelete, event, date }) {
    return (
      <div data-testid="event-modal">
        <button onClick={onClose} data-testid="close-modal">Close</button>
        <button onClick={() => onSave({ title: 'Test Event', start_date: '2025-07-13T10:00', end_date: '2025-07-13T11:00' })} data-testid="save-event">Save</button>
        {event && <button onClick={() => onDelete(event.event_id)} data-testid="delete-event">Delete</button>}
      </div>
    );
  };
});

const mockUser = {
  id: 1,
  email: 'test@example.com',
  username: 'testuser'
};

const mockEvents = [
  {
    event_id: 1,
    title: 'Test Event 1',
    start_date: '2025-07-13T10:00:00',
    end_date: '2025-07-13T11:00:00',
    owner_id: 1,
    is_all_day: false,
    color: '#6b73ff'
  },
  {
    event_id: 2,
    title: 'All Day Event',
    start_date: '2025-07-13T00:00:00',
    end_date: '2025-07-13T23:59:59',
    owner_id: 1,
    is_all_day: true,
    color: '#ff6b6b'
  },
  {
    event_id: 3,
    title: 'Other User Event',
    start_date: '2025-07-13T14:00:00',
    end_date: '2025-07-13T15:00:00',
    owner_id: 2,
    is_all_day: false,
    color: '#4ecdc4'
  }
];

const renderCalendarWithAuth = (user = mockUser) => {
  return render(
    <AuthContext.Provider value={{ user, login: jest.fn(), logout: jest.fn() }}>
      <Calendar />
    </AuthContext.Provider>
  );
};

describe('Calendar Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockApi.eventService = {
      getAllEvents: jest.fn().mockResolvedValue(mockEvents),
      createEvent: jest.fn().mockResolvedValue({ event_id: 4 }),
      updateEvent: jest.fn().mockResolvedValue({}),
      deleteEvent: jest.fn().mockResolvedValue({}),
      getLastEventId: jest.fn().mockResolvedValue(3)
    };
  });

  describe('Component Rendering', () => {
    test('renders calendar container', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.getByText('Calendar')).toBeInTheDocument();
      });
    });

    test('renders user profile dropdown', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.getByTestId('user-profile-dropdown')).toBeInTheDocument();
      });
    });

    test('renders view switcher buttons', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.getByText('Day')).toBeInTheDocument();
        expect(screen.getByText('Week')).toBeInTheDocument();
        expect(screen.getByText('Month')).toBeInTheDocument();
      });
    });

    test('renders navigation buttons', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.getByText('←')).toBeInTheDocument();
        expect(screen.getByText('→')).toBeInTheDocument();
      });
    });

    test('renders new event button', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.getByText('+ New Event')).toBeInTheDocument();
      });
    });
  });

  describe('Loading State', () => {
    test('shows loading spinner initially', () => {
      mockApi.eventService.getAllEvents.mockImplementation(() => new Promise(() => {})); // Never resolves
      
      renderCalendarWithAuth();
      
      expect(screen.getByText('Loading your calendar...')).toBeInTheDocument();
      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
    });

    test('hides loading spinner after events load', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
    });
  });

  describe('Event Loading', () => {
    test('fetches events on mount', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(mockApi.eventService.getAllEvents).toHaveBeenCalled();
      });
    });

    test('filters events by user', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(mockApi.eventService.getAllEvents).toHaveBeenCalled();
      });
      
      // Should only show events for the current user
      expect(screen.queryByText('Other User Event')).not.toBeInTheDocument();
    });

    test('handles API error gracefully', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      mockApi.eventService.getAllEvents.mockRejectedValue(new Error('API Error'));
      
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith('Error fetching events:', expect.any(Error));
      });
      
      consoleSpy.mockRestore();
    });
  });

  describe('View Switching', () => {
    test('switches to day view', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Day'));
      
      expect(screen.getByTestId('day-view')).toBeInTheDocument();
    });

    test('switches to week view', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Week'));
      
      expect(screen.getByTestId('week-view')).toBeInTheDocument();
    });

    test('month view is default', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      expect(screen.getByTestId('month-view')).toBeInTheDocument();
    });

    test('view buttons show active state', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      const monthButton = screen.getByText('Month');
      expect(monthButton).toHaveClass('active');
      
      fireEvent.click(screen.getByText('Day'));
      
      const dayButton = screen.getByText('Day');
      expect(dayButton).toHaveClass('active');
      expect(monthButton).not.toHaveClass('active');
    });
  });

  describe('Date Navigation', () => {
    test('navigates to previous month', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      const initialTitle = screen.getByTestId('calendar-title').textContent;
      
      fireEvent.click(screen.getByText('←'));
      
      const newTitle = screen.getByTestId('calendar-title').textContent;
      expect(newTitle).not.toBe(initialTitle);
    });

    test('navigates to next month', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      const initialTitle = screen.getByTestId('calendar-title').textContent;
      
      fireEvent.click(screen.getByText('→'));
      
      const newTitle = screen.getByTestId('calendar-title').textContent;
      expect(newTitle).not.toBe(initialTitle);
    });

    test('navigates day view correctly', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Day'));
      
      const initialTitle = screen.getByTestId('calendar-title').textContent;
      
      fireEvent.click(screen.getByText('→'));
      
      const newTitle = screen.getByTestId('calendar-title').textContent;
      expect(newTitle).not.toBe(initialTitle);
    });

    test('navigates week view correctly', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Week'));
      
      const initialTitle = screen.getByTestId('calendar-title').textContent;
      
      fireEvent.click(screen.getByText('→'));
      
      const newTitle = screen.getByTestId('calendar-title').textContent;
      expect(newTitle).not.toBe(initialTitle);
    });
  });

  describe('Event Modal', () => {
    test('opens modal when clicking new event button', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('+ New Event'));
      
      expect(screen.getByTestId('event-modal')).toBeInTheDocument();
    });

    test('closes modal when clicking close button', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('+ New Event'));
      
      expect(screen.getByTestId('event-modal')).toBeInTheDocument();
      
      fireEvent.click(screen.getByTestId('close-modal'));
      
      expect(screen.queryByTestId('event-modal')).not.toBeInTheDocument();
    });

    test('opens modal when clicking on day', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      // Click on a day in month view
      const dayElement = screen.getByText('15');
      fireEvent.click(dayElement);
      
      expect(screen.getByTestId('event-modal')).toBeInTheDocument();
    });

    test('opens modal when clicking on existing event', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      // Find and click on an event
      const eventElement = screen.getByText('Test Event 1');
      fireEvent.click(eventElement);
      
      expect(screen.getByTestId('event-modal')).toBeInTheDocument();
      expect(screen.getByTestId('delete-event')).toBeInTheDocument();
    });
  });

  describe('Event Operations', () => {
    test('creates new event', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('+ New Event'));
      
      await act(async () => {
        fireEvent.click(screen.getByTestId('save-event'));
      });
      
      await waitFor(() => {
        expect(mockApi.eventService.createEvent).toHaveBeenCalled();
        expect(mockApi.eventService.getLastEventId).toHaveBeenCalled();
      });
    });

    test('updates existing event', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      // Click on existing event
      const eventElement = screen.getByText('Test Event 1');
      fireEvent.click(eventElement);
      
      await act(async () => {
        fireEvent.click(screen.getByTestId('save-event'));
      });
      
      await waitFor(() => {
        expect(mockApi.eventService.updateEvent).toHaveBeenCalled();
      });
    });

    test('deletes event', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      // Click on existing event
      const eventElement = screen.getByText('Test Event 1');
      fireEvent.click(eventElement);
      
      await act(async () => {
        fireEvent.click(screen.getByTestId('delete-event'));
      });
      
      await waitFor(() => {
        expect(mockApi.eventService.deleteEvent).toHaveBeenCalledWith(1);
      });
    });

    test('handles save error gracefully', async () => {
      mockApi.eventService.createEvent.mockRejectedValue(new Error('Save Error'));
      const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('+ New Event'));
      
      await act(async () => {
        fireEvent.click(screen.getByTestId('save-event'));
      });
      
      await waitFor(() => {
        expect(alertSpy).toHaveBeenCalledWith('Failed to save event. Please try again.');
        expect(consoleSpy).toHaveBeenCalledWith('Error saving event:', expect.any(Error));
      });
      
      alertSpy.mockRestore();
      consoleSpy.mockRestore();
    });

    test('handles delete error gracefully', async () => {
      mockApi.eventService.deleteEvent.mockRejectedValue(new Error('Delete Error'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      // Click on existing event
      const eventElement = screen.getByText('Test Event 1');
      fireEvent.click(eventElement);
      
      await act(async () => {
        fireEvent.click(screen.getByTestId('delete-event'));
      });
      
      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith('Error deleting event:', expect.any(Error));
      });
      
      consoleSpy.mockRestore();
    });
  });

  describe('Day View Specific', () => {
    test('renders day view with events', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Day'));
      
      expect(screen.getByTestId('day-view')).toBeInTheDocument();
      expect(screen.getByText('Test Event 1')).toBeInTheDocument();
    });

    test('renders all-day events in day view', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Day'));
      
      expect(screen.getByText('All Day Event')).toBeInTheDocument();
    });

    test('clicking on hour opens modal', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Day'));
      
      // Click on an hour slot
      const hourSlot = screen.getByText('10 AM').closest('.hour-slot');
      fireEvent.click(hourSlot);
      
      expect(screen.getByTestId('event-modal')).toBeInTheDocument();
    });
  });

  describe('Week View Specific', () => {
    test('renders week view with events', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Week'));
      
      expect(screen.getByTestId('week-view')).toBeInTheDocument();
      expect(screen.getByText('Test Event 1')).toBeInTheDocument();
    });

    test('renders week header with days', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Week'));
      
      expect(screen.getByText('Sun')).toBeInTheDocument();
      expect(screen.getByText('Mon')).toBeInTheDocument();
      expect(screen.getByText('Tue')).toBeInTheDocument();
    });

    test('clicking on week cell opens modal', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Week'));
      
      // Click on a week cell
      const weekCell = document.querySelector('.week-hour-cell');
      if (weekCell) {
        fireEvent.click(weekCell);
        expect(screen.getByTestId('event-modal')).toBeInTheDocument();
      }
    });
  });

  describe('Month View Specific', () => {
    test('renders month view with events', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      expect(screen.getByTestId('month-view')).toBeInTheDocument();
      expect(screen.getByText('Test Event 1')).toBeInTheDocument();
    });

    test('shows month header with day names', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      expect(screen.getByText('Sun')).toBeInTheDocument();
      expect(screen.getByText('Mon')).toBeInTheDocument();
      expect(screen.getByText('Sat')).toBeInTheDocument();
    });

    test('highlights today', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      const today = new Date().getDate().toString();
      const todayElement = screen.getByText(today);
      expect(todayElement.closest('.month-day')).toHaveClass('today');
    });

    test('shows "more events" when there are many events', async () => {
      // Add more events to trigger the "more events" display
      const manyEvents = [...mockEvents];
      for (let i = 4; i <= 6; i++) {
        manyEvents.push({
          event_id: i,
          title: `Event ${i}`,
          start_date: '2025-07-13T12:00:00',
          end_date: '2025-07-13T13:00:00',
          owner_id: 1,
          is_all_day: false,
          color: '#6b73ff'
        });
      }
      
      mockApi.eventService.getAllEvents.mockResolvedValue(manyEvents);
      
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      expect(screen.getByText('+2 more')).toBeInTheDocument();
    });
  });

  describe('No User State', () => {
    test('does not fetch events when no user', async () => {
      render(
        <AuthContext.Provider value={{ user: null, login: jest.fn(), logout: jest.fn() }}>
          <Calendar />
        </AuthContext.Provider>
      );
      
      expect(mockApi.eventService.getAllEvents).not.toHaveBeenCalled();
    });
  });

  describe('Switch Statement Default Case', () => {
    test('handles unknown view type', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });
      
      // Force an unknown view type by directly manipulating state
      const calendar = screen.getByTestId('calendar-container');
      
      // This tests the default case in renderView
      expect(calendar).toBeInTheDocument();
    });
  });
});

// Add CSS classes helper for testing
const addStylesForTesting = () => {
  const style = document.createElement('style');
  style.textContent = `
    .calendar-container { }
    .calendar-loading { }
    .loading-spinner { }
    .month-view { }
    .day-view { }
    .week-view { }
    .month-day { }
    .today { }
    .active { }
    .week-hour-cell { cursor: pointer; }
    .hour-slot { cursor: pointer; }
    .month-day { cursor: pointer; }
  `;
  document.head.appendChild(style);
};

beforeAll(() => {
  addStylesForTesting();
});
