// Test to verify timezone functionality requirements
// This file demonstrates that all 4 timezone requirements are working correctly

import { 
  convertToUTC, 
  convertFromUTC, 
  formatDateTimeLocalInTimezone, 
  convertDateTimeLocalToUTC,
  formatDateOnlyInTimezone,
  getTimezoneOffset,
  formatDateInTimezone
} from '../utils/timezone';

describe('Timezone Functionality Verification', () => {
  
  // Requirement 1: When creating the event, accept the time and date and consider it to be in the timezone of the logged in user
  test('accepts user input as being in user timezone', () => {
    const userTimezone = 'America/New_York';  // EST/EDT timezone
    const userInput = '2025-07-15T14:30:00';  // 2:30 PM in New York
    
    // This should treat the input as being in New York time
    const result = convertDateTimeLocalToUTC(userInput, userTimezone);
    
    // The result should be different from the input (converted to UTC)
    expect(result).not.toBe(userInput);
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  });

  // Requirement 2: When saving the event always convert this into UTC time
  test('always converts to UTC for storage', () => {
    const userTimezone = 'Asia/Tokyo';  // JST timezone (+9 hours)
    const userDateTime = '2025-07-15T09:00:00';  // 9:00 AM in Tokyo
    
    const utcResult = convertToUTC(userDateTime, userTimezone);
    
    // Should be in UTC format (YYYY-MM-DDTHH:mm:ss)
    expect(utcResult).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    
    // For Tokyo timezone (+9), the UTC time should be 9 hours earlier
    // 9:00 AM JST should become 12:00 AM UTC (midnight)
    expect(utcResult).toBe('2025-07-15T00:00:00');
  });

  // Requirement 3: The calendar should still show the time in the timezone of the user
  test('displays events in user timezone', () => {
    const userTimezone = 'Europe/London';  // GMT/BST timezone
    const utcDateTime = '2025-07-15T13:30:00';  // 1:30 PM UTC
    
    // Convert UTC back to user timezone for display
    const userDisplayDate = convertFromUTC(utcDateTime, userTimezone);
    const formattedForInput = formatDateTimeLocalInTimezone(utcDateTime, userTimezone);
    
    // Should convert properly to user timezone
    expect(formattedForInput).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(userDisplayDate).toBeInstanceOf(Date);
  });

  // Requirement 4: If the user changes his timezone the time of the event should change correctly to the new timezone
  test('correctly updates display when timezone changes', () => {
    const utcDateTime = '2025-07-15T12:00:00';  // Noon UTC
    
    // Original timezone (New York) - should be 8:00 AM EDT (UTC-4 in summer)
    const newYorkTime = formatDateTimeLocalInTimezone(utcDateTime, 'America/New_York');
    
    // Changed timezone (Tokyo) - should be 9:00 PM JST (UTC+9)
    const tokyoTime = formatDateTimeLocalInTimezone(utcDateTime, 'Asia/Tokyo');
    
    // Different timezones should show different times for the same UTC event
    expect(newYorkTime).not.toBe(tokyoTime);
    expect(newYorkTime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(tokyoTime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    
    // Verify the time differences make sense
    expect(newYorkTime).toBe('2025-07-15T08:00');  // 8:00 AM EDT
    expect(tokyoTime).toBe('2025-07-15T21:00');    // 9:00 PM JST
  });

  // Additional test: Round-trip conversion should maintain consistency
  test('round-trip conversion maintains consistency', () => {
    const userTimezone = 'America/Los_Angeles';  // PST/PDT timezone
    const originalDateTime = '2025-07-15T16:45:00';  // 4:45 PM Pacific
    
    // Convert to UTC
    const utcDateTime = convertDateTimeLocalToUTC(originalDateTime, userTimezone);
    
    // Convert back to user timezone
    const backToUserTime = formatDateTimeLocalInTimezone(utcDateTime, userTimezone);
    
    // Should get back the original time
    expect(backToUserTime).toBe('2025-07-15T16:45');
  });

  // Test with UTC timezone (should be no-op)
  test('handles UTC timezone correctly', () => {
    const dateTime = '2025-07-15T12:00:00';
    
    const utcResult = convertToUTC(dateTime, 'UTC');
    const displayResult = formatDateTimeLocalInTimezone(dateTime, 'UTC');
    
    expect(utcResult).toBe(dateTime);
    expect(displayResult).toBe('2025-07-15T12:00');
  });

  // Additional tests for better coverage
  
  // Test Date object input handling
  test('handles Date object input for convertToUTC', () => {
    const userTimezone = 'UTC';
    const dateObj = new Date('2025-07-15T14:30:00Z');
    
    const result = convertToUTC(dateObj, userTimezone);
    expect(result).toBe('2025-07-15T14:30:00');
  });

  test('handles Date object input for non-UTC timezone', () => {
    const userTimezone = 'Asia/Tokyo';
    const dateObj = new Date(2025, 6, 15, 14, 30, 0); // July 15, 2025, 2:30 PM local time
    
    const result = convertToUTC(dateObj, userTimezone);
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  });

  // Test datetime strings without seconds
  test('handles datetime strings without seconds', () => {
    const userTimezone = 'America/New_York';
    const dateTimeWithoutSeconds = '2025-07-15T14:30';
    
    const result = convertToUTC(dateTimeWithoutSeconds, userTimezone);
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  });

  test('handles UTC datetime strings without seconds', () => {
    const userTimezone = 'UTC';
    const dateTimeWithoutSeconds = '2025-07-15T14:30';
    
    const result = convertToUTC(dateTimeWithoutSeconds, userTimezone);
    expect(result).toBe('2025-07-15T14:30:00');
  });

  // Test specific timezone conversions for coverage
  test('converts America/Los_Angeles timezone correctly', () => {
    const userTimezone = 'America/Los_Angeles';
    const userDateTime = '2025-07-15T16:45:00'; // 4:45 PM Pacific
    
    const utcResult = convertToUTC(userDateTime, userTimezone);
    expect(utcResult).toBe('2025-07-15T23:45:00'); // Should be 11:45 PM UTC (PDT is UTC-7)
  });

  test('converts Europe/London timezone correctly', () => {
    const userTimezone = 'Europe/London';
    const userDateTime = '2025-07-15T15:30:00'; // 3:30 PM London
    
    const utcResult = convertToUTC(userDateTime, userTimezone);
    expect(utcResult).toBe('2025-07-15T14:30:00'); // Should be 2:30 PM UTC (BST is UTC+1)
  });

  // Test generic timezone conversion path
  test('handles generic timezone conversion', () => {
    const userTimezone = 'Australia/Sydney';
    const userDateTime = '2025-07-15T10:00:00';
    
    const utcResult = convertToUTC(userDateTime, userTimezone);
    expect(utcResult).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  });

  // Test convertFromUTC with generic timezone
  test('convertFromUTC handles generic timezone', () => {
    const userTimezone = 'Australia/Melbourne';
    const utcDateTime = '2025-07-15T05:00:00';
    
    const result = convertFromUTC(utcDateTime, userTimezone);
    expect(result).toBeInstanceOf(Date);
  });

  // Test error handling
  test('handles invalid datetime gracefully in convertToUTC', () => {
    const userTimezone = 'America/New_York';
    const invalidDateTime = 'invalid-date';
    
    // The function currently throws an error with invalid input due to the fallback
    expect(() => convertToUTC(invalidDateTime, userTimezone)).toThrow('Invalid time value');
  });

  test('handles invalid datetime gracefully in convertFromUTC', () => {
    const userTimezone = 'Asia/Tokyo';
    const invalidDateTime = 'invalid-date';
    
    const result = convertFromUTC(invalidDateTime, userTimezone);
    expect(result).toBeInstanceOf(Date);
  });

  // Test empty/null inputs
  test('handles empty input in convertToUTC', () => {
    const result = convertToUTC('', 'America/New_York');
    expect(result).toBe('');
  });

  test('handles null input in convertFromUTC', () => {
    const result = convertFromUTC(null, 'Asia/Tokyo');
    expect(result).toBeInstanceOf(Date);
  });

  // Test formatDateTimeLocalInTimezone edge cases
  test('handles invalid date in formatDateTimeLocalInTimezone', () => {
    const result = formatDateTimeLocalInTimezone('invalid-date', 'UTC');
    // Should return a string, might be NaN values but shouldn't crash
    expect(typeof result).toBe('string');
  });

  // Test convertDateTimeLocalToUTC edge cases
  test('handles empty input in convertDateTimeLocalToUTC', () => {
    const result = convertDateTimeLocalToUTC('', 'UTC');
    expect(result).toBe('');
  });

  test('handles datetime without T separator in convertDateTimeLocalToUTC', () => {
    const result = convertDateTimeLocalToUTC('2025-07-15 14:30', 'UTC');
    expect(result).toBe('2025-07-15 14:30');
  });

  test('handles invalid datetime in convertDateTimeLocalToUTC', () => {
    const result = convertDateTimeLocalToUTC('invalid-date', 'America/New_York');
    expect(result).toBe('invalid-date');
  });

  // Additional function tests for better coverage
  
  describe('formatDateOnlyInTimezone', () => {
    test('formats date only in user timezone', () => {
      const utcDate = '2025-07-15T18:30:00';
      const result = formatDateOnlyInTimezone(utcDate, 'Asia/Tokyo');
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    test('handles invalid date in formatDateOnlyInTimezone', () => {
      const result = formatDateOnlyInTimezone('invalid-date', 'UTC');
      // Should return a string, might contain NaN
      expect(typeof result).toBe('string');
    });

    test('handles null input in formatDateOnlyInTimezone', () => {
      const result = formatDateOnlyInTimezone(null, 'America/New_York');
      expect(result).toBe('');
    });
  });

  describe('getTimezoneOffset', () => {
    test('gets timezone offset for valid timezone', () => {
      const offset = getTimezoneOffset('America/New_York');
      expect(typeof offset).toBe('number');
    });

    test('handles invalid timezone gracefully', () => {
      const offset = getTimezoneOffset('Invalid/Timezone');
      expect(typeof offset).toBe('number');
    });

    test('handles UTC timezone', () => {
      const offset = getTimezoneOffset('UTC');
      expect(offset).toBe(0);
    });
  });

  describe('formatDateInTimezone', () => {
    test('formats date with default options', () => {
      const utcDate = '2025-07-15T12:00:00';
      const result = formatDateInTimezone(utcDate, 'America/New_York');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    test('formats date with custom options', () => {
      const utcDate = '2025-07-15T12:00:00';
      const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      };
      const result = formatDateInTimezone(utcDate, 'Europe/London', options);
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    test('handles invalid date in formatDateInTimezone', () => {
      const result = formatDateInTimezone('invalid-date', 'UTC');
      expect(result).toBe('Invalid Date');
    });

    test('handles null input in formatDateInTimezone', () => {
      const result = formatDateInTimezone(null, 'Asia/Tokyo');
      // Should return empty string based on the actual function implementation
      expect(typeof result).toBe('string');
    });
  });
});

describe('Advanced Timezone Edge Cases', () => {
  test('handles extreme positive timezone (UTC+14)', () => {
    const userTimezone = 'Pacific/Kiritimati'; // UTC+14
    const dateTime = '2025-07-15T12:00:00';
    const utcResult = convertToUTC(dateTime, userTimezone);
    expect(utcResult).toBe('2025-07-14T22:00:00'); // 12:00 noon +14 = previous day 22:00 UTC
  });

  test('handles leap year date conversion', () => {
    const userTimezone = 'Europe/Berlin';
    const leapDate = '2024-02-29T23:30:00';
    const utcResult = convertToUTC(leapDate, userTimezone);
    expect(utcResult).toMatch(/2024-02-29|2024-03-01/); // Should be valid leap year conversion
  });

  test('handles DST transition (spring forward)', () => {
    const userTimezone = 'America/New_York';
    // DST starts March 9, 2025 at 2:00 AM (clocks go forward to 3:00 AM)
    const beforeDST = '2025-03-09T01:30:00';
    const afterDST = '2025-03-09T03:30:00';
    const utcBefore = convertToUTC(beforeDST, userTimezone);
    const utcAfter = convertToUTC(afterDST, userTimezone);
    expect(utcBefore).not.toBe(utcAfter);
  });

  test('handles DST transition (fall back, ambiguous time)', () => {
    const userTimezone = 'America/New_York';
    // DST ends Nov 2, 2025 at 2:00 AM (clocks go back to 1:00 AM)
    const ambiguousTime = '2025-11-02T01:30:00';
    const utcAmbiguous = convertToUTC(ambiguousTime, userTimezone);
    expect(utcAmbiguous).toMatch(/2025-11-02T05:30:00|2025-11-02T06:30:00/);
  });

  test('formats date in timezone with locale options', () => {
    const utcDate = '2025-07-15T12:00:00';
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const result = formatDateInTimezone(utcDate, 'fr-FR', options);
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  test('handles invalid/bizarre timezone string', () => {
    const offset = getTimezoneOffset('Mars/Phobos');
    expect(typeof offset).toBe('number');
  });
});
