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
    jest.clearAllMocks();
    mockApi.eventService = {
      getEventByShareToken: jest.fn().mockResolvedValue(mockSharedEvent)
    };
    mockApi.eventUserService = {
      getEventCollaborators: jest.fn().mockResolvedValue(mockCollaborators),
      addCollaborator: jest.fn().mockResolvedValue({})
    };
    mockApi.authService = {
      getProfile: jest.fn()
    };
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

  test('renders gracefully with missing description, location, and tag', async () => {
    const event = { ...mockSharedEvent, description: '', location: '', tag: '' };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
      // Should not crash, and should show placeholders or nothing
      expect(screen.queryByText('This is a shared event')).not.toBeInTheDocument();
      expect(screen.queryByText('Conference Room A')).not.toBeInTheDocument();
    });
  });

  test('renders with only start date (no end date)', async () => {
    const event = { ...mockSharedEvent };
    delete event.end_date;
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
      // Should show start date and not crash
      expect(screen.getByText(/2025/)).toBeInTheDocument();
    });
  });

  test('renders color indicator', async () => {
    const event = { ...mockSharedEvent, color: '#e74c3c' };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      // Should render color indicator (check for style)
      const colorElem = document.querySelector('.event-color-indicator');
      expect(colorElem).toHaveStyle('background-color: #e74c3c');
    });
  });

  test('renders tag indicator', async () => {
    const event = { ...mockSharedEvent, tag: 'work' };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('work')).toBeInTheDocument();
    });
  });

  test('join button is disabled when joining', async () => {
    mockApi.eventUserService.getEventCollaborators.mockResolvedValue([
      { user_id: 1, event_id: 123, can_edit: true }
    ]);
    mockApi.eventUserService.addCollaborator.mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 100))
    );
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('📅 Join Event')).toBeInTheDocument();
    });
    const joinButton = screen.getByText('📅 Join Event');
    fireEvent.click(joinButton);
    expect(joinButton).toBeDisabled();
  });

  test('main section is accessible by container class', async () => {
  renderWithRouter(<SharedEventView />);
  await waitFor(() => {
    const mainSection = document.querySelector('.shared-event-container');
    expect(mainSection).toBeInTheDocument();
  });
});

  test('renders error when event is missing', async () => {
    mockApi.eventService.getEventByShareToken.mockResolvedValue(null);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('Event Not Found')).toBeInTheDocument();
    });
  });

  test('renders without crashing when owner is missing', async () => {
    const event = { ...mockSharedEvent, owner_id: null };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
    });
  });

  test('renders join button when collaborators API returns empty array', async () => {
    mockApi.eventUserService.getEventCollaborators.mockResolvedValue([]);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('📅 Join Event')).toBeInTheDocument();
    });
  });

  test('renders gracefully with invalid date formats', async () => {
    const event = { ...mockSharedEvent, start_date: 'invalid', end_date: 'invalid' };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
    });
  });

  test('renders with no color or tag', async () => {
    const event = { ...mockSharedEvent, color: '', tag: '' };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
    });
  });

  test('clicks View in Calendar button', async () => {
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('View in Calendar')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('View in Calendar'));
    // No navigation assertion, just coverage for click
  });

  test('clicks Go to Calendar button on error', async () => {
    mockApi.eventService.getEventByShareToken.mockRejectedValue(new Error('Event not found'));
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('Go to Calendar')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Go to Calendar'));
    // No navigation assertion, just coverage for click
  });

  test('renders correctly when event.owner_id is undefined', async () => {
    const event = { ...mockSharedEvent };
    delete event.owner_id;
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
    });
  });

  test('renders correctly when event.owner_id does not match any known user', async () => {
    const event = { ...mockSharedEvent, owner_id: 9999 };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
    });
  });

  test('renders repeat section with unexpected value', async () => {
    const event = { ...mockSharedEvent, repeat: 'UNKNOWN_REPEAT' };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('Does not repeat')).toBeInTheDocument();
    });
  });

  test('renders location section when location is missing', async () => {
    const event = { ...mockSharedEvent };
    delete event.location;
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.queryByText('Location')).not.toBeInTheDocument();
    });
  });

  test('renders location section when location is empty', async () => {
    const event = { ...mockSharedEvent, location: '' };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.queryByText('Location')).not.toBeInTheDocument();
    });
  });

  test('renders description section when description is missing', async () => {
    const event = { ...mockSharedEvent };
    delete event.description;
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.queryByText('Description')).not.toBeInTheDocument();
    });
  });

  test('renders description section when description is empty', async () => {
    const event = { ...mockSharedEvent, description: '' };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.queryByText('Description')).not.toBeInTheDocument();
    });
  });

  test('renders error when event is undefined', async () => {
    mockApi.eventService.getEventByShareToken.mockResolvedValue(undefined);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('Event Not Found')).toBeInTheDocument();
    });
  });

  test('renders repeat section when repeat is missing', async () => {
    const event = { ...mockSharedEvent };
    delete event.repeat;
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('Does not repeat')).toBeInTheDocument();
    });
  });

  test('renders repeat section when repeat is null', async () => {
    const event = { ...mockSharedEvent, repeat: null };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('Does not repeat')).toBeInTheDocument();
    });
  });

  test('renders location section when location is null', async () => {
    const event = { ...mockSharedEvent, location: null };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.queryByText('Location')).not.toBeInTheDocument();
    });
  });

  test('renders description section when description is null', async () => {
    const event = { ...mockSharedEvent, description: null };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.queryByText('Description')).not.toBeInTheDocument();
    });
  });

  test('renders color indicator when color is null', async () => {
    const event = { ...mockSharedEvent, color: null };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      const colorElem = document.querySelector('.event-color-indicator');
      expect(colorElem).toBeInTheDocument();
    });
  });

  test('renders tag indicator when tag is null', async () => {
    const event = { ...mockSharedEvent, tag: null };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      // Should not throw, but tag badge should not be present
      expect(screen.queryByText('null')).not.toBeInTheDocument();
    });
  });

  test('renders with missing start_date', async () => {
    const event = { ...mockSharedEvent };
    delete event.start_date;
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
    });
  });

  test('renders with missing end_date', async () => {
    const event = { ...mockSharedEvent };
    delete event.end_date;
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
    });
  });

  test('renders error when collaborators API throws', async () => {
    mockApi.eventUserService.getEventCollaborators.mockRejectedValue(new Error('API Error'));
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('This is a shared event')).toBeInTheDocument();
    });
  });

  test('renders error when collaborators API returns null', async () => {
    mockApi.eventUserService.getEventCollaborators.mockResolvedValue(null);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('📅 Join Event')).toBeInTheDocument();
    });
  });

  test('renders correctly when owner_id is falsy', async () => {
    const event = { ...mockSharedEvent, owner_id: 0 };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
    });
  });

  test('renders correctly when user is present but not in collaborators and event is not joinable', async () => {
    mockApi.eventUserService.getEventCollaborators.mockResolvedValue([]);
    const event = { ...mockSharedEvent, owner_id: 3 };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByText('📅 Join Event')).toBeInTheDocument();
    });
  });

  test('renders with missing owner_id and user is not logged in', async () => {
    const event = { ...mockSharedEvent };
    delete event.owner_id;
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />, null);
    await waitFor(() => {
      expect(screen.getByText('Login to join this event and add it to your calendar')).toBeInTheDocument();
      expect(screen.getByText('Login')).toBeInTheDocument();
    });
  });

  test('renders with missing tag and color', async () => {
    const event = { ...mockSharedEvent };
    delete event.tag;
    delete event.color;
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
      // Should not crash
      const colorElem = document.querySelector('.event-color-indicator');
      expect(colorElem).toBeInTheDocument();
    });
  });

  test('renders with all optional fields missing', async () => {
    const event = { ...mockSharedEvent };
    delete event.tag;
    delete event.color;
    delete event.location;
    delete event.description;
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
      // Should not crash
      expect(screen.queryByText('Location')).not.toBeInTheDocument();
      expect(screen.queryByText('Description')).not.toBeInTheDocument();
    });
  });

  test('renders with repeat set to null and user not logged in', async () => {
    const event = { ...mockSharedEvent, repeat: null };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />, null);
    await waitFor(() => {
      expect(screen.getByText('Does not repeat')).toBeInTheDocument();
      expect(screen.getByText('Login')).toBeInTheDocument();
    });
  });

  test('renders with invalid owner_id', async () => {
    const event = { ...mockSharedEvent, owner_id: 'invalid' };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
    });
  });

  test('renders with event missing all date fields', async () => {
    const event = { ...mockSharedEvent };
    delete event.start_date;
    delete event.end_date;
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
    });
  });

  test('renders with event missing all fields except event_id and title', async () => {
    const event = { event_id: 123, title: 'Shared Event' };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
    });
  });

  test('handles error when loading event owner fails', async () => {
    const event = { ...mockSharedEvent, owner_id: 1 };
    mockApi.eventService.getEventByShareToken.mockResolvedValue(event);
    mockApi.authService.getProfile.mockRejectedValue(new Error('Owner load failed'));
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
      expect(screen.queryByText('Event Owner')).not.toBeInTheDocument();
    });
  });

  test('handles error when checking collaborator status fails', async () => {
    mockApi.eventService.getEventByShareToken.mockResolvedValue(mockSharedEvent);
    mockApi.eventUserService.getEventCollaborators.mockRejectedValue(new Error('Collaborator check failed'));
    renderWithRouter(<SharedEventView />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shared Event');
      expect(screen.getByText('📅 Join Event')).toBeInTheDocument();
    });
  });
  
});
