import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import EventSharingModal from '../components/EventSharingModal';
import { AuthContext } from '../context/AuthContext';
import * as api from '../services/api';

// Mock the API services
jest.mock('../services/api');
const mockApi = api;

// Mock CSS import
jest.mock('../components/EventSharingModal.css', () => ({}));

// Mock fetch for loadAllUsers
global.fetch = jest.fn();

const mockUser = {
  id: 1,
  username: 'testuser',
  name: 'Test User',
  preferred_timezone: 'UTC'
};

const mockEvent = {
  event_id: 123,
  title: 'Test Event',
  description: 'Test Description',
  owner_id: 1
};

const mockCollaborators = [
  {
    user_id: 2,
    event_id: 123,
    can_edit: false,
    name: 'Collaborator One',
    username: 'collab1',
    preferred_timezone: 'UTC'
  },
  {
    user_id: 3,
    event_id: 123,
    can_edit: true,
    name: 'Collaborator Two', 
    username: 'collab2',
    preferred_timezone: 'EST'
  }
];

const mockAllUsers = [
  { id: 4, username: 'newuser', name: 'New User' },
  { id: 5, username: 'another', name: 'Another User' }
];

describe('EventSharingModal', () => {
  const mockOnClose = jest.fn();
  const mockOnCollaboratorsUpdated = jest.fn();

  const renderModal = (user = mockUser) => {
    return render(
      <AuthContext.Provider value={{ user }}>
        <EventSharingModal 
          event={mockEvent} 
          onClose={mockOnClose}
          onCollaboratorsUpdated={mockOnCollaboratorsUpdated}
        />
      </AuthContext.Provider>
    );
  };

  beforeEach(() => {
    // Setup default mocks
    mockApi.eventService = {
      generateShareableLink: jest.fn().mockResolvedValue({
        shareableLink: '/shared/abc123'
      })
    };
    
    mockApi.eventUserService = {
      getEventCollaborators: jest.fn().mockResolvedValue(mockCollaborators),
      addCollaborator: jest.fn().mockResolvedValue({}),
      updateCollaboratorPermissions: jest.fn().mockResolvedValue({}),
      removeCollaborator: jest.fn().mockResolvedValue({})
    };
    
    mockApi.authService = {
      getProfile: jest.fn()
        .mockResolvedValueOnce(mockCollaborators[0])
        .mockResolvedValueOnce(mockCollaborators[1])
    };

    // Setup fetch mock for loadAllUsers
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockAllUsers.concat([mockUser]))
    });

    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('renders modal with event title and generates share link', async () => {
    renderModal();

    // Check modal title
    expect(screen.getByText('Share Event: Test Event')).toBeInTheDocument();

    // Wait for share link generation
    await waitFor(() => {
      expect(mockApi.eventService.generateShareableLink).toHaveBeenCalledWith(123);
      expect(screen.getByDisplayValue(/\/shared\/abc123/)).toBeInTheDocument();
    });

    // Check copy button exists
    expect(screen.getByText('Copy')).toBeInTheDocument();
  });

  test('loads and displays collaborators with permissions', async () => {
    renderModal();

    await waitFor(() => {
      expect(mockApi.eventUserService.getEventCollaborators).toHaveBeenCalledWith(123);
      expect(mockApi.authService.getProfile).toHaveBeenCalledWith(2);
      expect(mockApi.authService.getProfile).toHaveBeenCalledWith(3);
    });

    // Check collaborators are displayed
    expect(screen.getByText('Collaborator One')).toBeInTheDocument();
    expect(screen.getByText('@collab1')).toBeInTheDocument();
    expect(screen.getByText('Collaborator Two')).toBeInTheDocument();
    expect(screen.getByText('@collab2')).toBeInTheDocument();

    // Check permission dropdowns
    const permissionSelects = screen.getAllByRole('combobox');
    expect(permissionSelects.length).toBeGreaterThanOrEqual(2); // At least 2 permission selects
  });

  test('handles copy link functionality', async () => {
    // Mock clipboard API
    Object.assign(navigator, {
      clipboard: {
        writeText: jest.fn().mockResolvedValue()
      }
    });

    renderModal();

    await waitFor(() => {
      expect(screen.getByDisplayValue(/\/shared\/abc123/)).toBeInTheDocument();
    });

    const copyButton = screen.getByText('Copy');
    fireEvent.click(copyButton);

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining('/shared/abc123')
      );
    });
  });

  test('invites new user as collaborator', async () => {
    mockApi.eventUserService.addCollaborator.mockResolvedValue({});

    renderModal();

    // Wait for initial loading to complete
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Enter username to invite')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/users');
    });

    // Enter username
    const inviteInput = screen.getByPlaceholderText('Enter username to invite');
    fireEvent.change(inviteInput, { target: { value: 'newuser' } });

    // Select permission
    const permissionSelects = screen.getAllByRole('combobox');
    const invitePermissionSelect = permissionSelects[permissionSelects.length - 1];
    fireEvent.change(invitePermissionSelect, { target: { value: 'edit' } });

    // Click invite
    const inviteButton = screen.getByText('Invite');
    fireEvent.click(inviteButton);

    await waitFor(() => {
      expect(mockApi.eventUserService.addCollaborator).toHaveBeenCalledWith(123, 4, true);
    });

    // Wait for collaborators to be reloaded and callback to be called
    await waitFor(() => {
      expect(mockOnCollaboratorsUpdated).toHaveBeenCalled();
    });
  });

  test('removes collaborator', async () => {
    mockApi.eventUserService.removeCollaborator.mockResolvedValue({});

    renderModal();

    await waitFor(() => {
      expect(screen.getByText('Collaborator One')).toBeInTheDocument();
    });

    // Click remove button for first collaborator
    const removeButtons = screen.getAllByText('Remove');
    fireEvent.click(removeButtons[0]);

    await waitFor(() => {
      expect(mockApi.eventUserService.removeCollaborator).toHaveBeenCalledWith(123, 2);
      expect(mockOnCollaboratorsUpdated).toHaveBeenCalled();
    });
  });

  test('handles errors gracefully', async () => {
    mockApi.eventService.generateShareableLink.mockRejectedValue(new Error('Network error'));
    mockApi.eventUserService.getEventCollaborators.mockRejectedValue(new Error('Load error'));

    renderModal();

    // Wait for each error to appear individually
    await waitFor(() => {
      const errorElements = screen.getAllByText((content, element) => {
        return content.includes('Failed to generate share link') || content.includes('Failed to load collaborators');
      });
      expect(errorElements.length).toBeGreaterThan(0);
    }, { timeout: 3000 });
  });

  test('handles invalid user invitation', async () => {
    renderModal();

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Enter username to invite')).toBeInTheDocument();
    });

    // Enter non-existent username
    const inviteInput = screen.getByPlaceholderText('Enter username to invite');
    fireEvent.change(inviteInput, { target: { value: 'nonexistent' } });

    const inviteButton = screen.getByText('Invite');
    fireEvent.click(inviteButton);

    await waitFor(() => {
      expect(screen.getByText('User not found')).toBeInTheDocument();
    });
  });

  test('closes modal when close button is clicked', () => {
    renderModal();

    const closeButton = screen.getByText('×');
    fireEvent.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  test('shows loading state during operations', async () => {
    // Use a more controlled promise for testing loading state
    let resolvePromise;
    const pendingPromise = new Promise(resolve => {
      resolvePromise = resolve;
    });
    
    mockApi.eventUserService.addCollaborator.mockReturnValue(pendingPromise);

    renderModal();

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Enter username to invite')).toBeInTheDocument();
    });

    // Wait for users to load
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/users');
    });

    const inviteInput = screen.getByPlaceholderText('Enter username to invite');
    fireEvent.change(inviteInput, { target: { value: 'newuser' } });

    const inviteButton = screen.getByText('Invite');
    fireEvent.click(inviteButton);

    // Should show loading state immediately
    await waitFor(() => {
      const loadingText = screen.getByText((content, element) => {
        return content.includes('Inviting');
      });
      expect(loadingText).toBeInTheDocument();
      expect(inviteButton).toBeDisabled();
    });

    // Resolve the promise to clean up
    resolvePromise({});
  });
});
