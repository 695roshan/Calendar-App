import React, { useState, useEffect, useRef } from 'react';
import './EventModal.css';

const EventModal = ({ event, date, onSave, onDelete, onClose }) => {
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
      // Editing existing event
      const startDate = new Date(event.start_date);
      const endDate = new Date(event.end_date);
      
      setFormData({
        title: event.title || '',
        description: event.description || '',
        start_date: event.is_all_day ? formatDateOnly(startDate) : formatDateTimeLocal(startDate),
        end_date: event.is_all_day ? formatDateOnly(endDate) : formatDateTimeLocal(endDate),
        location: event.location || '',
        tag: event.tag || 'personal',
        repeat: event.repeat || 'NONE',
        is_all_day: event.is_all_day || false,
        color: event.color || '#6b73ff'
      });
    } else if (date) {
      // Creating new event
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setHours(startDate.getHours() + 1);
      
      setFormData(prev => ({
        ...prev,
        start_date: formatDateTimeLocal(startDate),
        end_date: formatDateTimeLocal(endDate)
      }));
    }
  }, [event, date]);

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
    if (dateTimeString && dateTimeString.includes('T') && !dateTimeString.includes(':00', dateTimeString.lastIndexOf(':'))) {
      const parts = dateTimeString.split('T');
      if (parts[1] && parts[1].split(':').length === 2) {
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
      message = 'Please fill in all required fields.';
    }
    
    if (!formData.start_date) {
      newErrors.start_date = 'Start date is required';
      message = 'Please fill in all required fields.';
    }
    
    if (!formData.end_date) {
      newErrors.end_date = 'End date is required';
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
    
    if (!validateForm()) {
      return;
    }
    
    setErrorMessage(''); // Clear any previous errors
    
    // Create event data object with all required fields for the backend
    const eventData = {
      title: formData.title || '',
      description: formData.description || '',
      start_date: formData.is_all_day ? formData.start_date + 'T00:00:00' : formatDateTimeForBackend(formData.start_date),
      end_date: formData.is_all_day ? formData.end_date + 'T23:59:59' : formatDateTimeForBackend(formData.end_date),
      is_all_day: formData.is_all_day,
      color: formData.color || '#6b73ff',
      tag: formData.tag || '',
      location: formData.location || '',
      repeat: formData.repeat || 'NONE'
    };
    
    onSave(eventData);
  };

  const handleDelete = () => {
    if (event) {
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
    { value: 'appointment', label: 'Appointment', color: '#e67e22' }
  ];

  const colorOptions = [
    '#6b73ff', '#9b59b6', '#ff9a9e', '#2ecc71', '#e74c3c', 
    '#f39c12', '#e67e22', '#34495e', '#95a5a6', '#1abc9c'
  ];

  return (
    <div className="modal-overlay" onClick={onClose} data-testid="modal-overlay">
      <div className="event-modal" onClick={(e) => e.stopPropagation()} data-testid="modal-content" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <h3 id="modal-title">{event ? 'Edit Event' : 'Event Details'}</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        
        <form onSubmit={handleSubmit} className="event-form">
          {errorMessage && (
            <div className="error-message" style={{ color: 'red', marginBottom: '1rem', textAlign: 'center' }}>
              {errorMessage}
            </div>
          )}
          
          <div className="form-group">
            <label htmlFor="event-title" className="form-label">Event Title</label>
            <input
              id="event-title"
              ref={titleInputRef}
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              className={`form-input ${errors.title ? 'error' : ''}`}
              placeholder="Event title"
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
                className={`form-input ${errors.start_date ? 'error' : ''}`}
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
                className={`form-input ${errors.end_date ? 'error' : ''}`}
              />
              {errors.end_date && <span className="error-text">{errors.end_date}</span>}
            </div>
          </div>
          
          <div className="form-group">
            <label className="form-label">
              <input
                id="all-day-event"
                type="checkbox"
                name="is_all_day"
                checked={formData.is_all_day}
                onChange={handleInputChange}
                className="checkbox-input"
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
              className="form-textarea"
              placeholder="Event description (optional)"
              rows={3}
            />
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                name="tag"
                value={formData.tag}
                onChange={handleInputChange}
                className="form-select"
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
                className="form-select"
              >
                <option value="NONE">No repeat</option>
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="YEARLY">Yearly</option>
              </select>
            </div>
          </div>
          
          <div className="form-group">
            <label className="form-label">Location</label>
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              className="form-input"
              placeholder="Event location (optional)"
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="event-color" className="form-label">Color</label>
            <input
              id="event-color"
              type="color"
              name="color"
              value={formData.color}
              onChange={handleInputChange}
              className="form-input"
            />
            <div className="color-picker">
              {colorOptions.map(color => (
                <button
                  key={color}
                  type="button"
                  className={`color-option ${formData.color === color ? 'selected' : ''}`}
                  style={{ backgroundColor: color }}
                  onClick={() => setFormData(prev => ({ ...prev, color }))}
                  title={color}
                />
              ))}
            </div>
          </div>
          
          <div className="modal-footer">
            <div className="footer-left">
              {event && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleDelete}
                >
                  Delete Event
                </button>
              )}
            </div>
            
            <div className="footer-right">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
              >
                {event ? 'Update Event' : 'Save Event'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EventModal;
