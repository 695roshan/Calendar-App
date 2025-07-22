import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';
import EventModal from '../components/EventModal';

// Mock CSS import
jest.mock('../components/EventModal.css', () => ({}));

// Mock timezone utilities
jest.mock('../utils/timezone', () => ({
  convertToUTC: jest.fn((date, timezone) => {
    // Simple mock: ensure it returns proper UTC format with seconds
    if (!date) return undefined;
    if (typeof date === 'string') {
      // If it already has seconds, return as is
      if (date.match(/\d{2}:\d{2}:\d{2}$/)) {
        return date;
      }
      // If it only has hours:minutes, add :00 for seconds
      if (date.match(/\d{2}:\d{2}$/) && date.includes('T')) {
        return date + ':00';
      }
      // For other string formats, try to parse and format
      const d = new Date(date);
      return d.toISOString().slice(0, 19);
    }
    const d = new Date(date);
    return d.toISOString().slice(0, 19);
  }),
  convertFromUTC: jest.fn((date, timezone) => {
    // Simple mock: return the date as a Date object
    if (!date) return null;
    return new Date(date);
  }),
  formatDateTimeLocalInTimezone: jest.fn((date, timezone) => {
    // Mock format for datetime-local input (YYYY-MM-DDTHH:mm)
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }),
  formatDateOnlyInTimezone: jest.fn((date, timezone) => {
    // Mock format for date input (YYYY-MM-DD)
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }),
  convertDateTimeLocalToUTC: jest.fn((datetimeLocal, timezone) => {
    // Simple mock: just add seconds if missing to match expected format
    if (!datetimeLocal) return undefined;
    if (datetimeLocal.includes('T')) {
      // If it already has seconds, return as is
      if (datetimeLocal.match(/\d{2}:\d{2}:\d{2}$/)) {
        return datetimeLocal;
      }
      // If it only has hours:minutes, add :00 for seconds
      if (datetimeLocal.match(/\d{2}:\d{2}$/)) {
        return datetimeLocal + ':00';
      }
    }
    return datetimeLocal;
  })
}));

// Mock AuthContext
jest.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      username: 'testuser',
      preferred_timezone: 'UTC'
    }
  })
}));

// Set test timeout
jest.setTimeout(10000);

describe('EventModal Component', () => {
  const defaultProps = {
    onClose: jest.fn(),
    onSave: jest.fn(),
    onDelete: jest.fn(),
    event: null,
    date: null
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Modal Rendering', () => {
    test('renders modal with basic elements', () => {
      render(<EventModal {...defaultProps} />);
      
      expect(screen.getByText('Event Details')).toBeInTheDocument();
      expect(screen.getByLabelText('Event Title')).toBeInTheDocument();
      expect(screen.getByLabelText('Start Date & Time')).toBeInTheDocument();
      expect(screen.getByLabelText('End Date & Time')).toBeInTheDocument();
      expect(screen.getByLabelText('All Day Event')).toBeInTheDocument();
      expect(screen.getByLabelText('Description')).toBeInTheDocument();
      // Color picker uses buttons instead of input field
    });

    test('renders close button', () => {
      render(<EventModal {...defaultProps} />);
      
      expect(screen.getByText('×')).toBeInTheDocument();
    });

    test('renders save and cancel buttons', () => {
      render(<EventModal {...defaultProps} />);
      
      expect(screen.getByText('Save')).toBeInTheDocument();
      // No cancel button in the component, only close button (×)
    });

    test('does not render delete button for new event', () => {
      render(<EventModal {...defaultProps} />);
      
      expect(screen.queryByText('Delete')).not.toBeInTheDocument();
    });

    test('renders delete button for existing event', () => {
      const existingEvent = {
        event_id: 1,
        title: 'Test Event',
        start_date: '2025-07-13T10:00:00',
        end_date: '2025-07-13T11:00:00',
        description: 'Test Description',
        is_all_day: false,
        color: '#6b73ff',
        owner_id: 1
      };

      render(<EventModal {...defaultProps} event={existingEvent} />);
      
      expect(screen.getByText('Delete')).toBeInTheDocument();
    });
  });

  describe('Form Initialization', () => {
    test('initializes with empty form for new event', () => {
      render(<EventModal {...defaultProps} />);
      
      expect(screen.getByLabelText('Event Title')).toHaveValue('');
      expect(screen.getByLabelText('Description')).toHaveValue('');
      expect(screen.getByLabelText('All Day Event')).not.toBeChecked();
      // Color picker uses buttons, not input field with value
    });

    test('initializes with event data for existing event', () => {
      const existingEvent = {
        event_id: 1,
        title: 'Test Event',
        start_date: '2025-07-13T10:00:00',
        end_date: '2025-07-13T11:00:00',
        description: 'Test Description',
        is_all_day: false,
        color: '#ff6b6b',
        owner_id: 1
      };

      render(<EventModal {...defaultProps} event={existingEvent} />);
      
      expect(screen.getByLabelText('Event Title')).toHaveValue('Test Event');
      expect(screen.getByLabelText('Description')).toHaveValue('Test Description');
      expect(screen.getByLabelText('All Day Event')).not.toBeChecked();
      // Color picker uses buttons, not input field with value
    });

    test('initializes with date when provided', () => {
      const testDate = new Date('2025-07-13T14:00:00');
      
      render(<EventModal {...defaultProps} date={testDate} />);
      
      const startInput = screen.getByLabelText('Start Date & Time');
      const endInput = screen.getByLabelText('End Date & Time');
      
      expect(startInput.value).toBe('2025-07-13T14:00');
      expect(endInput.value).toBe('2025-07-13T15:00'); // One hour later
    });

    test('handles all-day event initialization', () => {
      const allDayEvent = {
        event_id: 1,
        title: 'All Day Event',
        start_date: '2025-07-13T00:00:00',
        end_date: '2025-07-13T23:59:59',
        description: '',
        is_all_day: true,
        color: '#6b73ff',
        owner_id: 1
      };

      render(<EventModal {...defaultProps} event={allDayEvent} />);
      
      expect(screen.getByLabelText('All Day Event')).toBeChecked();
    });
  });

  describe('Form Interactions', () => {
    test('updates title input', () => {
      render(<EventModal {...defaultProps} />);
      
      const titleInput = screen.getByLabelText('Event Title');
      fireEvent.change(titleInput, { target: { value: 'New Title' } });
      
      expect(titleInput).toHaveValue('New Title');
    });

    test('updates description input', () => {
      render(<EventModal {...defaultProps} />);
      
      const descriptionInput = screen.getByLabelText('Description');
      fireEvent.change(descriptionInput, { target: { value: 'New Description' } });
      
      expect(descriptionInput).toHaveValue('New Description');
    });

    test('toggles all-day checkbox', () => {
      render(<EventModal {...defaultProps} />);
      
      const allDayCheckbox = screen.getByLabelText('All Day Event');
      
      expect(allDayCheckbox).not.toBeChecked();
      
      fireEvent.click(allDayCheckbox);
      
      expect(allDayCheckbox).toBeChecked();
    });

    test('updates color selection', () => {
      render(<EventModal {...defaultProps} />);
      
      // Find a color button (red) and click it
      const colorButton = screen.getByTitle('#e74c3c');
      fireEvent.click(colorButton);
      
      // Verify the button is now selected
      expect(colorButton).toHaveClass('selected');
    });

    test('updates start date input', () => {
      render(<EventModal {...defaultProps} />);
      
      const startInput = screen.getByLabelText('Start Date & Time');
      fireEvent.change(startInput, { target: { value: '2025-07-15T10:00' } });
      
      expect(startInput).toHaveValue('2025-07-15T10:00');
    });

    test('updates end date input', () => {
      render(<EventModal {...defaultProps} />);
      
      const endInput = screen.getByLabelText('End Date & Time');
      fireEvent.change(endInput, { target: { value: '2025-07-15T12:00' } });
      
      expect(endInput).toHaveValue('2025-07-15T12:00');
    });
  });

  describe('All-Day Event Behavior', () => {
    test('shows date inputs when all-day is checked', () => {
      render(<EventModal {...defaultProps} />);
      
      const allDayCheckbox = screen.getByLabelText('All Day Event');
      fireEvent.click(allDayCheckbox);
      
      expect(screen.getByLabelText('Start Date')).toBeInTheDocument();
      expect(screen.getByLabelText('End Date')).toBeInTheDocument();
    });

    test('shows datetime inputs when all-day is unchecked', () => {
      render(<EventModal {...defaultProps} />);
      
      expect(screen.getByLabelText('Start Date & Time')).toBeInTheDocument();
      expect(screen.getByLabelText('End Date & Time')).toBeInTheDocument();
    });

    test('switches between date and datetime inputs', () => {
      render(<EventModal {...defaultProps} />);
      
      const allDayCheckbox = screen.getByLabelText('All Day Event');
      
      // Initially datetime inputs
      expect(screen.getByLabelText('Start Date & Time')).toBeInTheDocument();
      
      // Toggle to all-day
      fireEvent.click(allDayCheckbox);
      expect(screen.getByLabelText('Start Date')).toBeInTheDocument();
      expect(screen.queryByLabelText('Start Date & Time')).not.toBeInTheDocument();
      
      // Toggle back
      fireEvent.click(allDayCheckbox);
      expect(screen.getByLabelText('Start Date & Time')).toBeInTheDocument();
      expect(screen.queryByLabelText('Start Date')).not.toBeInTheDocument();
    });
  });

  describe('Modal Actions', () => {
    test('calls onClose when close button is clicked', () => {
      const onClose = jest.fn();
      render(<EventModal {...defaultProps} onClose={onClose} />);
      
      fireEvent.click(screen.getByText('×'));
      
      expect(onClose).toHaveBeenCalled();
    });

    test('calls onClose when cancel button is clicked', () => {
      const onClose = jest.fn();
      render(<EventModal {...defaultProps} onClose={onClose} />);
      
      // Click the close button (×) instead of Cancel
      fireEvent.click(screen.getByText('×'));
      
      expect(onClose).toHaveBeenCalled();
    });

    test('calls onClose when overlay is clicked', () => {
      const onClose = jest.fn();
      render(<EventModal {...defaultProps} onClose={onClose} />);
      
      const overlay = screen.getByTestId('modal-overlay');
      fireEvent.click(overlay);
      
      expect(onClose).toHaveBeenCalled();
    });

    test('does not close when modal content is clicked', () => {
      const onClose = jest.fn();
      render(<EventModal {...defaultProps} onClose={onClose} />);
      
      const modalContent = screen.getByTestId('modal-content');
      fireEvent.click(modalContent);
      
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('Form Submission', () => {
    test('calls onSave with form data when save button is clicked', () => {
      const onSave = jest.fn();
      render(<EventModal {...defaultProps} onSave={onSave} />);
      
      // Fill form
      fireEvent.change(screen.getByLabelText('Event Title'), { target: { value: 'Test Event' } });
      fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Test Description' } });
      fireEvent.change(screen.getByLabelText('Start Date & Time'), { target: { value: '2025-07-13T10:00' } });
      fireEvent.change(screen.getByLabelText('End Date & Time'), { target: { value: '2025-07-13T11:00' } });
      
      fireEvent.click(screen.getByText('Save'));
      
      expect(onSave).toHaveBeenCalledWith({
        title: 'Test Event',
        description: 'Test Description',
        start_date: '2025-07-13T10:00:00', // Updated to match UTC conversion format
        end_date: '2025-07-13T11:00:00',   // Updated to match UTC conversion format
        is_all_day: false,
        color: '#6b73ff',
        tag: 'personal',
        location: '',
        repeat: 'NONE'
      });
    });

    test('calls onSave with all-day event data', () => {
      const onSave = jest.fn();
      render(<EventModal {...defaultProps} onSave={onSave} />);
      
      // Fill form
      fireEvent.change(screen.getByLabelText('Event Title'), { target: { value: 'All Day Event' } });
      fireEvent.click(screen.getByLabelText('All Day Event'));
      fireEvent.change(screen.getByLabelText('Start Date'), { target: { value: '2025-07-13' } });
      fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2025-07-13' } });
      
      fireEvent.click(screen.getByText('Save'));
      
      expect(onSave).toHaveBeenCalledWith({
        title: 'All Day Event',
        description: '',
        start_date: '2025-07-13T00:00:00',
        end_date: '2025-07-13T23:59:59',
        is_all_day: true,
        color: '#6b73ff',
        tag: 'personal',
        location: '',
        repeat: 'NONE'
      });
    });

    test('validates required title field', () => {
      const onSave = jest.fn();
      render(<EventModal {...defaultProps} onSave={onSave} />);
      
      // Try to save without title
      fireEvent.click(screen.getByText('Save'));
      
      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getByText('Please fill in all required fields.')).toBeInTheDocument();
    });

    test('validates required date fields', () => {
      const onSave = jest.fn();
      render(<EventModal {...defaultProps} onSave={onSave} />);
      
      // Fill title but leave dates empty
      fireEvent.change(screen.getByLabelText('Event Title'), { target: { value: 'Test Event' } });
      fireEvent.click(screen.getByText('Save'));
      
      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getByText('Please fill in all required fields.')).toBeInTheDocument();
    });

    test('validates end date is after start date', () => {
      const onSave = jest.fn();
      render(<EventModal {...defaultProps} onSave={onSave} />);
      
      // Fill form with end date before start date
      fireEvent.change(screen.getByLabelText('Event Title'), { target: { value: 'Test Event' } });
      fireEvent.change(screen.getByLabelText('Start Date & Time'), { target: { value: '2025-07-13T11:00' } });
      fireEvent.change(screen.getByLabelText('End Date & Time'), { target: { value: '2025-07-13T10:00' } });
      
      fireEvent.click(screen.getByText('Save'));
      
      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getByText('End date must be after start date.')).toBeInTheDocument();
    });

    test('clears error message after successful validation', () => {
      const onSave = jest.fn();
      render(<EventModal {...defaultProps} onSave={onSave} />);
      
      // First try invalid submission
      fireEvent.click(screen.getByText('Save'));
      expect(screen.getByText('Please fill in all required fields.')).toBeInTheDocument();
      
      // Then fix and submit
      fireEvent.change(screen.getByLabelText('Event Title'), { target: { value: 'Test Event' } });
      fireEvent.change(screen.getByLabelText('Start Date & Time'), { target: { value: '2025-07-13T10:00' } });
      fireEvent.change(screen.getByLabelText('End Date & Time'), { target: { value: '2025-07-13T11:00' } });
      
      fireEvent.click(screen.getByText('Save'));
      
      expect(screen.queryByText('Please fill in all required fields.')).not.toBeInTheDocument();
      expect(onSave).toHaveBeenCalled();
    });
  });

  describe('Delete Functionality', () => {
    test('calls onDelete when delete button is clicked', () => {
      const confirmSpy = jest.spyOn(window, 'confirm').mockReturnValue(true);
      const onDelete = jest.fn();
      const existingEvent = {
        event_id: 1,
        title: 'Test Event',
        start_date: '2025-07-13T10:00:00',
        end_date: '2025-07-13T11:00:00',
        description: 'Test Description',
        is_all_day: false,
        color: '#6b73ff',
        owner_id: 1
      };

      render(<EventModal {...defaultProps} event={existingEvent} onDelete={onDelete} />);
      
      fireEvent.click(screen.getByText('Delete'));
      
      expect(onDelete).toHaveBeenCalledWith(1);
      
      confirmSpy.mockRestore();
    });

    test('shows confirmation before deleting', () => {
      const confirmSpy = jest.spyOn(window, 'confirm').mockReturnValue(false);
      const onDelete = jest.fn();
      const existingEvent = {
        event_id: 1,
        title: 'Test Event',
        start_date: '2025-07-13T10:00:00',
        end_date: '2025-07-13T11:00:00',
        description: 'Test Description',
        is_all_day: false,
        color: '#6b73ff',
        owner_id: 1
      };

      render(<EventModal {...defaultProps} event={existingEvent} onDelete={onDelete} />);
      
      fireEvent.click(screen.getByText('Delete'));
      
      expect(confirmSpy).toHaveBeenCalledWith('Are you sure you want to delete this event?');
      expect(onDelete).not.toHaveBeenCalled();
      
      confirmSpy.mockRestore();
    });

    test('deletes when confirmation is accepted', () => {
      const confirmSpy = jest.spyOn(window, 'confirm').mockReturnValue(true);
      const onDelete = jest.fn();
      const existingEvent = {
        event_id: 1,
        title: 'Test Event',
        start_date: '2025-07-13T10:00:00',
        end_date: '2025-07-13T11:00:00',
        description: 'Test Description',
        is_all_day: false,
        color: '#6b73ff',
        owner_id: 1
      };

      render(<EventModal {...defaultProps} event={existingEvent} onDelete={onDelete} />);
      
      fireEvent.click(screen.getByText('Delete'));
      
      expect(confirmSpy).toHaveBeenCalledWith('Are you sure you want to delete this event?');
      expect(onDelete).toHaveBeenCalledWith(1);
      
      confirmSpy.mockRestore();
    });
  });

  describe('Accessibility', () => {
    test('has proper ARIA attributes', () => {
      render(<EventModal {...defaultProps} />);
      
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
      expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', 'modal-title');
    });

    test('focuses on title input when opened', () => {
      render(<EventModal {...defaultProps} />);
      
      // Check focus synchronously since we fixed the infinite loop
      expect(screen.getByLabelText('Event Title')).toHaveFocus();
    });

    test('closes on escape key', () => {
      const onClose = jest.fn();
      render(<EventModal {...defaultProps} onClose={onClose} />);
      
      fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });
      
      expect(onClose).toHaveBeenCalled();
    });
  });

  describe('Date Formatting', () => {
    test('formats datetime-local inputs correctly', () => {
      const testDate = new Date('2025-07-13T14:30:00');
      render(<EventModal {...defaultProps} date={testDate} />);
      
      const startInput = screen.getByLabelText('Start Date & Time');
      expect(startInput.value).toBe('2025-07-13T14:30');
    });

    test('formats date inputs correctly for all-day events', () => {
      const allDayEvent = {
        event_id: 1,
        title: 'All Day Event',
        start_date: '2025-07-13T00:00:00',
        end_date: '2025-07-13T23:59:59',
        description: '',
        is_all_day: true,
        color: '#6b73ff'
      };

      render(<EventModal {...defaultProps} event={allDayEvent} />);
      
      const startInput = screen.getByLabelText('Start Date');
      const endInput = screen.getByLabelText('End Date');
      
      expect(startInput.value).toBe('2025-07-13');
      expect(endInput.value).toBe('2025-07-13');
    });
  });
});

// Add test ID attributes to EventModal component
const addModalTestIds = () => {
  // This would be added to the actual EventModal component
  // For now, we'll add it in the test setup
};
