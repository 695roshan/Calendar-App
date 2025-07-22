import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { eventService, eventUserService, authService } from '../services/api';
import './EventSharingModal.css';

const EventSharingModal = ({ event, onClose, onCollaboratorsUpdated }) => {
  const { user } = useAuth();
  const [shareLink, setShareLink] = useState('');
  const [collaborators, setCollaborators] = useState([]);
  const [pendingPermissionChanges, setPendingPermissionChanges] = useState({}); // Track pending changes
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePermission, setInvitePermission] = useState('view');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false); // Track saving state
  const [error, setError] = useState('');
  const [allUsers, setAllUsers] = useState([]);

  const generateShareLink = useCallback(async () => {
    try {
      const response = await eventService.generateShareableLink(event.event_id);
      setShareLink(`${window.location.origin}${response.shareableLink}`);
    } catch (error) {
      console.error('Error generating share link:', error);
      setError('Failed to generate share link');
    }
  }, [event]);

  const loadCollaborators = useCallback(async () => {
    try {
      const eventCollaborators = await eventUserService.getEventCollaborators(event.event_id);
      
      // Get user details for each collaborator
      const collaboratorsWithDetails = await Promise.all(
        eventCollaborators.map(async (collab) => {
          try {
            const userProfile = await authService.getProfile(collab.user_id);
            return {
              ...collab,
              name: userProfile.name,
              username: userProfile.username,
              preferred_timezone: userProfile.preferred_timezone
            };
          } catch (error) {
            // If we can't get user details, use basic info
            return {
              ...collab,
              name: `User ${collab.user_id}`,
              username: `user${collab.user_id}`,
              preferred_timezone: 'UTC'
            };
          }
        })
      );
      
      setCollaborators(collaboratorsWithDetails);
    } catch (error) {
      console.error('Error loading collaborators:', error);
      setError('Failed to load collaborators');
    }
  }, [event]);

  const loadAllUsers = useCallback(async () => {
    try {
      // Get all users to allow selection for invitation
      const response = await fetch('/api/users');
      const users = await response.json();
      setAllUsers(users.filter(u => u.id !== user.id)); // Exclude current user
    } catch (error) {
      console.error('Error loading users:', error);
    }
  }, [user]);

  useEffect(() => {
    if (event) {
      generateShareLink();
      loadCollaborators();
      loadAllUsers();
    }
  }, [event, generateShareLink, loadCollaborators, loadAllUsers]);

  const handleInviteUser = async () => {
    if (!inviteEmail.trim()) {
      setError('Please enter a username or email');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Find user by username (since we're using username as identifier)
      const targetUser = allUsers.find(u => 
        u.username.toLowerCase() === inviteEmail.toLowerCase() ||
        u.name.toLowerCase().includes(inviteEmail.toLowerCase())
      );

      if (!targetUser) {
        setError('User not found');
        setLoading(false);
        return;
      }

      // Check if user is already a collaborator
      const existingCollaborator = collaborators.find(c => c.user_id === targetUser.id);
      if (existingCollaborator) {
        setError('User is already a collaborator');
        setLoading(false);
        return;
      }

      await eventUserService.addCollaborator(
        event.event_id,
        targetUser.id,
        invitePermission === 'edit'
      );

      setInviteEmail('');
      await loadCollaborators();
      
      if (onCollaboratorsUpdated) {
        onCollaboratorsUpdated();
      }
    } catch (error) {
      console.error('Error inviting user:', error);
      setError('Failed to invite user');
    }

    setLoading(false);
  };

  const handleUpdatePermission = (userId, canEdit) => {
    // Just track the change locally, don't save to database yet
    setPendingPermissionChanges(prev => ({
      ...prev,
      [userId]: canEdit
    }));
    
    // Update local collaborators state for immediate UI feedback
    setCollaborators(prev => prev.map(collab => 
      collab.user_id === userId 
        ? { ...collab, can_edit: canEdit }
        : collab
    ));
  };

  const handleSaveChanges = async () => {
    if (Object.keys(pendingPermissionChanges).length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      // Apply all pending permission changes
      for (const [userId, canEdit] of Object.entries(pendingPermissionChanges)) {
        await eventUserService.updateCollaboratorPermissions(event.event_id, parseInt(userId), canEdit);
      }
      
      // Clear pending changes
      setPendingPermissionChanges({});
      
      if (onCollaboratorsUpdated) {
        onCollaboratorsUpdated();
      }
      
      onClose();
    } catch (error) {
      console.error('Error saving permission changes:', error);
      setError('Failed to save permission changes');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveCollaborator = async (userId) => {
    try {
      await eventUserService.removeCollaborator(event.event_id, userId);
      await loadCollaborators();
      
      if (onCollaboratorsUpdated) {
        onCollaboratorsUpdated();
      }
    } catch (error) {
      console.error('Error removing collaborator:', error);
      setError('Failed to remove collaborator');
    }
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(shareLink);
    // Show temporary feedback
    const button = document.querySelector('.copy-button');
    const originalText = button.textContent;
    button.textContent = 'Copied!';
    button.classList.add('copied');
    setTimeout(() => {
      button.textContent = originalText;
      button.classList.remove('copied');
    }, 2000);
  };

  if (!event) return null;

  const isOwner = event.owner_id === user.id;

  return (
    <div className="modal-overlay">
      <div className="event-sharing-modal">
        <div className="modal-header">
          <h2>Share Event: {event.title}</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="modal-content">
          {/* Share Link Section */}
          <div className="share-section">
            <h3>Share Link</h3>
            <p>Anyone with this link can view the event in their preferred timezone.</p>
            <div className="share-link-container">
              <input
                type="text"
                value={shareLink}
                readOnly
                className="share-link-input"
              />
              <button
                onClick={copyShareLink}
                className="copy-button"
                title="Copy to clipboard"
              >
                Copy
              </button>
            </div>
          </div>

          {/* Collaborators Section */}
          <div className="collaborators-section">
            <h3>Collaborators</h3>
            
            {/* Add Collaborator */}
            {isOwner && (
              <div className="invite-section">
                <div className="invite-form">
                  <input
                    type="text"
                    placeholder="Enter username to invite"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="invite-input"
                    list="users-list"
                  />
                  <datalist id="users-list">
                    {allUsers.map(user => (
                      <option key={user.id} value={user.username}>
                        {user.name} ({user.username})
                      </option>
                    ))}
                  </datalist>
                  <select
                    value={invitePermission}
                    onChange={(e) => setInvitePermission(e.target.value)}
                    className="permission-select"
                  >
                    <option value="view">Can View</option>
                    <option value="edit">Can Edit</option>
                  </select>
                  <button
                    onClick={handleInviteUser}
                    disabled={loading}
                    className="invite-button"
                  >
                    {loading ? 'Inviting...' : 'Invite'}
                  </button>
                </div>
              </div>
            )}

            {/* Collaborators List */}
            <div className="collaborators-list">
              {collaborators.map((collaborator) => (
                <div key={collaborator.user_id} className="collaborator-item">
                  <div className="collaborator-info">
                    <div className="collaborator-details">
                      <span className="collaborator-name">{collaborator.name}</span>
                      <span className="collaborator-username">@{collaborator.username}</span>
                      <span className="collaborator-timezone">
                        Timezone: {collaborator.preferred_timezone}
                      </span>
                    </div>
                    <div className="collaborator-role">
                      {collaborator.user_id === event.owner_id ? (
                        <span className="owner-badge">Owner</span>
                      ) : (
                        <div className="permission-controls">
                          {isOwner ? (
                            <select
                              value={collaborator.can_edit ? 'edit' : 'view'}
                              onChange={(e) => handleUpdatePermission(
                                collaborator.user_id,
                                e.target.value === 'edit'
                              )}
                              className="permission-select small"
                            >
                              <option value="view">Can View</option>
                              <option value="edit">Can Edit</option>
                            </select>
                          ) : (
                            <span className={`permission-badge ${collaborator.can_edit ? 'edit' : 'view'}`}>
                              {collaborator.can_edit ? 'Can Edit' : 'Can View'}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  {isOwner && collaborator.user_id !== event.owner_id && (
                    <button
                      onClick={() => handleRemoveCollaborator(collaborator.user_id)}
                      className="remove-button"
                      title="Remove collaborator"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}

              {collaborators.length === 0 && (
                <p className="no-collaborators">No collaborators yet. Invite someone to collaborate!</p>
              )}
            </div>
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <div className="footer-actions">
            {Object.keys(pendingPermissionChanges).length > 0 && (
              <div className="pending-changes-indicator">
                <small>You have unsaved permission changes</small>
              </div>
            )}
            <button 
              onClick={handleSaveChanges} 
              className="btn btn-primary done-btn"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Done'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventSharingModal;
