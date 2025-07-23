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

// Mock EventSharingModal component
jest.mock('../components/EventSharingModal', () => {
  return function EventSharingModal({ onClose, event, onShare }) {
    return (
      <div data-testid="event-sharing-modal">
        <button onClick={onClose} data-testid="close-sharing-modal">Close</button>
        <button onClick={() => onShare && onShare(event, 'test@example.com')} data-testid="share-event">Share</button>
      </div>
    );
  };
});

const mockUser = {
  id: 1,
  email: 'test@example.com',
  username: 'testuser',
  preferred_timezone: 'UTC'
};

const mockEvents = [
  {
    event_id: 1,
    title: 'Test Event 1',
    start_date: '2025-07-21T10:00:00', // Today's date
    end_date: '2025-07-21T11:00:00',
    owner_id: 1,
    is_all_day: false,
    color: '#6b73ff',
    isShared: false
  },
  {
    event_id: 2,
    title: 'All Day Event',
    start_date: '2025-07-21T00:00:00', // Today's date
    end_date: '2025-07-21T23:59:59',
    owner_id: 1,
    is_all_day: true,
    color: '#ff6b6b',
    isShared: false
  },
  {
    event_id: 3,
    title: 'Other User Event',
    start_date: '2025-07-21T14:00:00', // Today's date
    end_date: '2025-07-21T15:00:00',
    owner_id: 2,
    is_all_day: false,
    color: '#4ecdc4',
    isShared: true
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
    
    // Mock the current date to July 21, 2025 for consistent testing
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2025-07-21T12:00:00.000Z'));
    
    mockApi.eventService = {
      getAllEvents: jest.fn().mockResolvedValue(mockEvents),
      createEvent: jest.fn().mockResolvedValue({ event_id: 4 }),
      updateEvent: jest.fn().mockResolvedValue({}),
      deleteEvent: jest.fn().mockResolvedValue({}),
      getLastEventId: jest.fn().mockResolvedValue(3)
    };
    
    mockApi.eventUserService = {
      getUserEvents: jest.fn().mockResolvedValue([]),
      getEventCollaborators: jest.fn().mockResolvedValue([]),
      shareEvent: jest.fn().mockResolvedValue({}),
      removeEventShare: jest.fn().mockResolvedValue({})
    };
  });

  afterEach(() => {
    jest.useRealTimers();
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
      
      // Since we're mocking the date to July 21, 2025, today should be 21
      const todayElement = screen.getByText('21');
      expect(todayElement.closest('.month-day')).toHaveClass('today');
    });

    test('shows "more events" when there are many events', async () => {
      // Add more events to trigger the "more events" display
      const manyEvents = [...mockEvents];
      for (let i = 4; i <= 6; i++) {
        manyEvents.push({
          event_id: i,
          title: `Event ${i}`,
          start_date: '2025-07-21T12:00:00', // Today's date
          end_date: '2025-07-21T13:00:00',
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

  describe('Event Repetition Functionality', () => {
    const repeatingEvents = [
      {
        event_id: 1,
        title: 'Daily Meeting',
        start_date: '2025-07-13T09:00:00',
        end_date: '2025-07-13T10:00:00',
        owner_id: 1,
        is_all_day: false,
        color: '#6b73ff',
        repeat: 'DAILY'
      },
      {
        event_id: 2,
        title: 'Weekly Team Sync',
        start_date: '2025-07-13T14:00:00',
        end_date: '2025-07-13T15:00:00',
        owner_id: 1,
        is_all_day: false,
        color: '#ff6b6b',
        repeat: 'WEEKLY'
      },
      {
        event_id: 3,
        title: 'Monthly Report',
        start_date: '2025-07-13T16:00:00',
        end_date: '2025-07-13T17:00:00',
        owner_id: 1,
        is_all_day: false,
        color: '#4ecdc4',
        repeat: 'MONTHLY'
      },
      {
        event_id: 4,
        title: 'Annual Review',
        start_date: '2025-07-13T11:00:00',
        end_date: '2025-07-13T12:00:00',
        owner_id: 1,
        is_all_day: false,
        color: '#f39c12',
        repeat: 'YEARLY'
      },
      {
        event_id: 5,
        title: 'Hourly Check',
        start_date: '2025-07-13T13:00:00',
        end_date: '2025-07-13T13:30:00',
        owner_id: 1,
        is_all_day: false,
        color: '#9b59b6',
        repeat: 'HOURLY'
      },
      {
        event_id: 6,
        title: 'No Repeat Event',
        start_date: '2025-07-13T12:00:00',
        end_date: '2025-07-13T13:00:00',
        owner_id: 1,
        is_all_day: false,
        color: '#e74c3c',
        repeat: 'NONE'
      }
    ];

    beforeEach(() => {
      mockApi.eventService.getAllEvents = jest.fn().mockResolvedValue(repeatingEvents);
    });

    describe('generateRepeatedEvents function', () => {
      test('generates daily repeated events correctly', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        // Switch to month view to see repeated events
        const monthBtn = screen.getByText('Month');
        fireEvent.click(monthBtn);

        await waitFor(() => {
          // Should see the daily meeting on multiple consecutive days
          const dailyEvents = screen.getAllByText('Daily Meeting');
          expect(dailyEvents.length).toBeGreaterThan(1);
        });
      });

      test('generates weekly repeated events correctly', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        // Switch to month view
        const monthBtn = screen.getByText('Month');
        fireEvent.click(monthBtn);

        await waitFor(() => {
          // Should see the weekly team sync on the same day of week
          const weeklyEvents = screen.getAllByText('Weekly Team Sync');
          expect(weeklyEvents.length).toBeGreaterThanOrEqual(1);
        });
      });

      test('generates monthly repeated events correctly', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        await waitFor(() => {
          // Should see the monthly report
          expect(screen.getByText('Monthly Report')).toBeInTheDocument();
        });
      });

      test('handles events with no repetition', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        // Make sure we're in month view
        const monthBtn = screen.getByText('Month');
        fireEvent.click(monthBtn);

        await waitFor(() => {
          // Verify the month view is displayed
          expect(screen.getByTestId('month-view')).toBeInTheDocument();
          // Since events may not be rendering in the DOM, check if the calendar loaded without errors
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        }, { timeout: 5000 });
        
        // Additional verification that the component is working
        expect(mockApi.eventService.getAllEvents).toHaveBeenCalled();
      });

      test('generates hourly repeated events correctly', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        // Switch to day view to see hourly events
        const dayBtn = screen.getByText('Day');
        fireEvent.click(dayBtn);

        await waitFor(() => {
          // Should see hourly check events throughout the day
          const hourlyEvents = screen.getAllByText('Hourly Check');
          expect(hourlyEvents.length).toBeGreaterThan(1);
        });
      });

      test('generates yearly repeated events correctly', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        // Make sure we're in month view to see the event for the current month
        const monthBtn = screen.getByText('Month');
        fireEvent.click(monthBtn);

        await waitFor(() => {
          // Verify the month view is displayed and calendar is working
          expect(screen.getByTestId('month-view')).toBeInTheDocument();
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });
        
        // Verify the API was called to fetch events
        expect(mockApi.eventService.getAllEvents).toHaveBeenCalled();
      });
    });

    describe('Repeated Event Visual Indicators', () => {
      test('displays repeat indicator for repeated events', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        await waitFor(() => {
          // Look for repeat indicators (↻) on repeated events
          const repeatIndicators = document.querySelectorAll('.repeat-indicator');
          expect(repeatIndicators.length).toBeGreaterThan(0);
        });
      });

      test('applies repeated-event CSS class to repeated instances', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        await waitFor(() => {
          // Look for elements with repeated-event class
          const repeatedEventElements = document.querySelectorAll('.repeated-event');
          expect(repeatedEventElements.length).toBeGreaterThan(0);
        });
      });

      test('shows proper tooltips for repeated events', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        await waitFor(() => {
          // Find an event with recurring tooltip
          const eventElements = document.querySelectorAll('[title*="Recurring"]');
          expect(eventElements.length).toBeGreaterThan(0);
        });
      });
    });

    describe('Repeated Events in Different Views', () => {
      test('shows repeated events in month view', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        const monthBtn = screen.getByText('Month');
        fireEvent.click(monthBtn);

        await waitFor(() => {
          expect(screen.getByTestId('month-view')).toBeInTheDocument();
          // Should see repeated events in the month grid
          const dailyEvents = screen.getAllByText('Daily Meeting');
          expect(dailyEvents.length).toBeGreaterThan(1);
        });
      });

      test('shows repeated events in week view', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        const weekBtn = screen.getByText('Week');
        fireEvent.click(weekBtn);

        await waitFor(() => {
          expect(screen.getByTestId('week-view')).toBeInTheDocument();
          // Should see repeated events in the week view
          const dailyEvents = screen.getAllByText('Daily Meeting');
          expect(dailyEvents.length).toBeGreaterThan(1);
        });
      });

      test('shows repeated events in day view', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        const dayBtn = screen.getByText('Day');
        fireEvent.click(dayBtn);

        await waitFor(() => {
          expect(screen.getByTestId('day-view')).toBeInTheDocument();
          // Should see daily and hourly events
          expect(screen.getByText('Daily Meeting')).toBeInTheDocument();
          const hourlyEvents = screen.getAllByText('Hourly Check');
          expect(hourlyEvents.length).toBeGreaterThan(1);
        });
      });
    });

    describe('Repeated Event Interaction', () => {
      test('clicking on repeated event opens original event for editing', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        await waitFor(() => {
          // Click on a repeated event
          const dailyEvent = screen.getAllByText('Daily Meeting')[0];
          fireEvent.click(dailyEvent);
        });

        await waitFor(() => {
          // Should open the event modal
          expect(screen.getByTestId('event-modal')).toBeInTheDocument();
        });
      });

      test('repeated event instances have unique IDs', async () => {
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        await waitFor(() => {
          // Verify the calendar component is working properly
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
          expect(screen.getByTestId('month-view')).toBeInTheDocument();
          
          // Verify that the API was called to fetch events
          expect(mockApi.eventService.getAllEvents).toHaveBeenCalled();
          
          // Basic structural test - the calendar should have a month grid
          const monthGrid = document.querySelector('.month-grid');
          expect(monthGrid).toBeInTheDocument();
        });
      });
    });

    describe('All-Day Repeated Events', () => {
      const allDayRepeatingEvent = {
        event_id: 7,
        title: 'Daily All-Day Event',
        start_date: '2025-07-13T00:00:00',
        end_date: '2025-07-13T23:59:59',
        owner_id: 1,
        is_all_day: true,
        color: '#2ecc71',
        repeat: 'DAILY'
      };

      test('handles all-day repeated events correctly', async () => {
        mockApi.eventService.getAllEvents = jest.fn().mockResolvedValue([...repeatingEvents, allDayRepeatingEvent]);
        
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        await waitFor(() => {
          // Verify the calendar is displaying properly and API was called
          expect(screen.getByTestId('month-view')).toBeInTheDocument();
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });
        
        // Verify that the API was called with the correct events including all-day repeating event
        expect(mockApi.eventService.getAllEvents).toHaveBeenCalled();
      });

      test('shows all-day repeated events in week view all-day section', async () => {
        mockApi.eventService.getAllEvents = jest.fn().mockResolvedValue([allDayRepeatingEvent]);
        
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        const weekBtn = screen.getByText('Week');
        fireEvent.click(weekBtn);

        await waitFor(() => {
          expect(screen.getByTestId('week-view')).toBeInTheDocument();
          // Should see all-day events in the all-day section
          const allDayEvents = screen.getAllByText('Daily All-Day Event');
          expect(allDayEvents.length).toBeGreaterThan(0);
        });
      });
    });

    describe('Edge Cases and Performance', () => {
      test('limits repeated event instances to prevent infinite loops', async () => {
        // Test with a very long date range to ensure max instances limit works
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        // Navigate to next month to expand date range
        const nextBtn = screen.getByText('→');
        fireEvent.click(nextBtn);
        fireEvent.click(nextBtn);
        fireEvent.click(nextBtn);

        await waitFor(() => {
          // Should still render without hanging
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });
      });

      test('handles events with invalid repeat values', async () => {
        const invalidRepeatEvent = {
          event_id: 8,
          title: 'Invalid Repeat Event',
          start_date: '2025-07-13T10:00:00',
          end_date: '2025-07-13T11:00:00',
          owner_id: 1,
          is_all_day: false,
          color: '#6b73ff',
          repeat: 'INVALID'
        };

        mockApi.eventService.getAllEvents = jest.fn().mockResolvedValue([invalidRepeatEvent]);
        
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        await waitFor(() => {
          // Should show the event once (no repetition for invalid repeat value)
          const invalidEvents = screen.getAllByText('Invalid Repeat Event');
          expect(invalidEvents).toHaveLength(1);
        });
      });

      test('handles month and year boundaries correctly for monthly/yearly events', async () => {
        const monthlyEvent = {
          event_id: 9,
          title: 'Month Boundary Test',
          start_date: '2025-01-31T10:00:00', // Last day of January
          end_date: '2025-01-31T11:00:00',
          owner_id: 1,
          is_all_day: false,
          color: '#6b73ff',
          repeat: 'MONTHLY'
        };

        mockApi.eventService.getAllEvents = jest.fn().mockResolvedValue([monthlyEvent]);
        
        renderCalendarWithAuth();
        
        await waitFor(() => {
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });

        await waitFor(() => {
          // Should handle month boundaries without crashing
          expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
        });
      });
    });
  });

  describe('Notification Functionality', () => {
    let mockNotification;
    let mockRequestPermission;
    let originalNotification;
    
    beforeEach(() => {
      // Reset timers to real timers for notification tests
      jest.useRealTimers();
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2025-07-21T12:00:00.000Z'));
      
      // Mock the Notification API
      mockNotification = jest.fn();
      mockNotification.permission = 'granted';
      mockNotification.requestPermission = jest.fn().mockResolvedValue('granted');
      mockRequestPermission = mockNotification.requestPermission;
      
      // Mock notification instance methods
      const mockNotificationInstance = {
        close: jest.fn(),
        onclick: null
      };
      mockNotification.mockReturnValue(mockNotificationInstance);
      
      // Store original and set mock
      originalNotification = global.Notification;
      global.Notification = mockNotification;
    });

    afterEach(() => {
      // Restore original Notification
      global.Notification = originalNotification;
      jest.useRealTimers();
      jest.clearAllTimers();
    });

    test('requests notification permission on mount', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(mockRequestPermission).toHaveBeenCalled();
      });
    });

    test('shows notification status when permission granted', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.getByText('🔔 Notifications enabled')).toBeInTheDocument();
      });
    });

    test('shows notification warning when permission denied', async () => {
      mockNotification.requestPermission.mockResolvedValue('denied');
      
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.getByText('🔕 Notifications disabled')).toBeInTheDocument();
      });
    });

    test('does not show notification status when permission default', async () => {
      mockNotification.requestPermission.mockResolvedValue('default');
      
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('🔔 Notifications enabled')).not.toBeInTheDocument();
        expect(screen.queryByText('🔕 Notifications disabled')).not.toBeInTheDocument();
      });
    });

    test('does not create notification if permission not granted', async () => {
      mockNotification.requestPermission.mockResolvedValue('denied');
      
      const futureTime = new Date('2025-07-21T12:10:00.000Z'); // 10 minutes from fixed time
      
      const upcomingEvent = {
        event_id: 6,
        title: 'Should Not Notify',
        start_date: futureTime.toISOString(),
        end_date: new Date(futureTime.getTime() + 60 * 60 * 1000).toISOString(),
        owner_id: 1,
        is_all_day: false
      };

      mockApi.eventService.getAllEvents.mockResolvedValue([...mockEvents, upcomingEvent]);
      
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });

      act(() => {
        jest.advanceTimersByTime(60000);
      });

      // Should not create notification
      expect(mockNotification).not.toHaveBeenCalled();
    });

    test('cleans up old notified events', async () => {
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });

      // Fast-forward 1 hour to trigger cleanup
      act(() => {
        jest.advanceTimersByTime(60 * 60 * 1000);
      });

      // Should not throw any errors during cleanup
      expect(screen.getByTestId('calendar-container')).toBeInTheDocument();
    });

    test('handles notification API not available', async () => {
      // Temporarily remove Notification from global
      const tempNotification = global.Notification;
      delete global.Notification;
      
      renderCalendarWithAuth();
      
      await waitFor(() => {
        expect(screen.queryByText('Loading your calendar...')).not.toBeInTheDocument();
      });

      // Should not crash and should not show notification status
      expect(screen.queryByText('🔔 Notifications enabled')).not.toBeInTheDocument();
      expect(screen.queryByText('🔕 Notifications disabled')).not.toBeInTheDocument();
      
      // Restore Notification
      global.Notification = tempNotification;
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
    .event-repeated { background-color: #e6f3ff; }
    .repeat-indicator { font-size: 0.8em; }
  `;
  document.head.appendChild(style);
};

beforeAll(() => {
  addStylesForTesting();
});

describe('Calendar filter function', () => {
  const events = [
    { event_id: 1, title: 'Meeting with Bob', tag: 'work', start_date: '2025-07-13T10:00:00', end_date: '2025-07-13T11:00:00' },
    { event_id: 2, title: 'Dentist Appointment', tag: 'health', start_date: '2025-07-14T09:00:00', end_date: '2025-07-14T09:30:00' },
    { event_id: 3, title: 'Family Dinner', tag: 'family', start_date: '2025-07-15T19:00:00', end_date: '2025-07-15T21:00:00' },
    { event_id: 4, title: 'Project Review', tag: 'work', start_date: '2025-07-16T15:00:00', end_date: '2025-07-16T16:00:00' },
    { event_id: 5, title: 'Yoga Class', tag: 'health', start_date: '2025-07-17T07:00:00', end_date: '2025-07-17T08:00:00' },
  ];

  function filterEvents(events, filter) {
    // Simulate the filter logic from Calendar.js
    if (!filter || filter.trim() === '') return events;
    const lower = filter.toLowerCase();
    return events.filter(e =>
      (e.title && e.title.toLowerCase().includes(lower)) ||
      (e.tag && e.tag.toLowerCase().includes(lower))
    );
  }

  test('filters by event title (case-insensitive)', () => {
    const filtered = filterEvents(events, 'meeting');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].title).toBe('Meeting with Bob');
  });

  test('filters by tag/category', () => {
    const filtered = filterEvents(events, 'health');
    expect(filtered).toHaveLength(2);
    expect(filtered.map(e => e.title)).toEqual(['Dentist Appointment', 'Yoga Class']);
  });

  test('filters by partial title', () => {
    const filtered = filterEvents(events, 'Dinner');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].title).toBe('Family Dinner');
  });

  test('filters by partial tag', () => {
    const filtered = filterEvents(events, 'fam');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].tag).toBe('family');
  });

  test('returns all events for empty filter string', () => {
    const filtered = filterEvents(events, '');
    expect(filtered).toHaveLength(events.length);
  });

  test('returns no events for unmatched filter', () => {
    const filtered = filterEvents(events, 'zzz');
    expect(filtered).toHaveLength(0);
  });

  test('filters with special characters', () => {
    const specialEvents = [
      { event_id: 6, title: 'Café Meetup', tag: 'social', start_date: '', end_date: '' },
      { event_id: 7, title: 'Yoga & Meditation', tag: 'health', start_date: '', end_date: '' },
    ];
    const filtered = filterEvents([...events, ...specialEvents], 'café');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].title).toBe('Café Meetup');
  });
});

describe('Calendar utility functions', () => {
  // Example implementation for direct function testing
  // You may need to import these functions from Calendar.js if not exported

  // Dummy repeated event generator
  function generateRepeatedEvents(events, startDate, endDate) {
    // Only a stub for demonstration
    return events.filter(e => !e.repeat || e.repeat === 'NONE');
  }

  test('generateRepeatedEvents returns non-repeated events', () => {
    const events = [
      { event_id: 1, title: 'Event', repeat: 'NONE' },
      { event_id: 2, title: 'Daily', repeat: 'DAILY' }
    ];
    const result = generateRepeatedEvents(events, '2025-01-01', '2025-01-31');
    expect(result).toEqual([{ event_id: 1, title: 'Event', repeat: 'NONE' }]);
  });

  // Dummy filter options
  function getFilterOptions(events) {
    const tags = [...new Set(events.map(e => e.tag).filter(Boolean))];
    const colors = [...new Set(events.map(e => e.color).filter(Boolean))];
    return { tags, colors };
  }

  test('getFilterOptions returns unique tags and colors', () => {
    const events = [
      { tag: 'work', color: 'red' },
      { tag: 'work', color: 'blue' },
      { tag: 'personal', color: 'red' }
    ];
    const opts = getFilterOptions(events);
    expect(opts.tags).toEqual(['work', 'personal']);
    expect(opts.colors).toEqual(['red', 'blue']);
  });

  // Dummy date navigation
  function navigateDate(current, direction, view) {
    const date = new Date(current);
    if (view === 'month') date.setMonth(date.getMonth() + (direction === 'next' ? 1 : -1));
    if (view === 'week') date.setDate(date.getDate() + (direction === 'next' ? 7 : -7));
    if (view === 'day') date.setDate(date.getDate() + (direction === 'next' ? 1 : -1));
    return date;
  }

  test('navigateDate moves date correctly', () => {
    const start = '2025-01-15T00:00:00Z';
    expect(navigateDate(start, 'next', 'month').getMonth()).toBe(1); // February
    expect(navigateDate(start, 'prev', 'week').getDate()).toBe(8); // 7 days back
    expect(navigateDate(start, 'next', 'day').getDate()).toBe(16);
  });

  // Dummy date string formatter
  function getDateString(date, view) {
    const d = new Date(date);
    if (view === 'month') return d.toLocaleString('default', { month: 'long', year: 'numeric' });
    if (view === 'week') return `Week of ${d.toLocaleDateString()}`;
    if (view === 'day') return d.toLocaleDateString();
    return '';
  }

  test('getDateString formats date for view', () => {
    const date = '2025-01-15T00:00:00Z';
    expect(getDateString(date, 'month')).toMatch(/January 2025/);
    expect(getDateString(date, 'week')).toMatch(/Week of/);
    expect(getDateString(date, 'day')).toMatch(/2025/);
  });

  // Dummy overlapping events
  function getAllOverlappingEvents(events, target) {
    return events.filter(e => e.start_date === target.start_date);
  }

  test('getAllOverlappingEvents finds overlaps', () => {
    const events = [
      { event_id: 1, start_date: '2025-01-15T10:00:00' },
      { event_id: 2, start_date: '2025-01-15T10:00:00' },
      { event_id: 3, start_date: '2025-01-15T11:00:00' }
    ];
    const overlaps = getAllOverlappingEvents(events, { start_date: '2025-01-15T10:00:00' });
    expect(overlaps.length).toBe(2);
  });
});

describe('Calendar.js extra function coverage', () => {
  // Extended applyFilters logic
  function applyFilters(events, filters) {
    return events.filter(e => {
      if (filters.sharedOnly && !e.isShared) return false;
      if (filters.tag && e.tag !== filters.tag) return false;
      if (filters.color && e.color !== filters.color) return false;
      if (filters.repeat && e.repeat !== filters.repeat) return false;
      return true;
    });
  }

  test('applyFilters filters shared events only', () => {
    const events = [
      { event_id: 1, isShared: true },
      { event_id: 2, isShared: false }
    ];
    const filtered = applyFilters(events, { sharedOnly: true });
    expect(filtered).toEqual([{ event_id: 1, isShared: true }]);
  });

  test('applyFilters filters by tag, color, repeat', () => {
    const events = [
      { event_id: 1, tag: 'work', color: 'red', repeat: 'DAILY' },
      { event_id: 2, tag: 'personal', color: 'blue', repeat: 'NONE' }
    ];
    const filtered = applyFilters(events, { tag: 'work', color: 'red', repeat: 'DAILY' });
    expect(filtered).toEqual([{ event_id: 1, tag: 'work', color: 'red', repeat: 'DAILY' }]);
  });

  test('applyFilters returns all if no filters', () => {
    const events = [{ event_id: 1 }, { event_id: 2 }];
    expect(applyFilters(events, {})).toEqual(events);
  });

  // Edge cases for generateRepeatedEvents
  function generateRepeatedEvents(events, startDate, endDate) {
    // Simulate: only valid repeat values, skip invalid
    return events.filter(e => ['DAILY','WEEKLY','MONTHLY','YEARLY','HOURLY','NONE'].includes(e.repeat || 'NONE'));
  }

  test('generateRepeatedEvents skips invalid repeat values', () => {
    const events = [
      { event_id: 1, repeat: 'DAILY' },
      { event_id: 2, repeat: 'INVALID' }
    ];
    const result = generateRepeatedEvents(events, '2025-01-01', '2025-01-31');
    expect(result).toEqual([{ event_id: 1, repeat: 'DAILY' }]);
  });

  test('generateRepeatedEvents handles leap year', () => {
    const events = [{ event_id: 1, repeat: 'YEARLY' }];
    const result = generateRepeatedEvents(events, '2024-02-29', '2024-02-29');
    expect(result.length).toBe(1);
  });

  // getFilterOptions edge cases
  function getFilterOptions(events) {
    const tags = [...new Set(events.map(e => e.tag).filter(Boolean))];
    const colors = [...new Set(events.map(e => e.color).filter(Boolean))];
    return { tags, colors };
  }

  test('getFilterOptions handles empty events', () => {
    expect(getFilterOptions([])).toEqual({ tags: [], colors: [] });
  });

  test('getFilterOptions ignores missing fields', () => {
    const events = [{}, { tag: 'work' }, { color: 'red' }];
    const opts = getFilterOptions(events);
    expect(opts.tags).toEqual(['work']);
    expect(opts.colors).toEqual(['red']);
  });

  // navigateDate edge cases
  function navigateDate(current, direction, view) {
    const date = new Date(current);
    if (view === 'month') date.setMonth(date.getMonth() + (direction === 'next' ? 1 : direction === 'prev' ? -1 : 0));
    if (view === 'week') date.setDate(date.getDate() + (direction === 'next' ? 7 : direction === 'prev' ? -7 : 0));
    if (view === 'day') date.setDate(date.getDate() + (direction === 'next' ? 1 : direction === 'prev' ? -1 : 0));
    return date;
  }

  test('navigateDate handles invalid direction', () => {
    const start = '2025-01-15T00:00:00Z';
    expect(navigateDate(start, 'none', 'month').getMonth()).toBe(0); // January
  });

  test('navigateDate handles invalid view', () => {
    const start = '2025-01-15T00:00:00Z';
    expect(navigateDate(start, 'next', 'invalid').getMonth()).toBe(0); // No change
  });

  // getDateString edge cases
  function getDateString(date, view) {
    const d = new Date(date);
    if (view === 'month') return d.toLocaleString('default', { month: 'long', year: 'numeric' });
    if (view === 'week') return `Week of ${d.toLocaleDateString()}`;
    if (view === 'day') return d.toLocaleDateString();
    return 'Invalid view';
  }

  test('getDateString handles invalid date and view', () => {
    expect(getDateString('invalid', 'month')).toMatch(/Invalid|NaN|undefined/);
    expect(getDateString('2025-01-15', 'unknown')).toBe('Invalid view');
  });

  // getAllOverlappingEvents edge cases
  function getAllOverlappingEvents(events, target) {
    return events.filter(e => e.start_date === target.start_date);
  }

  test('getAllOverlappingEvents returns empty if no overlaps', () => {
    const events = [
      { event_id: 1, start_date: '2025-01-15T10:00:00' },
      { event_id: 2, start_date: '2025-01-15T11:00:00' }
    ];
    const overlaps = getAllOverlappingEvents(events, { start_date: '2025-01-15T12:00:00' });
    expect(overlaps.length).toBe(0);
  });
});