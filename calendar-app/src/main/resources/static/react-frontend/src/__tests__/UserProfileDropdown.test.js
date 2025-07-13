import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import UserProfileDropdown from '../components/UserProfileDropdown';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';

// Mock the context and services
jest.mock('../context/AuthContext');
jest.mock('../services/api');

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

// Mock CSS import
jest.mock('../components/UserProfileDropdown.css', () => ({}));

describe('UserProfileDropdown', () => {
  const mockUser = {
    id: 1,
    name: 'John Doe',
    username: 'john.doe@example.com'
  };
  
  const mockLogout = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({
      user: mockUser,
      logout: mockLogout
    });
  });

  const renderComponent = () => {
    return render(
      <BrowserRouter>
        <UserProfileDropdown />
      </BrowserRouter>
    );
  };

  describe('Initial Rendering', () => {
    test('renders profile button with user initials', () => {
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      expect(profileButton).toBeInTheDocument();
      expect(screen.getByText('JD')).toBeInTheDocument();
    });

    test('shows single initial for single name', () => {
      useAuth.mockReturnValue({
        user: { ...mockUser, name: 'John' },
        logout: mockLogout
      });
      
      renderComponent();
      expect(screen.getByText('J')).toBeInTheDocument();
    });

    test('shows U for missing user name', () => {
      useAuth.mockReturnValue({
        user: { ...mockUser, name: undefined },
        logout: mockLogout
      });
      
      renderComponent();
      expect(screen.getByText('U')).toBeInTheDocument();
    });

    test('does not show dropdown menu initially', () => {
      renderComponent();
      
      expect(screen.queryByText('View Profile')).not.toBeInTheDocument();
      expect(screen.queryByText('Change Password')).not.toBeInTheDocument();
      expect(screen.queryByText('Logout')).not.toBeInTheDocument();
    });
  });

  describe('Dropdown Menu', () => {
    test('opens dropdown menu when profile button is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      expect(screen.getByText('View Profile')).toBeInTheDocument();
      expect(screen.getByText('Change Password')).toBeInTheDocument();
      expect(screen.getByText('Logout')).toBeInTheDocument();
    });

    test('displays user information in dropdown header', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('john.doe@example.com')).toBeInTheDocument();
    });

    test('closes dropdown menu when clicked again', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      
      // Open dropdown
      await user.click(profileButton);
      expect(screen.getByText('View Profile')).toBeInTheDocument();
      
      // Close dropdown
      await user.click(profileButton);
      expect(screen.queryByText('View Profile')).not.toBeInTheDocument();
    });

    test('closes dropdown when clicking outside', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      expect(screen.getByText('View Profile')).toBeInTheDocument();
      
      // Click outside
      fireEvent.mouseDown(document.body);
      
      await waitFor(() => {
        expect(screen.queryByText('View Profile')).not.toBeInTheDocument();
      });
    });
  });

  describe('Navigation', () => {
    test('navigates to dashboard when View Profile is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      const viewProfileButton = screen.getByText('View Profile');
      await user.click(viewProfileButton);
      
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    });

    test('logs out and navigates to login when Logout is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      const logoutButton = screen.getByText('Logout');
      await user.click(logoutButton);
      
      expect(mockLogout).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });
  });

  describe('Password Change Modal', () => {
    test('opens password change modal when button is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      const changePasswordButton = screen.getByText('Change Password');
      await user.click(changePasswordButton);
      
      expect(screen.getByText('Change Password')).toBeInTheDocument();
      expect(screen.getByLabelText('Current Password')).toBeInTheDocument();
      expect(screen.getByLabelText('New Password')).toBeInTheDocument();
      expect(screen.getByLabelText('Confirm New Password')).toBeInTheDocument();
    });

    test('closes modal when close button is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      const changePasswordButton = screen.getByText('Change Password');
      await user.click(changePasswordButton);
      
      const closeButton = screen.getByText('×');
      await user.click(closeButton);
      
      expect(screen.queryByLabelText('Current Password')).not.toBeInTheDocument();
    });

    test('closes modal when cancel button is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      const changePasswordButton = screen.getByText('Change Password');
      await user.click(changePasswordButton);
      
      const cancelButton = screen.getByText('Cancel');
      await user.click(cancelButton);
      
      expect(screen.queryByLabelText('Current Password')).not.toBeInTheDocument();
    });

    test('shows error when passwords do not match', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      const changePasswordButton = screen.getByText('Change Password');
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByText('Update Password');
      
      await user.type(currentPassword, 'oldpassword');
      await user.type(newPassword, 'newpassword123');
      await user.type(confirmPassword, 'differentpassword');
      await user.click(submitButton);
      
      expect(screen.getByText('New passwords do not match')).toBeInTheDocument();
    });

    test('shows error when new password is too short', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      const changePasswordButton = screen.getByText('Change Password');
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByText('Update Password');
      
      await user.type(currentPassword, 'oldpassword');
      await user.type(newPassword, '123');
      await user.type(confirmPassword, '123');
      await user.click(submitButton);
      
      expect(screen.getByText('New password must be at least 8 characters')).toBeInTheDocument();
    });

    test('successfully changes password', async () => {
      const user = userEvent.setup();
      authService.changePassword.mockResolvedValue({});
      
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      const changePasswordButton = screen.getByText('Change Password');
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByText('Update Password');
      
      await user.type(currentPassword, 'oldpassword');
      await user.type(newPassword, 'newpassword123');
      await user.type(confirmPassword, 'newpassword123');
      await user.click(submitButton);
      
      await waitFor(() => {
        expect(authService.changePassword).toHaveBeenCalledWith(
          1,
          'oldpassword',
          'newpassword123'
        );
      });
      
      await waitFor(() => {
        expect(screen.getByText('Password changed successfully!')).toBeInTheDocument();
      });

      // Verify form is cleared after success
      expect(screen.getByLabelText('Current Password')).toHaveValue('');
      expect(screen.getByLabelText('New Password')).toHaveValue('');
      expect(screen.getByLabelText('Confirm New Password')).toHaveValue('');
    });

    test('handles password change error', async () => {
      const user = userEvent.setup();
      const errorMessage = 'Current password is incorrect';
      authService.changePassword.mockRejectedValue(new Error(errorMessage));
      
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      const changePasswordButton = screen.getByText('Change Password');
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByText('Update Password');
      
      await user.type(currentPassword, 'wrongpassword');
      await user.type(newPassword, 'newpassword123');
      await user.type(confirmPassword, 'newpassword123');
      await user.click(submitButton);
      
      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });

    test('shows loading state during password change', async () => {
      const user = userEvent.setup();
      authService.changePassword.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
      
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      const changePasswordButton = screen.getByText('Change Password');
      await user.click(changePasswordButton);
      
      const currentPassword = screen.getByLabelText('Current Password');
      const newPassword = screen.getByLabelText('New Password');
      const confirmPassword = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByText('Update Password');
      
      await user.type(currentPassword, 'oldpassword');
      await user.type(newPassword, 'newpassword123');
      await user.type(confirmPassword, 'newpassword123');
      await user.click(submitButton);
      
      expect(screen.getByText('Updating...')).toBeInTheDocument();
      expect(submitButton).toBeDisabled();
    });

    test('clears form data when modal is closed', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      const changePasswordButton = screen.getByText('Change Password');
      await user.click(changePasswordButton);
      
      // Wait for modal to be open and type in the form
      await waitFor(() => {
        expect(screen.getByLabelText('Current Password')).toBeInTheDocument();
      });
      
      const currentPassword = screen.getByLabelText('Current Password');
      await user.type(currentPassword, 'test');
      
      expect(currentPassword.value).toBe('test');
      
      const closeButton = screen.getByText('×');
      await user.click(closeButton);
      
      // Wait for modal to close
      await waitFor(() => {
        expect(screen.queryByLabelText('Current Password')).not.toBeInTheDocument();
      });
      
      // Reopen modal by first opening dropdown, then clicking password change
      await user.click(profileButton);
      await waitFor(() => {
        expect(screen.getByText('Change Password')).toBeInTheDocument();
      });
      
      await user.click(screen.getByText('Change Password'));
      
      // Check that the form is cleared
      await waitFor(() => {
        const newCurrentPassword = screen.getByLabelText('Current Password');
        expect(newCurrentPassword.value).toBe('');
      });
    });
  });

  describe('Accessibility', () => {
    test('profile button has proper aria-label', () => {
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      expect(profileButton).toHaveAttribute('aria-label', 'User menu');
    });

    test('form inputs have proper labels', async () => {
      const user = userEvent.setup();
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      await user.click(profileButton);
      
      const changePasswordButton = screen.getByText('Change Password');
      await user.click(changePasswordButton);
      
      expect(screen.getByLabelText('Current Password')).toBeInTheDocument();
      expect(screen.getByLabelText('New Password')).toBeInTheDocument();
      expect(screen.getByLabelText('Confirm New Password')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    test('handles missing user gracefully', () => {
      useAuth.mockReturnValue({
        user: null,
        logout: mockLogout
      });
      
      renderComponent();
      
      const profileButton = screen.getByRole('button', { name: /user menu/i });
      expect(profileButton).toBeInTheDocument();
      expect(screen.getByText('U')).toBeInTheDocument();
    });

    test('handles user with empty name', () => {
      useAuth.mockReturnValue({
        user: { ...mockUser, name: '' },
        logout: mockLogout
      });
      
      renderComponent();
      expect(screen.getByText('U')).toBeInTheDocument();
    });

    test('handles very long names by limiting initials', () => {
      useAuth.mockReturnValue({
        user: { ...mockUser, name: 'Very Long First Name Very Long Last Name' },
        logout: mockLogout
      });
      
      renderComponent();
      expect(screen.getByText('VL')).toBeInTheDocument();
    });
  });
});
