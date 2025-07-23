import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import AuthProvider from '../context/AuthContext';
import LoginRegister from '../components/LoginRegister';
import { authService } from '../services/api';

// Mock the API service
jest.mock('../services/api', () => ({
  authService: {
    login: jest.fn(),
    register: jest.fn(),
  },
  timezoneService: {
    getTimezones: () => ['UTC', 'EST', 'PST', 'GMT']
  }
}));

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        {component}
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('LoginRegister Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  test('renders login form by default', () => {
    renderWithProviders(<LoginRegister />);
    
    expect(screen.getByText('Welcome back! Please sign in.')).toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  test('toggles to registration form', () => {
    renderWithProviders(<LoginRegister />);
    
    fireEvent.click(screen.getByText('Create Account'));
    
    expect(screen.getByText('Create your account to get started.')).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/preferred timezone/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  test('validates required fields on login', async () => {
    renderWithProviders(<LoginRegister />);
    
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    
    await waitFor(() => {
      expect(screen.getByText('Username is required')).toBeInTheDocument();
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });
  });

  test('validates username format', async () => {
    renderWithProviders(<LoginRegister />);
    
    fireEvent.change(screen.getByLabelText(/username/i), {
      target: { value: 'ab' }
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    
    await waitFor(() => {
      expect(screen.getByText('Username must be at least 3 characters')).toBeInTheDocument();
    });
  });

  test('validates password strength on registration', async () => {
    renderWithProviders(<LoginRegister />);
    
    fireEvent.click(screen.getByText('Create Account'));
    
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'weak' }
    });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    
    await waitFor(() => {
      expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    });
  });

  test('handles successful login', async () => {
    const mockUser = { id: 1, name: 'Test User', username: 'testuser', preferred_timezone: 'UTC' };
    authService.login.mockResolvedValue({
      user: mockUser,
      token: 'mock-token'
    });

    renderWithProviders(<LoginRegister />);
    
    fireEvent.change(screen.getByLabelText(/username/i), {
      target: { value: 'testuser' }
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'TestPassword123' }
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    
    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith({
        username: 'testuser',
        password: 'TestPassword123'
      });
    });
  });

  test('shows appropriate error for username not found', async () => {
    authService.login.mockRejectedValue(new Error('Username not found. Please check your username or register a new account.'));

    renderWithProviders(<LoginRegister />);
    
    fireEvent.change(screen.getByLabelText(/username/i), {
      target: { value: 'nonexistentuser' }
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'somepassword' }
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    
    await waitFor(() => {
      expect(screen.getByText('Username not found. Please check your username or register a new account.')).toBeInTheDocument();
    });
  });

  test('shows appropriate error for incorrect password', async () => {
    authService.login.mockRejectedValue(new Error('Incorrect password. Please try again.'));

    renderWithProviders(<LoginRegister />);
    
    fireEvent.change(screen.getByLabelText(/username/i), {
      target: { value: 'testuser' }
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'wrongpassword' }
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    
    await waitFor(() => {
      expect(screen.getByText('Incorrect password. Please try again.')).toBeInTheDocument();
    });
  });

  test('shows error when name is missing on registration', async () => {
    renderWithProviders(<LoginRegister />);
    fireEvent.click(screen.getByText('Create Account'));
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeInTheDocument();
    });
  });

  test('shows error when name is too short on registration', async () => {
    renderWithProviders(<LoginRegister />);
    fireEvent.click(screen.getByText('Create Account'));
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'A' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText('Name must be at least 2 characters')).toBeInTheDocument();
    });
  });

  test('clears error when user starts typing in name field', async () => {
    renderWithProviders(<LoginRegister />);
    fireEvent.click(screen.getByText('Create Account'));
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeInTheDocument();
    });
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'John' } });
    expect(screen.queryByText('Name is required')).not.toBeInTheDocument();
  });

  test('shows error when passwords do not match on registration', async () => {
    renderWithProviders(<LoginRegister />);
    fireEvent.click(screen.getByText('Create Account'));
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'Password123' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'Password321' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    });
  });

  test('shows error when timezone is not selected on registration', async () => {
    renderWithProviders(<LoginRegister />);
    fireEvent.click(screen.getByText('Create Account'));
    fireEvent.change(screen.getByLabelText(/preferred timezone/i), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText('Please select a timezone')).toBeInTheDocument();
    });
  });

  test('shows success message on successful registration', async () => {
    authService.register.mockResolvedValue({ user: { id: 2, name: 'New User', username: 'newuser', preferred_timezone: 'UTC' }, token: 'mock-token' });
    renderWithProviders(<LoginRegister />);
    fireEvent.click(screen.getByText('Create Account'));
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'New User' } });
    fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'newuser' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'Password123' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'Password123' } });
    fireEvent.change(screen.getByLabelText(/preferred timezone/i), { target: { value: 'UTC' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(authService.register).toHaveBeenCalled();
      expect(screen.getByText('Registration successful!')).toBeInTheDocument();
    });
  });
});