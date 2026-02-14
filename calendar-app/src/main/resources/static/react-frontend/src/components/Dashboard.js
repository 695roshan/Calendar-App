import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService, timezoneService } from '../services/api';

const Dashboard = () => {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [showTimezoneChange, setShowTimezoneChange] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [selectedTimezone, setSelectedTimezone] = useState(user?.preferred_timezone || 'UTC');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [timezoneLoading, setTimezoneLoading] = useState(false);

  const timezones = timezoneService.getDetailedTimezones();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMessage('');

    // Check if all fields are filled
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      setMessage('All fields are required');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage('New passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setMessage('New password must be at least 8 characters');
      return;
    }

    setLoading(true);

    try {
      await authService.changePassword(
        user.id,
        passwordData.currentPassword,
        passwordData.newPassword
      );
      
      setMessage('Password changed successfully!');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      setShowPasswordChange(false);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTimezoneChange = async (e) => {
    e.preventDefault();
    setMessage('');
    setTimezoneLoading(true);

    try {
      const result = await authService.updateTimezone(user.id, selectedTimezone);
      
      if (result.success) {
        updateUser(result.user);
        setMessage('Timezone updated successfully!');
        setShowTimezoneChange(false);
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setTimezoneLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <div className="dashboard" data-testid="dashboard">
      <div className="dashboard-header" data-testid="dashboard-header">
        <h1 className="welcome-text" data-testid="welcome-message">Welcome, {user.name}!</h1>
        <div className="header-buttons">
          <button 
            onClick={() => navigate('/calendar')} 
            className="btn btn-primary"
            data-testid="calendar-button"
          >
            Calendar
          </button>
          <button onClick={handleLogout} className="btn btn-secondary" data-testid="logout-button">
            Logout
          </button>
        </div>
      </div>

      <div className="user-info" data-testid="user-info">
        <h3>Your Profile</h3>
        <div className="user-detail" data-testid="user-name"><strong>Name:</strong> {user.name}</div>
        <div className="user-detail" data-testid="user-username"><strong>Username:</strong> {user.username}</div>
        <div className="user-detail" data-testid="user-timezone">
          <strong>Timezone:</strong> {user.preferred_timezone}
          <button 
            onClick={() => {
              setShowTimezoneChange(true);
              setSelectedTimezone(user.preferred_timezone);
              setMessage('');
            }} 
            className="btn btn-sm btn-outline"
            style={{ marginLeft: '10px', fontSize: '12px', padding: '4px 8px' }}
            data-testid="change-timezone-button"
          >
            Change
          </button>
        </div>
      </div>

      {message && (
        <div className={`message ${message.includes('successfully') ? 'success' : 'error'}`} data-testid="message">
          {message}
        </div>
      )}

      {showTimezoneChange && (
        <div className="timezone-section" data-testid="timezone-section" style={{ marginBottom: '2rem' }}>
          <form onSubmit={handleTimezoneChange} className="auth-form" data-testid="timezone-form">
            <h3>Change Timezone</h3>
            
            <div className="form-group">
              <label htmlFor="timezone" className="form-label">Select Timezone</label>
              <select
                id="timezone"
                name="timezone"
                value={selectedTimezone}
                onChange={(e) => setSelectedTimezone(e.target.value)}
                className="form-input"
                required
                data-testid="timezone-select"
              >
                {timezones.map(timezone => (
                  <option key={timezone.value} value={timezone.value}>
                    {timezone.label}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button type="submit" disabled={timezoneLoading} className="btn btn-primary" data-testid="update-timezone-button">
                {timezoneLoading ? <span className="loading" role="generic" aria-label="loading"></span> : 'Update Timezone'}
              </button>
              <button 
                type="button" 
                onClick={() => {
                  setShowTimezoneChange(false);
                  setSelectedTimezone(user.preferred_timezone);
                  setMessage('');
                }} 
                className="btn btn-secondary"
                data-testid="cancel-timezone-button"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="password-section" data-testid="password-section">
        {!showPasswordChange ? (
          <button 
            onClick={() => setShowPasswordChange(true)} 
            className="btn btn-primary"
            data-testid="change-password-button"
          >
            Change Password
          </button>
        ) : (
          <form onSubmit={handlePasswordChange} className="auth-form" data-testid="password-form">
            <h3>Change Password</h3>
            
            <div className="form-group">
              <label htmlFor="currentPassword" className="form-label">Current Password</label>
              <input
                type="password"
                id="currentPassword"
                name="currentPassword"
                value={passwordData.currentPassword}
                onChange={handleInputChange}
                className="form-input"
                placeholder="Enter current password"
                required
                data-testid="current-password-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="newPassword" className="form-label">New Password</label>
              <input
                type="password"
                id="newPassword"
                name="newPassword"
                value={passwordData.newPassword}
                onChange={handleInputChange}
                className="form-input"
                placeholder="Enter new password"
                required
                data-testid="new-password-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword" className="form-label">Confirm New Password</label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={passwordData.confirmPassword}
                onChange={handleInputChange}
                className="form-input"
                placeholder="Confirm new password"
                required
                data-testid="confirm-password-input"
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button type="submit" disabled={loading} className="btn btn-primary" data-testid="update-password-button">
                {loading ? <span className="loading" role="generic" aria-label="loading"></span> : 'Update Password'}
              </button>
              <button 
                type="button" 
                onClick={() => {
                  setShowPasswordChange(false);
                  setPasswordData({
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: ''
                  });
                  setMessage('');
                }} 
                className="btn btn-secondary"
                data-testid="cancel-password-button"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
