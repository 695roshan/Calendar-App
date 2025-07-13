import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';
import './UserProfileDropdown.css';

const UserProfileDropdown = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMessage('');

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
      // Don't close the modal immediately - let user see success message
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const getUserInitials = () => {
    if (!user?.name) return 'U';
    return user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <div className="user-profile-dropdown" ref={dropdownRef} data-testid="user-profile-dropdown">
      <button 
        className="profile-trigger"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="User menu"
        data-testid="profile-trigger"
      >
        <div className="profile-avatar" data-testid="profile-avatar">
          {getUserInitials()}
        </div>
      </button>

      {isOpen && (
        <div className="dropdown-menu" data-testid="dropdown-menu">
          <div className="dropdown-header">
            <div className="user-info">
              <div className="user-name" data-testid="user-name">{user?.name}</div>
              <div className="user-email" data-testid="user-email">{user?.username}</div>
            </div>
          </div>

          <div className="dropdown-divider"></div>

          <button 
            className="dropdown-item"
            onClick={() => navigate('/dashboard')}
            data-testid="view-profile-button"
          >
            <span className="item-icon">👤</span>
            View Profile
          </button>

          <button 
            className="dropdown-item"
            onClick={() => {
              setShowPasswordChange(true);
              setIsOpen(false);
            }}
            data-testid="change-password-button"
          >
            <span className="item-icon">🔒</span>
            Change Password
          </button>

          <div className="dropdown-divider"></div>

          <button 
            className="dropdown-item logout-item"
            onClick={handleLogout}
            data-testid="logout-button"
          >
            <span className="item-icon">🚪</span>
            Logout
          </button>
        </div>
      )}

      {/* Password Change Modal */}
      {showPasswordChange && (
        <div className="password-modal-overlay" data-testid="password-modal-overlay">
          <div className="password-modal" data-testid="password-modal">
            <div className="modal-header">
              <h3>Change Password</h3>
              <button 
                className="close-btn"
                onClick={() => {
                  setShowPasswordChange(false);
                  setPasswordData({
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: ''
                  });
                  setMessage('');
                }}
                data-testid="close-modal-button"
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {message && (
              <div className={`message ${message.includes('successfully') ? 'success' : 'error'}`} data-testid="password-message">
                {message}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="password-form" data-testid="password-form">
              <div className="form-group">
                <label htmlFor="currentPassword">Current Password</label>
                <input
                  type="password"
                  id="currentPassword"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handleInputChange}
                  placeholder="Enter current password"
                  required
                  data-testid="current-password-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="newPassword">New Password</label>
                <input
                  type="password"
                  id="newPassword"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handleInputChange}
                  placeholder="Enter new password"
                  required
                  data-testid="new-password-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm New Password</label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="Confirm new password"
                  required
                  data-testid="confirm-password-input"
                />
              </div>

              <div className="modal-actions">
                <button type="submit" disabled={loading} className="btn btn-primary" data-testid="update-password-button">
                  {loading ? 'Updating...' : 'Update Password'}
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
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfileDropdown;
