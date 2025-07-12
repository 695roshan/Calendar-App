import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import Dashboard from '../components/Dashboard';
import { authService } from '../services/api';

// Mock the API service
jest.mock('../services/api', () => ({
  authService: {
    changePassword: jest.fn(),
  }
}));

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

// Mock AuthContext with a logged-in user
const mockUser = {
  id: 1,
  name: 'Test User',
  username: 'testuser',
  preferred_timezone: 'UTC'
};

const MockAuthProvider = ({ children }) => {
  const mockAuthValue = {
    user: mockUser,
    isAuthenticated: true,
    logout: jest.fn(() => mockNavigate('/login')),
    updateUser: jest.fn()
  };

  return (
    <AuthContext.Provider value={mockAuthValue}>
      {children}
    </AuthContext.Provider>
  );
};

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <MockAuthProvider>
        {component}
      </MockAuthProvider>
    </BrowserRouter>
  );
};

describe('Dashboard Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders user information', () => {
    renderWithProviders(<Dashboard />);
    
    expect(screen.getByText('Welcome, Test User!')).toBeInTheDocument();
    expect(screen.getByText('testuser')).toBeInTheDocument();
    expect(screen.getByText('UTC')).toBeInTheDocument();
  });

  test('shows change password form when button clicked', () => {
    renderWithProviders(<Dashboard />);
    
    fireEvent.click(screen.getByText('Change Password'));
    
    expect(screen.getByLabelText(/current password/i)).toBeInTheDocument();
    expect(screen.getByLabelText('New Password')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirm New Password')).toBeInTheDocument();
  });

  test('validates password confirmation', async () => {
    renderWithProviders(<Dashboard />);
    
    fireEvent.click(screen.getByText('Change Password'));
    
    fireEvent.change(screen.getByLabelText(/current password/i), {
      target: { value: 'oldpassword' }
    });
    fireEvent.change(screen.getByLabelText('New Password'), {
      target: { value: 'newpassword123' }
    });
    fireEvent.change(screen.getByLabelText('Confirm New Password'), {
      target: { value: 'differentpassword' }
    });
    
    fireEvent.click(screen.getByRole('button', { name: /update password/i }));
    
    await waitFor(() => {
      expect(screen.getByText('New passwords do not match')).toBeInTheDocument();
    });
  });
});
