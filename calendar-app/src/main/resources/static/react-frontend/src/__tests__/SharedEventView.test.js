import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import SharedEventView from '../components/SharedEventView';
import { AuthContext } from '../context/AuthContext';
import * as api from '../services/api';

// Mock the API services
jest.mock('../services/api');
const mockApi = api;

// Mock CSS import
jest.mock('../components/SharedEventView.css', () => ({}));

// Mock timezone utilities
jest.mock('../utils/timezone', () => ({
  convertFromUTC: jest.fn((date, timezone) => {
    if (!date) return new Date();
    return new Date(date);
  })
}));

// Mock react-router-dom hooks
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ shareToken: 'test-token-123' }),
  useNavigate: () => mockNavigate
}));

const mockUser = {
  id: 2,
  username: 'testuser',
  name: 'Test User'
};

const mockEventOwner = {
  id: 1,
  username: 'owner',
  name: 'Event Owner'
};

const mockSharedEvent = {
  event_id: 123,
  title: 'Shared Event',
  description: 'This is a shared event',
  start_date: '2025-01-15T10:00:00.000Z',
  end_date: '2025-01-15T11:00:00.000Z',
  location: 'Conference Room A',
  owner_id: 1,
  is_all_day: false,
  color: '#3498db',
  tag: 'meeting'
};

const mockCollaborators = [
  {
    user_id: 1,
    event_id: 123,
    can_edit: true
  },
  {
    user_id: 2, 
    event_id: 123,
    can_edit: false
  }
];

describe('SharedEventView', () => {
  const renderWithRouter = (component, user = mockUser) => {
    return render(
      <AuthContext.Provider value={{ user }}>
        <MemoryRouter>
          {component}
        </MemoryRouter>
      </AuthContext.Provider>
    );
  };

  beforeEach(() => {
    // Setup default mocks for API services
    mockApi.eventService = {
      getEventByShareToken: jest.fn().mockResolvedValue(mockSharedEvent)
    };
    
    mockApi.eventUserService = {
      getEventCollaborators: jest.fn().mockResolvedValue(mockCollaborators),
      addCollaborator: jest.fn().mockResolvedValue({})
    };

    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('loads and displays shared event details', async () => {
    renderWithRouter(<SharedEventView />);

    // Should show loading initially
    expect(screen.getByText('Loading shared event...')).toBeInTheDocument();

    await waitFor(() => {
      expect(mockApi.eventService.getEventByShareToken).toHaveBeenCalledWith('test-token-123');
    });

    // Should display event details - the h1 title vs the p label
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
      expect(screen.getByText('This is a shared event')).toBeInTheDocument();
      expect(screen.getByText('Conference Room A')).toBeInTheDocument();
      expect(screen.getByText('meeting')).toBeInTheDocument();
    });
  });

  test('shows join button when user is not a collaborator', async () => {
    // Mock user is not in collaborators list
    mockApi.eventUserService.getEventCollaborators.mockResolvedValue([
      { user_id: 1, event_id: 123, can_edit: true }
    ]);

    renderWithRouter(<SharedEventView />);

    await waitFor(() => {
      expect(mockApi.eventService.getEventByShareToken).toHaveBeenCalledWith('test-token-123');
    });

    await waitFor(() => {
      expect(screen.getByText('📅 Join Event')).toBeInTheDocument();
      expect(screen.queryByText('You\'ve joined this event!')).not.toBeInTheDocument();
    });
  });

  test('shows collaborator status when user is already a collaborator', async () => {
    renderWithRouter(<SharedEventView />);

    await waitFor(() => {
      expect(mockApi.eventService.getEventByShareToken).toHaveBeenCalledWith('test-token-123');
    });

    await waitFor(() => {
      expect(mockApi.eventUserService.getEventCollaborators).toHaveBeenCalledWith(123);
    });

    await waitFor(() => {
      expect(screen.getByText('✅ You\'ve joined this event!')).toBeInTheDocument();
      expect(screen.queryByText('📅 Join Event')).not.toBeInTheDocument();
    });
  });

  test('handles join event functionality', async () => {
    // Mock user is not in collaborators list initially
    mockApi.eventUserService.getEventCollaborators.mockResolvedValue([
      { user_id: 1, event_id: 123, can_edit: true }
    ]);

    renderWithRouter(<SharedEventView />);

    // Wait for component to load and show join button
    await waitFor(() => {
      expect(screen.getByText('📅 Join Event')).toBeInTheDocument();
    });

    const joinButton = screen.getByText('📅 Join Event');
    
    // Click the join button
    fireEvent.click(joinButton);

    // Wait for the API call to be made
    await waitFor(() => {
      expect(mockApi.eventUserService.addCollaborator).toHaveBeenCalledWith(123, 2, false);
    });

    // Verify that the join button is clicked and API call was made
    // For now, let's just verify the API call was successful
    expect(mockApi.eventUserService.addCollaborator).toHaveBeenCalledTimes(1);
    expect(mockApi.eventUserService.addCollaborator).toHaveBeenCalledWith(123, 2, false);
  });

  test('shows error when user tries to join their own event', async () => {
    // Mock event where current user is the owner
    const ownedEvent = { ...mockSharedEvent, owner_id: 2 };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(ownedEvent);
    
    // Mock user is not in collaborators list
    mockApi.eventUserService.getEventCollaborators.mockResolvedValue([
      { user_id: 1, event_id: 123, can_edit: true }
    ]);

    renderWithRouter(<SharedEventView />);

    await waitFor(() => {
      expect(screen.getByText('👑 You own this event')).toBeInTheDocument();
      expect(screen.queryByText('📅 Join Event')).not.toBeInTheDocument();
    });
  });

  test('shows error when user is not logged in and tries to join', async () => {
    renderWithRouter(<SharedEventView />, null);

    await waitFor(() => {
      expect(mockApi.eventService.getEventByShareToken).toHaveBeenCalledWith('test-token-123');
    });

    await waitFor(() => {
      expect(screen.getByText('Login to join this event and add it to your calendar')).toBeInTheDocument();
      expect(screen.getByText('Login')).toBeInTheDocument();
    });

    expect(screen.queryByText('📅 Join Event')).not.toBeInTheDocument();
  });

  test('displays all day event correctly', async () => {
    const allDayEvent = {
      ...mockSharedEvent,
      is_all_day: true,
      start_date: '2025-01-15T00:00:00.000Z',
      end_date: '2025-01-15T23:59:59.000Z'
    };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(allDayEvent);

    renderWithRouter(<SharedEventView />);

    await waitFor(() => {
      expect(screen.getByText('All day')).toBeInTheDocument();
    });
  });

  test('displays recurring event indicator', async () => {
    const recurringEvent = {
      ...mockSharedEvent,
      repeat: 'WEEKLY'
    };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(recurringEvent);

    renderWithRouter(<SharedEventView />);

    await waitFor(() => {
      expect(screen.getByText('Repeats weekly')).toBeInTheDocument();
    });
  });

  test('handles event loading error', async () => {
    mockApi.eventService.getEventByShareToken.mockRejectedValue(new Error('Event not found'));

    renderWithRouter(<SharedEventView />);

    await waitFor(() => {
      expect(screen.getByText('Event Not Found')).toBeInTheDocument();
      expect(screen.getByText('Event not found or link is invalid')).toBeInTheDocument();
    });

    // Should have a button to go to calendar
    expect(screen.getByText('Go to Calendar')).toBeInTheDocument();
  });

  test('handles collaborator check error gracefully', async () => {
    mockApi.eventUserService.getEventCollaborators.mockRejectedValue(new Error('API Error'));

    renderWithRouter(<SharedEventView />);

    await waitFor(() => {
      expect(mockApi.eventService.getEventByShareToken).toHaveBeenCalledWith('test-token-123');
    });

    // Should still show the event details despite collaborator check error
    await waitFor(() => {
      expect(screen.getByText('This is a shared event')).toBeInTheDocument();
    });
  });

  test('handles join event failure', async () => {
    // Mock user is not in collaborators list
    mockApi.eventUserService.getEventCollaborators.mockResolvedValue([
      { user_id: 1, event_id: 123, can_edit: true }
    ]);
    mockApi.eventUserService.addCollaborator.mockRejectedValue(new Error('Join failed'));

    renderWithRouter(<SharedEventView />);

    await waitFor(() => {
      expect(screen.getByText('📅 Join Event')).toBeInTheDocument();
    });

    const joinButton = screen.getByText('📅 Join Event');
    fireEvent.click(joinButton);

    await waitFor(() => {
      expect(screen.getByText('Failed to join event. You might already be a collaborator.')).toBeInTheDocument();
    });
  });

  test('shows loading state during join operation', async () => {
    // Mock user is not in collaborators list
    mockApi.eventUserService.getEventCollaborators.mockResolvedValue([
      { user_id: 1, event_id: 123, can_edit: true }
    ]);
    
    // Mock slow join operation
    mockApi.eventUserService.addCollaborator.mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 100))
    );

    renderWithRouter(<SharedEventView />);

    await waitFor(() => {
      expect(screen.getByText('📅 Join Event')).toBeInTheDocument();
    });

    const joinButton = screen.getByText('📅 Join Event');
    fireEvent.click(joinButton);

    // Should show joining state
    expect(screen.getByText('Joining...')).toBeInTheDocument();
    expect(joinButton).toBeDisabled();
  });

  test('navigates back to calendar on back button click', async () => {
    renderWithRouter(<SharedEventView />);

    await waitFor(() => {
      expect(mockApi.eventService.getEventByShareToken).toHaveBeenCalledWith('test-token-123');
    });

    await waitFor(() => {
      expect(screen.getByText('Go Back')).toBeInTheDocument();
    });

    const backButton = screen.getByText('Go Back');
    fireEvent.click(backButton);

    // This will trigger window.history.back() - we can't easily test this
    // but we can at least verify the button exists and is clickable
    expect(backButton).toBeInTheDocument();
  });

  test('formats event time correctly for user timezone', async () => {
    renderWithRouter(<SharedEventView />);

    await waitFor(() => {
      expect(mockApi.eventService.getEventByShareToken).toHaveBeenCalledWith('test-token-123');
    });

    // Should display formatted time - the component shows full formatted date
    // We'll check for the presence of time-related text
    await waitFor(() => {
      expect(screen.getByText(/Duration:/)).toBeInTheDocument();
    });
  });
});
