import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { authService, eventUserService } from '../services/api';
import { 
  convertToUTC, 
  convertFromUTC, 
  formatDateTimeLocalInTimezone, 
  formatDateOnlyInTimezone,
  convertDateTimeLocalToUTC 
} from '../utils/timezone';
import './EventModal.css';

const EventModal = ({ event, date, onSave, onDelete, onClose, onShare, onCollaboratorsUpdated }) => {
  const { user } = useAuth();
  const userTimezone = user?.preferred_timezone || 'UTC';
  
  // Permission checks
  const isOwner = event?.owner_id === user?.id;
  const canEdit = event?.canEdit || isOwner || false;
  const isShared = event?.isShared || false;
  const isViewOnly = isShared && !canEdit;
  const isCollaborator = isShared && !isOwner && user;
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_date: '',
    end_date: '',
    location: '',
    tag: 'personal',
    repeat: 'NONE',
    is_all_day: false,
    color: '#6b73ff'
  });
  const [errors, setErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [eventOwner, setEventOwner] = useState(null);
  const [isLeavingEvent, setIsLeavingEvent] = useState(false);
  const titleInputRef = useRef(null);

  useEffect(() => {
    // Focus on title input when modal opens
    if (titleInputRef.current) {
      titleInputRef.current.focus();
    }

    // Handle escape key
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (event) {
      // Editing existing event - convert UTC dates to user timezone for display
      setFormData({
        title: event.title || '',
        description: event.description || '',
        start_date: event.is_all_day 
          ? (formatDateOnlyInTimezone(event.start_date, userTimezone) || formatDateOnly(new Date(event.start_date)))
          : (formatDateTimeLocalInTimezone(event.start_date, userTimezone) || formatDateTimeLocal(new Date(event.start_date))),
        end_date: event.is_all_day 
          ? (formatDateOnlyInTimezone(event.end_date, userTimezone) || formatDateOnly(new Date(event.end_date)))
          : (formatDateTimeLocalInTimezone(event.end_date, userTimezone) || formatDateTimeLocal(new Date(event.end_date))),
        location: event.location || '',
        tag: event.tag || 'personal',
        repeat: event.repeat || 'NONE',
        is_all_day: event.is_all_day || false,
        color: event.color || '#6b73ff'
      });

      // Fetch owner information if event exists and has owner_id
      if (event.owner_id && event.owner_id !== user?.id) {
        authService.getProfile(event.owner_id)
          .then(ownerData => {
            setEventOwner(ownerData);
          })
          .catch(error => {
            console.error('Failed to fetch event owner:', error);
            setEventOwner(null);
          });
      } else {
        setEventOwner(null);
      }
    } else if (date) {
      // Creating new event - handle both Date objects and time strings
      let startDate, endDate;
      
      if (typeof date === 'string') {
        // Time string from time slot click - already in user timezone format
        startDate = date;
        // Create end date by adding 1 hour
        const dateObj = new Date(date + (date.includes('T') ? '' : 'T00:00:00'));
        dateObj.setHours(dateObj.getHours() + 1);
        endDate = formatDateTimeLocal(dateObj);
      } else {
        // Date object - convert from system timezone to user timezone
        const startDateObj = convertFromUTC(date, userTimezone) || date;
        const endDateObj = new Date(startDateObj);
        endDateObj.setHours(startDateObj.getHours() + 1);
        
        startDate = formatDateTimeLocalInTimezone(startDateObj.toISOString(), userTimezone) || formatDateTimeLocal(startDateObj);
        endDate = formatDateTimeLocalInTimezone(endDateObj.toISOString(), userTimezone) || formatDateTimeLocal(endDateObj);
      }
      
      setFormData(prev => ({
        ...prev,
        start_date: startDate,
        end_date: endDate
      }));
    }
  }, [event, date, userTimezone, user?.id]);

  const formatDateTimeLocal = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const formatDateOnly = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatDateTimeForBackend = (dateTimeString) => {
    // Convert from "YYYY-MM-DDTHH:mm" to "YYYY-MM-DDTHH:mm:ss" if needed
    if (dateTimeString && dateTimeString.includes('T')) {
      // If it already has seconds, return as is
      if (dateTimeString.match(/\d{2}:\d{2}:\d{2}$/)) {
        return dateTimeString;
      }
      // If it only has hours:minutes, add :00 for seconds
      if (dateTimeString.match(/\d{2}:\d{2}$/)) {
        return dateTimeString + ':00';
      }
    }
    return dateTimeString;
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name === 'is_all_day') {
      // When toggling all-day, convert date formats appropriately
      setFormData(prev => {
        let newStartDate = prev.start_date;
        let newEndDate = prev.end_date;
        
        if (checked) {
          // Converting TO all-day: extract just the date part
          if (newStartDate && newStartDate.includes('T')) {
            newStartDate = newStartDate.split('T')[0];
          }
          if (newEndDate && newEndDate.includes('T')) {
            newEndDate = newEndDate.split('T')[0];
          }
        } else {
          // Converting FROM all-day: add default time if needed
          if (newStartDate && !newStartDate.includes('T')) {
            newStartDate = newStartDate + 'T09:00:00';
          }
          if (newEndDate && !newEndDate.includes('T')) {
            newEndDate = newEndDate + 'T10:00:00';
          }
        }
        
        return {
          ...prev,
          is_all_day: checked,
          start_date: newStartDate,
          end_date: newEndDate
        };
      });
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }));
    }
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    let message = '';
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    
    if (!formData.start_date) {
      newErrors.start_date = 'Start date is required';
    }
    
    if (!formData.end_date) {
      newErrors.end_date = 'End date is required';
    }
    
    // Check if there are missing required fields
    if (Object.keys(newErrors).length > 0) {
      message = 'Please fill in all required fields.';
    }
    
    if (formData.start_date && formData.end_date) {
      const start = new Date(formData.start_date);
      const end = new Date(formData.end_date);
      
      // For all-day events, same date is allowed; for timed events, end must be after start
      if (formData.is_all_day ? end < start : end <= start) {
        newErrors.end_date = 'End date must be after start date';
        message = 'End date must be after start date.';
      }
    }
    
    setErrors(newErrors);
    setErrorMessage(message);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Prevent saving if user doesn't have edit permissions
    if (isViewOnly) {
      setErrorMessage('You can only view this shared event. Contact the owner to request edit permissions.');
      return;
    }
    
    if (!validateForm()) {
      return;
    }
    
    setErrorMessage(''); // Clear any previous errors
    
    // Convert dates to UTC for storage in backend
    const startDateUTC = formData.is_all_day 
      ? (convertToUTC(formData.start_date + 'T00:00:00', userTimezone) || formData.start_date + 'T00:00:00')
      : (convertDateTimeLocalToUTC(formData.start_date, userTimezone) || formatDateTimeForBackend(formData.start_date));
      
    const endDateUTC = formData.is_all_day 
      ? (convertToUTC(formData.end_date + 'T23:59:59', userTimezone) || formData.end_date + 'T23:59:59')
      : (convertDateTimeLocalToUTC(formData.end_date, userTimezone) || formatDateTimeForBackend(formData.end_date));
    
    // Create event data object with all required fields for the backend
    const eventData = {
      title: formData.title || '',
      description: formData.description || '',
      start_date: startDateUTC,
      end_date: endDateUTC,
      is_all_day: formData.is_all_day,
      color: formData.color || '#6b73ff',
      tag: formData.tag || '',
      location: formData.location || '',
      repeat: formData.repeat || 'NONE'
    };
    
    onSave(eventData);
  };

  const handleLeaveEvent = async () => {
    if (!event || !user) return;
    
    if (window.confirm('Are you sure you want to leave this event? You will no longer be able to access it.')) {
      setIsLeavingEvent(true);
      setErrorMessage('');
      
      try {
        // Use event.event_id to match the field used in delete and EventSharingModal
        await eventUserService.removeCollaborator(event.event_id || event.id, user.id);
        
        // Refresh the calendar to remove the event from the user's view
        if (onCollaboratorsUpdated) {
          onCollaboratorsUpdated();
        }
        
        // Close modal
        onClose();
      } catch (error) {
        console.error('Error leaving event:', error);
        setErrorMessage('Failed to leave event. Please try again.');
      } finally {
        setIsLeavingEvent(false);
      }
    }
  };

  const handleDelete = () => {
    if (event) {
      // Only owners can delete events
      if (!isOwner) {
        setErrorMessage('Only the event owner can delete this event.');
        return;
      }
      
      if (window.confirm('Are you sure you want to delete this event?')) {
        onDelete(event.event_id);
      }
    }
  };

  const tagOptions = [
    { value: 'personal', label: 'Personal', color: '#ff9a9e' },
    { value: 'work', label: 'Work', color: '#6b73ff' },
    { value: 'university', label: 'University', color: '#9b59b6' },
    { value: 'health', label: 'Health', color: '#2ecc71' },
    { value: 'family', label: 'Family', color: '#e74c3c' },
    { value: 'travel', label: 'Travel', color: '#f39c12' },
    { value: 'meeting', label: 'Meeting', color: '#34495e' },
    { value: 'appointment', label: 'Appointment', color: '#e67e22' },
    { value: 'others', label: 'Others', color: '#95a5a6' }
  ];

  const colorOptions = [
    '#6b73ff', '#9b59b6', '#ff9a9e', '#2ecc71', '#e74c3c', 
    '#f39c12', '#e67e22', '#34495e', '#95a5a6', '#1abc9c'
  ];

  return (
    <div className="modal-overlay" onClick={onClose} data-testid="modal-overlay">
      <div className="event-modal" onClick={(e) => e.stopPropagation()} data-testid="modal-content" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <div className="header-content">
            <h3 id="modal-title">
              {event ? 'Edit Event' : 'Event Details'}
              {isViewOnly && (
                <span className="shared-event-indicator">
                  <span className="shared-badge">View Only</span>
                </span>
              )}
            </h3>
            {event && eventOwner && (
              <div className="event-owner-info">
                <span className="owner-icon">👤</span>
                <span className="owner-text">
                  Event Owner: <strong>{eventOwner.name || eventOwner.username}</strong>
                </span>
              </div>
            )}
          </div>
          <div className="header-actions">
            {isShared && (
              <span className="shared-icon" title="This is a shared event">
                👥
              </span>
            )}
            <button className="close-btn" onClick={onClose}>×</button>
          </div>
        </div>
        
        <form onSubmit={handleSubmit} className="event-form">
          <div className="form-group">
            <label htmlFor="event-title" className="form-label">Event Title</label>
            <input
              id="event-title"
              ref={titleInputRef}
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              className={`form-input ${errors.title ? 'error' : ''} ${isViewOnly ? 'readonly' : ''}`}
              placeholder="Event title"
              readOnly={isViewOnly}
            />
            {errors.title && <span className="error-text">{errors.title}</span>}
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="start-date-time" className="form-label">
                {formData.is_all_day ? 'Start Date' : 'Start Date & Time'}
              </label>
              <input
                id="start-date-time"
                type={formData.is_all_day ? 'date' : 'datetime-local'}
                name="start_date"
                value={formData.start_date}
                onChange={handleInputChange}
                className={`form-input ${errors.start_date ? 'error' : ''} ${isViewOnly ? 'readonly' : ''}`}
                readOnly={isViewOnly}
              />
              {errors.start_date && <span className="error-text">{errors.start_date}</span>}
            </div>
            
            <div className="form-group">
              <label htmlFor="end-date-time" className="form-label">
                {formData.is_all_day ? 'End Date' : 'End Date & Time'}
              </label>
              <input
                id="end-date-time"
                type={formData.is_all_day ? 'date' : 'datetime-local'}
                name="end_date"
                value={formData.end_date}
                onChange={handleInputChange}
                className={`form-input ${errors.end_date ? 'error' : ''} ${isViewOnly ? 'readonly' : ''}`}
                readOnly={isViewOnly}
              />
              {errors.end_date && <span className="error-text">{errors.end_date}</span>}
            </div>
          </div>
          
          <div className="form-group compact-checkbox">
            <label className="form-label checkbox-label">
              <input
                id="all-day-event"
                type="checkbox"
                name="is_all_day"
                checked={formData.is_all_day}
                onChange={handleInputChange}
                className="checkbox-input"
                disabled={isViewOnly}
              />
              All Day Event
            </label>
          </div>
          
          <div className="form-group">
            <label htmlFor="event-description" className="form-label">Description</label>
            <textarea
              id="event-description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              className={`form-textarea ${isViewOnly ? 'readonly' : ''}`}
              placeholder="Event description (optional)"
              rows={3}
              readOnly={isViewOnly}
            />
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                name="tag"
                value={formData.tag}
                onChange={handleInputChange}
                className={`form-select ${isViewOnly ? 'readonly' : ''}`}
                disabled={isViewOnly}
              >
                {tagOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Repeat</label>
              <select
                name="repeat"
                value={formData.repeat}
                onChange={handleInputChange}
                className={`form-select ${isViewOnly ? 'readonly' : ''}`}
                disabled={isViewOnly}
              >
                <option value="NONE">No repeat</option>
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="YEARLY">Yearly</option>
              </select>
            </div>
          </div>
          
          <div className="form-group location-group">
            <div className="location-header">
              <label className="form-label">Location</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                className={`form-input location-input ${isViewOnly ? 'readonly' : ''}`}
                placeholder="Event location (optional)"
                readOnly={isViewOnly}
              />
            </div>
          </div>
          
          <div className="form-group color-group">
            <div className="color-header">
              <label htmlFor="event-color" className="form-label">Color</label>
              <div className="color-picker">
                {colorOptions.map(color => (
                  <button
                    key={color}
                    type="button"
                    className={`color-option ${formData.color === color ? 'selected' : ''} ${isViewOnly ? 'disabled' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => !isViewOnly && setFormData(prev => ({ ...prev, color }))}
                    title={color}
                    disabled={isViewOnly}
                  />
                ))}
              </div>
            </div>
          </div>
          
          {errorMessage && (
            <div className="error-popup" style={{ 
              color: '#e74c3c', 
              backgroundColor: '#fdf2f2', 
              border: '1px solid #e74c3c', 
              borderRadius: '8px',
              padding: '12px 16px', 
              marginBottom: '1rem', 
              textAlign: 'center',
              fontWeight: '500',
              boxShadow: '0 2px 8px rgba(231, 76, 60, 0.1)'
            }}>
              <div style={{ fontSize: '16px', marginBottom: '4px' }}>⚠️ Error</div>
              {errorMessage}
            </div>
          )}
          
          <div className="modal-footer">
            <div className="footer-left">
              {/* Share button for existing events that are owned */}
              {event && isOwner && (
                <button
                  type="button"
                  className="btn btn-info share-btn"
                  onClick={() => onShare && onShare(event)}
                >
                  Share
                </button>
              )}
              
              {/* Leave event button for collaborators */}
              {event && isCollaborator && (
                <button
                  type="button"
                  className="btn btn-warning leave-btn"
                  onClick={handleLeaveEvent}
                  disabled={isLeavingEvent}
                >
                  {isLeavingEvent ? 'Leaving...' : 'Leave Event'}
                </button>
              )}
              
              {event && isOwner && (
                <button
                  type="button"
                  className="btn btn-danger delete-btn"
                  onClick={handleDelete}
                >
                  Delete
                </button>
              )}
            </div>
            
            <div className="footer-center">
              {!isViewOnly && (
                <button
                  type="submit"
                  className="btn btn-primary save-btn"
                >
                  {event ? 'Update' : 'Save'}
                </button>
              )}
            </div>
            
            <div className="footer-right">
              {/* Empty space for balance */}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EventModal;
