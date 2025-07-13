import React, { useState, useEffect } from 'react';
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

  useEffect(() => {
    if (event) {
      // Editing existing event
      setFormData({
        title: event.title || '',
        description: event.description || '',
        start_date: formatDateTimeLocal(new Date(event.start_date)),
        end_date: formatDateTimeLocal(new Date(event.end_date)),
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
      
      setFormData({
        ...formData,
        start_date: formatDateTimeLocal(startDate),
        end_date: formatDateTimeLocal(endDate)
      });
    }
  }, [event, date, formData]);

  const formatDateTimeLocal = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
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
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    
    if (!formData.start_date) {
      newErrors.start_date = 'Start date is required';
    }
    
    if (!formData.end_date) {
      newErrors.end_date = 'End date is required';
    }
    
    if (formData.start_date && formData.end_date) {
      const start = new Date(formData.start_date);
      const end = new Date(formData.end_date);
      
      if (end <= start) {
        newErrors.end_date = 'End date must be after start date';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    // Helper function to format date without timezone conversion
    const formatDateForBackend = (dateTimeLocalString) => {
      // datetime-local format is already in YYYY-MM-DDTHH:mm
      // Just append seconds if not present
      if (dateTimeLocalString.length === 16) {
        return dateTimeLocalString + ':00';
      }
      return dateTimeLocalString;
    };
    
    const eventData = {
      ...formData,
      start_date: formatDateForBackend(formData.start_date),
      end_date: formatDateForBackend(formData.end_date)
    };
    
    onSave(eventData);
  };

  const handleDelete = () => {
    if (event && window.confirm('Are you sure you want to delete this event?')) {
      onDelete(event.event_id);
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
    <div className="modal-overlay" onClick={onClose}>
      <div className="event-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{event ? 'Edit Event' : 'New Event'}</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        
        <form onSubmit={handleSubmit} className="event-form">
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input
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
              <label className="form-label">Start Date & Time *</label>
              <input
                type="datetime-local"
                name="start_date"
                value={formData.start_date}
                onChange={handleInputChange}
                className={`form-input ${errors.start_date ? 'error' : ''}`}
              />
              {errors.start_date && <span className="error-text">{errors.start_date}</span>}
            </div>
            
            <div className="form-group">
              <label className="form-label">End Date & Time *</label>
              <input
                type="datetime-local"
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
                type="checkbox"
                name="is_all_day"
                checked={formData.is_all_day}
                onChange={handleInputChange}
                className="checkbox-input"
              />
              All day event
            </label>
          </div>
          
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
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
            <label className="form-label">Color</label>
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
                {event ? 'Update Event' : 'Create Event'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EventModal;
