import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import Dashboard from '../components/Dashboard';
import { useAuth } from '../context/AuthContext';
import { authService, timezoneService } from '../services/api';

// Mock the context and services
jest.mock('../context/AuthContext');
jest.mock('../services/api');

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

describe('Dashboard', () => {
  const mockUser = {
    id: 1,
    name: 'John Doe',
    username: 'john.doe@example.com',
    preferred_timezone: 'America/New_York'
  };
  
  const mockLogout = jest.fn();
  const mockUpdateUser = jest.fn();

  const mockTimezones = [
    { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
    { value: 'America/New_York', label: 'Eastern Time (US & Canada)' },
    { value: 'Asia/Tokyo', label: 'Japan Standard Time' },
    { value: 'Europe/London', label: 'Greenwich Mean Time (London)' }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({
      user: mockUser,
      logout: mockLogout,
      updateUser: mockUpdateUser
    });
    
    // Mock timezoneService
    timezoneService.getDetailedTimezones.mockReturnValue(mockTimezones);
  });

  const renderComponent = () => {
    return render(
      <BrowserRouter>
        <Dashboard />
      </BrowserRouter>
    );
  };

  describe('Initial Rendering', () => {
    test('renders welcome message with user name', () => {
      renderComponent();
      
      expect(screen.getByText('Welcome, John Doe!')).toBeInTheDocument();
    });

    test('displays user profile information', () => {
      renderComponent();
      
      expect(screen.getByText('Your Profile')).toBeInTheDocument();
      expect(screen.getByText('Name:')).toBeInTheDocument();
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Username:')).toBeInTheDocument();
      expect(screen.getByText('john.doe@example.com')).toBeInTheDocument();
      expect(screen.getByText('Timezone:')).toBeInTheDocument();
      expect(screen.getByText('America/New_York')).toBeInTheDocument();
    });

    test('shows calendar and logout buttons', () => {
      renderComponent();
      
      expect(screen.getByRole('button', { name: /calendar/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument();
    });

    test('shows change password button initially', () => {
      renderComponent();
      
      expect(screen.getByRole('button', { name: /change password/i })).toBeInTheDocument();
    });

    test('does not show password change form initially', () => {
      renderComponent();
      
      expect(screen.queryByLabelText('Current Password')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('New Password')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Confirm New Password')).not.toBeInTheDocument();
    });
  });

  describe('Authentication and Navigation', () => {
    test('redirects to login when user is not authenticated', () => {
      useAuth.mockReturnValue({
        user: null,
        logout: mockLogout
      });
      
      renderComponent();
      
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });

    test('navigates to calendar when calendar button is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const calendarButton = screen.getByRole('button', { name: /calendar/i });
      await user.click(calendarButton);
      
      expect(mockNavigate).toHaveBeenCalledWith('/calendar');
    });

    test('logs out and navigates to login when logout button is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const logoutButton = screen.getByRole('button', { name: /logout/i });
      await user.click(logoutButton);
      
      expect(mockLogout).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });
  });

  describe('Password Change Feature', () => {
    test('shows password change form when change password button is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      expect(screen.getByText('Change Password')).toBeInTheDocument();
      expect(screen.getByLabelText('Current Password')).toBeInTheDocument();
      expect(screen.getByLabelText('New Password')).toBeInTheDocument();
      expect(screen.getByLabelText('Confirm New Password')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /update password/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    });

    test('hides change password button when form is shown', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      expect(screen.queryByRole('button', { name: /^change password$/i })).not.toBeInTheDocument();
    });

    test('cancels password change and hides form', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);
      
      expect(screen.queryByLabelText('Current Password')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /change password/i })).toBeInTheDocument();
    });

    test('shows error when passwords do not match', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const updateButton = screen.getByRole('button', { name: /update password/i });
      
      await user.type(currentPassword, 'oldpassword');
      await user.type(newPassword, 'newpassword123');
      await user.type(confirmPassword, 'differentpassword');
      await user.click(updateButton);
      
      expect(screen.getByText('New passwords do not match')).toBeInTheDocument();
    });

    test('shows error when new password is too short', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const updateButton = screen.getByRole('button', { name: /update password/i });
      
      await user.type(currentPassword, 'oldpassword');
      await user.type(newPassword, '123');
      await user.type(confirmPassword, '123');
      await user.click(updateButton);
      
      expect(screen.getByText('New password must be at least 8 characters')).toBeInTheDocument();
    });

    test('successfully changes password', async () => {
      const user = userEvent.setup();
      authService.changePassword.mockResolvedValue({});
      
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const updateButton = screen.getByRole('button', { name: /update password/i });
      
      await user.type(currentPassword, 'oldpassword');
      await user.type(newPassword, 'newpassword123');
      await user.type(confirmPassword, 'newpassword123');
      await user.click(updateButton);
      
      await waitFor(() => {
        expect(authService.changePassword).toHaveBeenCalledWith(
          1,
          'oldpassword',
          'newpassword123'
        );
      });
      
      expect(screen.getByText('Password changed successfully!')).toBeInTheDocument();
    });

    test('handles password change error', async () => {
      const user = userEvent.setup();
      const errorMessage = 'Current password is incorrect';
      authService.changePassword.mockRejectedValue(new Error(errorMessage));
      
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const updateButton = screen.getByRole('button', { name: /update password/i });
      
      await user.type(currentPassword, 'wrongpassword');
      await user.type(newPassword, 'newpassword123');
      await user.type(confirmPassword, 'newpassword123');
      await user.click(updateButton);
      
      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });

    test('shows loading state during password change', async () => {
      const user = userEvent.setup();
      authService.changePassword.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
      
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const updateButton = screen.getByRole('button', { name: /update password/i });
      
      await user.type(currentPassword, 'oldpassword');
      await user.type(newPassword, 'newpassword123');
      await user.type(confirmPassword, 'newpassword123');
      await user.click(updateButton);
      
      expect(updateButton).toBeDisabled();
      expect(screen.getByLabelText('loading')).toBeInTheDocument();
    });

    test('clears form data when cancelling', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      await user.type(currentPassword, 'test');
      
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);
      
      // Reopen form
      const newChangePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(newChangePasswordButton);
      
      const newCurrentPassword = screen.getByLabelText('Current Password');
      expect(newCurrentPassword.value).toBe('');
    });

    test('clears form data after successful password change', async () => {
      const user = userEvent.setup();
      authService.changePassword.mockResolvedValue({});
      
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const updateButton = screen.getByRole('button', { name: /update password/i });
      
      await user.type(currentPassword, 'oldpassword');
      await user.type(newPassword, 'newpassword123');
      await user.type(confirmPassword, 'newpassword123');
      await user.click(updateButton);
      
      await waitFor(() => {
        expect(screen.getByText('Password changed successfully!')).toBeInTheDocument();
      });
      
      // Form should be hidden after successful change
      expect(screen.queryByLabelText('Current Password')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /change password/i })).toBeInTheDocument();
    });
  });

  describe('Form Validation', () => {
    test('form inputs are required', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      
      expect(currentPassword).toHaveAttribute('required');
      expect(newPassword).toHaveAttribute('required');
      expect(confirmPassword).toHaveAttribute('required');
    });

    test('inputs have proper placeholder text', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      
      expect(currentPassword).toHaveAttribute('placeholder', 'Enter current password');
      expect(newPassword).toHaveAttribute('placeholder', 'Enter new password');
      expect(confirmPassword).toHaveAttribute('placeholder', 'Confirm new password');
    });
  });

  describe('Message Display', () => {
    test('displays success message with success styling', async () => {
      const user = userEvent.setup();
      authService.changePassword.mockResolvedValue({});
      
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const updateButton = screen.getByRole('button', { name: /update password/i });
      
      await user.type(currentPassword, 'oldpassword');
      await user.type(newPassword, 'newpassword123');
      await user.type(confirmPassword, 'newpassword123');
      await user.click(updateButton);
      
      await waitFor(() => {
        const successMessage = screen.getByText('Password changed successfully!');
        expect(successMessage).toBeInTheDocument();
        
        const messageDiv = screen.getByTestId('message');
        expect(messageDiv).toHaveClass('success');
      });
    });

    test('displays error message with error styling', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const updateButton = screen.getByRole('button', { name: /update password/i });
      
      await user.type(currentPassword, 'oldpassword');
      await user.type(newPassword, 'newpassword123');
      await user.type(confirmPassword, 'differentpassword');
      await user.click(updateButton);
      
      const errorMessage = screen.getByText('New passwords do not match');
      expect(errorMessage).toBeInTheDocument();
      
      const messageDiv = screen.getByTestId('message');
      expect(messageDiv).toHaveClass('error');
    });

    test('clears message when cancelling', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const updateButton = screen.getByRole('button', { name: /update password/i });
      
      await user.type(currentPassword, 'oldpassword');
      await user.type(newPassword, 'short');
      await user.type(confirmPassword, 'short');
      await user.click(updateButton);
      
      expect(screen.getByText('New password must be at least 8 characters')).toBeInTheDocument();
      
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);
      
      expect(screen.queryByText('New password must be at least 8 characters')).not.toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    test('handles user with missing timezone', () => {
      useAuth.mockReturnValue({
        user: { ...mockUser, preferred_timezone: undefined },
        logout: mockLogout
      });
      
      renderComponent();
      
      expect(screen.getByText('Timezone:')).toBeInTheDocument();
      // Should not crash when timezone is undefined
    });

    test('handles user with empty name', () => {
      useAuth.mockReturnValue({
        user: { ...mockUser, name: '' },
        logout: mockLogout
      });
      
      renderComponent();
      
      expect(screen.getByText('Welcome, !')).toBeInTheDocument();
    });

    test('form submission without input change', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changePasswordButton = screen.getByRole('button', { name: /change password/i });
      await user.click(changePasswordButton);
      
      const updateButton = screen.getByRole('button', { name: /update password/i });
      await user.click(updateButton);
      
      // Should not call API with empty values
      expect(authService.changePassword).not.toHaveBeenCalled();
    });
  });

  describe('Timezone Change Feature', () => {
    test('shows timezone change form when change button is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changeTimezoneButton = screen.getByTestId('change-timezone-button');
      await user.click(changeTimezoneButton);
      
      expect(screen.getByText('Change Timezone')).toBeInTheDocument();
      expect(screen.getByTestId('timezone-select')).toBeInTheDocument();
      expect(screen.getByTestId('update-timezone-button')).toBeInTheDocument();
      expect(screen.getByTestId('cancel-timezone-button')).toBeInTheDocument();
    });

    test('cancels timezone change and hides form', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changeTimezoneButton = screen.getByTestId('change-timezone-button');
      await user.click(changeTimezoneButton);
      
      expect(screen.getByTestId('timezone-section')).toBeInTheDocument();
      
      const cancelButton = screen.getByTestId('cancel-timezone-button');
      await user.click(cancelButton);
      
      expect(screen.queryByTestId('timezone-section')).not.toBeInTheDocument();
    });

    test('successfully changes timezone', async () => {
      const user = userEvent.setup();
      const updatedUser = { ...mockUser, preferred_timezone: 'Asia/Tokyo' };
      authService.updateTimezone.mockResolvedValue({
        success: true,
        user: updatedUser
      });
      
      renderComponent();
      
      const changeTimezoneButton = screen.getByTestId('change-timezone-button');
      await user.click(changeTimezoneButton);
      
      const timezoneSelect = screen.getByTestId('timezone-select');
      const updateButton = screen.getByTestId('update-timezone-button');
      
      await user.selectOptions(timezoneSelect, 'Asia/Tokyo');
      await user.click(updateButton);
      
      await waitFor(() => {
        expect(authService.updateTimezone).toHaveBeenCalledWith(1, 'Asia/Tokyo');
      });
      
      await waitFor(() => {
        expect(mockUpdateUser).toHaveBeenCalledWith(updatedUser);
        expect(screen.getByText('Timezone updated successfully!')).toBeInTheDocument();
      });
      
      expect(screen.queryByTestId('timezone-section')).not.toBeInTheDocument();
    });

    test('handles timezone update error', async () => {
      const user = userEvent.setup();
      const errorMessage = 'Failed to update timezone';
      authService.updateTimezone.mockRejectedValue(new Error(errorMessage));
      
      renderComponent();
      
      const changeTimezoneButton = screen.getByTestId('change-timezone-button');
      await user.click(changeTimezoneButton);
      
      const timezoneSelect = screen.getByTestId('timezone-select');
      const updateButton = screen.getByTestId('update-timezone-button');
      
      await user.selectOptions(timezoneSelect, 'Europe/London');
      await user.click(updateButton);
      
      await waitFor(() => {
        expect(authService.updateTimezone).toHaveBeenCalledWith(1, 'Europe/London');
      });
      
      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
      
      // Form should still be visible after error
      expect(screen.getByTestId('timezone-section')).toBeInTheDocument();
    });

    test('clears message when opening timezone change form', async () => {
      const user = userEvent.setup();
      authService.updateTimezone.mockRejectedValue(new Error('Some error'));
      
      renderComponent();
      
      // First, create an error message
      const changeTimezoneButton = screen.getByTestId('change-timezone-button');
      await user.click(changeTimezoneButton);
      
      const updateButton = screen.getByTestId('update-timezone-button');
      await user.click(updateButton);
      
      await waitFor(() => {
        expect(screen.getByText('Some error')).toBeInTheDocument();
      });
      
      // Cancel and reopen - message should be cleared
      const cancelButton = screen.getByTestId('cancel-timezone-button');
      await user.click(cancelButton);
      
      await user.click(changeTimezoneButton);
      
      expect(screen.queryByText('Some error')).not.toBeInTheDocument();
    });

    test('resets selected timezone when canceling', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const changeTimezoneButton = screen.getByTestId('change-timezone-button');
      await user.click(changeTimezoneButton);
      
      const timezoneSelect = screen.getByTestId('timezone-select');
      
      // Initially should show user's current timezone
      expect(timezoneSelect.value).toBe('America/New_York');
      
      // Change selection
      await user.selectOptions(timezoneSelect, 'Asia/Tokyo');
      expect(timezoneSelect.value).toBe('Asia/Tokyo');
      
      // Cancel - should reset to original
      const cancelButton = screen.getByTestId('cancel-timezone-button');
      await user.click(cancelButton);
      
      // Open again and check if reset
      await user.click(changeTimezoneButton);
      const newTimezoneSelect = screen.getByTestId('timezone-select');
      expect(newTimezoneSelect.value).toBe('America/New_York');
    });
  });
});

// Add CSS classes helper for testing
const addStylesForTesting = () => {
  const style = document.createElement('style');
  style.textContent = `
    .message { }
    .success { }
    .error { }
    .loading { }
    .dashboard { }
    .btn { }
    .btn-primary { }
    .btn-secondary { }
  `;
  document.head.appendChild(style);
};

beforeAll(() => {
  addStylesForTesting();
});
