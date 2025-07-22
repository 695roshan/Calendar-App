import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { eventService, eventUserService, authService } from '../services/api';
import { convertFromUTC } from '../utils/timezone';
import './SharedEventView.css';

const SharedEventView = () => {
  const { shareToken } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [isJoining, setIsJoining] = useState(false);
  const [hasJoined, setHasJoined] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [eventOwner, setEventOwner] = useState(null);

  const loadSharedEvent = useCallback(async () => {
    try {
      const sharedEvent = await eventService.getEventByShareToken(shareToken);
      setEvent(sharedEvent);
      
      // Load owner information
      if (sharedEvent.owner_id) {
        try {
          const ownerData = await authService.getProfile(sharedEvent.owner_id);
          setEventOwner(ownerData);
        } catch (ownerError) {
          console.error('Error loading event owner:', ownerError);
          // Continue without owner info if it fails
        }
      }
    } catch (error) {
      console.error('Error loading shared event:', error);
      setError('Event not found or link is invalid');
    } finally {
      setLoading(false);
    }
  }, [shareToken]);

  const checkIfUserIsCollaborator = useCallback(async () => {
    if (!user || !event) return;
    
    try {
      // Check if current user is already a collaborator
      const collaborators = await eventUserService.getEventCollaborators(event.event_id);
      const isCollaborator = collaborators.some(collab => collab.user_id === user.id);
      setHasJoined(isCollaborator);
    } catch (error) {
      console.error('Error checking collaborator status:', error);
    }
  }, [user, event]);

  useEffect(() => {
    if (shareToken) {
      loadSharedEvent();
    }
  }, [shareToken, loadSharedEvent]);

  useEffect(() => {
    if (event && user) {
      checkIfUserIsCollaborator();
    }
  }, [event, user, checkIfUserIsCollaborator]);

  const handleJoinEvent = async () => {
    if (!user || !event) {
      setJoinError('You must be logged in to join this event');
      return;
    }

    if (event.owner_id === user.id) {
      setJoinError('You are the owner of this event');
      return;
    }

    setIsJoining(true);
    setJoinError('');

    try {
      // Add user as a collaborator with view permissions
      await eventUserService.addCollaborator(event.event_id, user.id, false);
      setHasJoined(true);
      setJoinError('');
    } catch (error) {
      console.error('Error joining event:', error);
      setJoinError('Failed to join event. You might already be a collaborator.');
    } finally {
      setIsJoining(false);
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '';
    
    try {
      // Convert from UTC to user's local timezone
      const converted = convertFromUTC(dateString, userTimezone);
      return converted.toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short'
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return new Date(dateString).toLocaleString();
    }
  };

  const formatDuration = () => {
    if (!event) return '';
    
    try {
      const start = convertFromUTC(event.start_date, userTimezone);
      const end = convertFromUTC(event.end_date, userTimezone);
      const durationMs = end.getTime() - start.getTime();
      const hours = Math.floor(durationMs / (1000 * 60 * 60));
      const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
      
      if (hours === 0) {
        return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
      } else if (minutes === 0) {
        return `${hours} hour${hours !== 1 ? 's' : ''}`;
      } else {
        return `${hours} hour${hours !== 1 ? 's' : ''} ${minutes} minute${minutes !== 1 ? 's' : ''}`;
      }
    } catch (error) {
      return '';
    }
  };

  const getRepeatText = (repeat) => {
    const repeatMap = {
      'NONE': 'Does not repeat',
      'HOURLY': 'Repeats hourly',
      'DAILY': 'Repeats daily',
      'WEEKLY': 'Repeats weekly',
      'MONTHLY': 'Repeats monthly',
      'YEARLY': 'Repeats yearly'
    };
    return repeatMap[repeat] || 'Does not repeat';
  };

  if (loading) {
    return (
      <div className="shared-event-container">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading shared event...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="shared-event-container">
        <div className="error-state">
          <div className="error-icon">⚠️</div>
          <h2>Event Not Found</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/')} className="btn btn-primary">
            Go to Calendar
          </button>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="shared-event-container">
        <div className="error-state">
          <div className="error-icon">📅</div>
          <h2>No Event Found</h2>
          <p>The shared event could not be loaded.</p>
          <button onClick={() => navigate('/')} className="btn btn-primary">
            Go to Calendar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="shared-event-container">
      <div className="shared-event-card">
        <div className="event-header">
          <div className="event-color-indicator" style={{ backgroundColor: event.color || '#6366f1' }}></div>
          <div className="event-header-content">
            <h1 className="event-title">{event.title}</h1>
            <p className="shared-event-label">Shared Event</p>
          </div>
        </div>

        <div className="event-details">
          <div className="detail-group">
            {eventOwner && (
              <div className="detail-item">
                <div className="detail-icon">👤</div>
                <div className="detail-content">
                  <div className="detail-label">Event Owner</div>
                  <div className="detail-value">{eventOwner.name || eventOwner.username}</div>
                </div>
              </div>
            )}

            <div className="detail-item">
              <div className="detail-icon">📅</div>
              <div className="detail-content">
                <div className="detail-label">Date & Time</div>
                <div className="detail-value">
                  {event.is_all_day ? (
                    <div>
                      <div>All day</div>
                      <div className="date-text">
                        {formatDateTime(event.start_date).split(',')[1]?.trim()} {/* Just the date part */}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div>{formatDateTime(event.start_date)}</div>
                      <div className="secondary-text">
                        Duration: {formatDuration()}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {event.location && (
              <div className="detail-item">
                <div className="detail-icon">📍</div>
                <div className="detail-content">
                  <div className="detail-label">Location</div>
                  <div className="detail-value">{event.location}</div>
                </div>
              </div>
            )}

            {event.description && (
              <div className="detail-item">
                <div className="detail-icon">📝</div>
                <div className="detail-content">
                  <div className="detail-label">Description</div>
                  <div className="detail-value">{event.description}</div>
                </div>
              </div>
            )}

            {event.tag && (
              <div className="detail-item">
                <div className="detail-icon">🏷️</div>
                <div className="detail-content">
                  <div className="detail-label">Tag</div>
                  <div className="detail-value">
                    <span className="tag-badge">{event.tag}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="detail-item">
              <div className="detail-icon">🔄</div>
              <div className="detail-content">
                <div className="detail-label">Repeat</div>
                <div className="detail-value">{getRepeatText(event.repeat)}</div>
              </div>
            </div>

            <div className="detail-item">
              <div className="detail-icon">🌍</div>
              <div className="detail-content">
                <div className="detail-label">Your Timezone</div>
                <div className="detail-value">
                  {userTimezone}
                  <div className="secondary-text">
                    Times are automatically converted to your local timezone
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="event-actions">
          <div className="primary-actions">
            {user ? (
              hasJoined ? (
                <div className="join-status">
                  <span className="join-success">✅ You've joined this event!</span>
                  <button onClick={() => navigate('/calendar')} className="btn btn-primary">
                    View in Calendar
                  </button>
                </div>
              ) : event.owner_id === user.id ? (
                <div className="owner-status">
                  <span className="owner-badge">👑 You own this event</span>
                  <button onClick={() => navigate('/calendar')} className="btn btn-primary">
                    View in Calendar
                  </button>
                </div>
              ) : (
                <div className="join-section">
                  <button 
                    onClick={handleJoinEvent} 
                    disabled={isJoining}
                    className="btn btn-success"
                  >
                    {isJoining ? 'Joining...' : '📅 Join Event'}
                  </button>
                  <button onClick={() => navigate('/calendar')} className="btn btn-primary">
                    Open Calendar App
                  </button>
                </div>
              )
            ) : (
              <div className="login-prompt">
                <p>Login to join this event and add it to your calendar</p>
                <button onClick={() => navigate('/login')} className="btn btn-primary">
                  Login
                </button>
              </div>
            )}
          </div>
          
          <div className="secondary-actions">
            <button onClick={() => window.history.back()} className="btn btn-secondary">
              Go Back
            </button>
          </div>
          
          {joinError && (
            <div className="error-message">
              {joinError}
            </div>
          )}
        </div>

        <div className="share-info">
          <p className="info-text">
            📤 This event was shared with you. Times are displayed in your local timezone ({userTimezone}).
            {user && !hasJoined && event.owner_id !== user.id && (
              <span className="join-hint"> Click "Join Event" to add it to your calendar.</span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

export default SharedEventView;
