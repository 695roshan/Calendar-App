import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LoginRegister from '../components/LoginRegister';
import Dashboard from '../components/Dashboard';
import AuthProvider from '../context/AuthContext';

// Mock the components
jest.mock('../components/LoginRegister', () => {
  return function MockLoginRegister() {
    return <div>Login Register Component</div>;
  };
});

jest.mock('../components/Dashboard', () => {
  return function MockDashboard() {
    return <div>Dashboard Component</div>;
  };
});

describe('App Component', () => {
  test('renders without crashing', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <div className="App">
            <LoginRegister />
          </div>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText('Login Register Component')).toBeInTheDocument();
  });
});
