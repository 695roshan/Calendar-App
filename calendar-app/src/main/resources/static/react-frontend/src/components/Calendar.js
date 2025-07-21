import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { eventService, eventUserService } from '../services/api';
import { convertFromUTC } from '../utils/timezone';
import EventModal from './EventModal';
import EventSharingModal from './EventSharingModal';
import UserProfileDropdown from './UserProfileDropdown';
import './Calendar.css';

const Calendar = () => {
  const { user } = useAuth();
  const userTimezone = user?.preferred_timezone || 'UTC';
  const [events, setEvents] = useState([]);
  const [view, setView] = useState('month'); // 'day', 'week', 'month'
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showSharingModal, setShowSharingModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [notificationPermission, setNotificationPermission] = useState('default');
  const [notifiedEvents, setNotifiedEvents] = useState(new Set());
  const [sharedEvents, setSharedEvents] = useState([]);
  const [allEvents, setAllEvents] = useState([]);  // All events (owned + shared)

  // Generate repeated event instances for a given date range
  const generateRepeatedEvents = useCallback((events, startDate, endDate) => {
    const repeatedEvents = [];
    
    events.forEach(event => {
      // Convert UTC dates to user timezone for processing
      const eventStart = convertFromUTC(event.start_date, userTimezone);
      const eventEnd = convertFromUTC(event.end_date, userTimezone);
      
      if (event.repeat === 'NONE' || !event.repeat) {
        // For non-repeating events, add only if they fall within the date range
        // Use a more lenient date comparison that considers the event might span multiple days
        if ((eventStart >= startDate && eventStart <= endDate) || 
            (eventEnd >= startDate && eventEnd <= endDate) ||
            (eventStart <= startDate && eventEnd >= endDate)) {
          repeatedEvents.push({
            ...event,
            // Keep original UTC dates but also provide converted dates for display
            displayStartDate: eventStart,
            displayEndDate: eventEnd
          });
        }
        return;
      }
      
      const eventDuration = eventEnd.getTime() - eventStart.getTime();
      
      // Calculate repeat interval in milliseconds
      let intervalMs = 0;
      switch (event.repeat) {
        case 'HOURLY':
          intervalMs = 60 * 60 * 1000; // 1 hour
          break;
        case 'DAILY':
          intervalMs = 24 * 60 * 60 * 1000; // 1 day
          break;
        case 'WEEKLY':
          intervalMs = 7 * 24 * 60 * 60 * 1000; // 1 week
          break;
        case 'MONTHLY':
          intervalMs = 30 * 24 * 60 * 60 * 1000; // Approximate 1 month
          break;
        case 'YEARLY':
          intervalMs = 365 * 24 * 60 * 60 * 1000; // Approximate 1 year
          break;
        default:
          repeatedEvents.push(event);
          return;
      }
      
      // Generate instances within the date range
      let currentEventStart = new Date(eventStart);
      let instanceCount = 0;
      // Set reasonable limits based on repeat type to prevent infinite loops
      // while still allowing sufficient repetitions for practical use
      let maxInstances;
      switch (event.repeat) {
        case 'HOURLY':
          maxInstances = 744; // ~1 month of hourly events (24 * 31)
          break;
        case 'DAILY':
          maxInstances = 1095; // ~3 years of daily events (365 * 3)
          break;
        case 'WEEKLY':
          maxInstances = 260; // ~5 years of weekly events (52 * 5)
          break;
        case 'MONTHLY':
          maxInstances = 120; // ~10 years of monthly events (12 * 10)
          break;
        case 'YEARLY':
          maxInstances = 50; // 50 years of yearly events
          break;
        default:
          maxInstances = 1000; // Fallback for any other repeat types
      }
      
      while (currentEventStart <= endDate && instanceCount < maxInstances) {
        if (currentEventStart >= startDate) {
          const currentEventEnd = new Date(currentEventStart.getTime() + eventDuration);
          
          if (instanceCount === 0) {
            // For the original event, preserve the original UTC dates
            repeatedEvents.push({
              ...event,
              displayStartDate: currentEventStart,
              displayEndDate: currentEventEnd,
              isRepeatedInstance: false,
              originalEventId: event.event_id
            });
          } else {
            // For repeated instances, use the calculated dates
            repeatedEvents.push({
              ...event,
              event_id: `${event.event_id}_${instanceCount}`,
              start_date: currentEventStart.toISOString(),
              end_date: currentEventEnd.toISOString(),
              displayStartDate: currentEventStart,
              displayEndDate: currentEventEnd,
              isRepeatedInstance: true,
              originalEventId: event.event_id
            });
          }
        }
        
        // Calculate next occurrence
        if (event.repeat === 'MONTHLY') {
          // Handle monthly repetition more accurately
          currentEventStart = new Date(currentEventStart);
          currentEventStart.setMonth(currentEventStart.getMonth() + 1);
        } else if (event.repeat === 'YEARLY') {
          // Handle yearly repetition more accurately
          currentEventStart = new Date(currentEventStart);
          currentEventStart.setFullYear(currentEventStart.getFullYear() + 1);
        } else {
          currentEventStart = new Date(currentEventStart.getTime() + intervalMs);
        }
        
        instanceCount++;
      }
    });
    
    return repeatedEvents;
  }, [userTimezone]);

  // Request notification permission when component mounts
  useEffect(() => {
    const requestNotificationPermission = async () => {
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);
      }
    };
    
    requestNotificationPermission();
  }, []);

  // Check for upcoming events and send notifications
  useEffect(() => {
    if (notificationPermission !== 'granted' || allEvents.length === 0) return;

    const checkUpcomingEvents = () => {
      // Get current system time and convert to user timezone
      const now = new Date();
      
      // Convert system time to user timezone properly
      let nowInUserTz;
      if (userTimezone === 'UTC') {
        // If user timezone is UTC, convert system time to UTC
        nowInUserTz = new Date(now.getTime() + (now.getTimezoneOffset() * 60 * 1000));
      } else {
        // For other timezones, use browser's built-in conversion
        const nowInUserTzString = now.toLocaleString('sv-SE', { timeZone: userTimezone });
        nowInUserTz = new Date(nowInUserTzString);
      }
      
      const in15MinutesInUserTz = new Date(nowInUserTz.getTime() + 15 * 60 * 1000);

      // Generate expanded events for the next 24 hours
      const in24HoursInUserTz = new Date(nowInUserTz.getTime() + 24 * 60 * 60 * 1000);
      const expandedEvents = generateRepeatedEvents(allEvents, nowInUserTz, in24HoursInUserTz);

      expandedEvents.forEach(event => {
        // Convert event time from UTC to user timezone
        const eventStartInUserTz = convertFromUTC(event.start_date, userTimezone);
        const eventKey = `${event.event_id}_${event.start_date}`;
        
        // Skip if we already notified for this event instance
        if (notifiedEvents.has(eventKey)) return;

        // Check if event is starting in the next 15 minutes (comparing user timezone times)
        if (eventStartInUserTz >= nowInUserTz && eventStartInUserTz <= in15MinutesInUserTz) {
          const timeUntilEvent = Math.ceil((eventStartInUserTz - nowInUserTz) / (1000 * 60)); // minutes
          
          const eventTitle = event.isShared ? `${event.title} (Shared)` : event.title;
          
          const notification = new Notification(`Upcoming Event: ${eventTitle}`, {
            body: `Starting in ${timeUntilEvent} minute${timeUntilEvent !== 1 ? 's' : ''}${event.location ? ` at ${event.location}` : ''}`,
            icon: '/favicon.ico',
            tag: eventKey, // Prevents duplicate notifications
            requireInteraction: false,
            silent: false
          });

          // Mark this event as notified
          setNotifiedEvents(prev => new Set(prev).add(eventKey));

          // Auto-close notification after 10 seconds
          setTimeout(() => {
            notification.close();
          }, 10000);

          // Optional: Handle notification click to focus on the event
          notification.onclick = () => {
            window.focus();
            notification.close();
            // You could also open the event modal here if desired
            // handleEventClick(event);
          };
        }
      });
    };

    // Check immediately and then every minute
    checkUpcomingEvents();
    const intervalId = setInterval(checkUpcomingEvents, 60000); // Check every minute

    return () => clearInterval(intervalId);
  }, [allEvents, notificationPermission, notifiedEvents, userTimezone, generateRepeatedEvents]);

  // Clean up old notified events to prevent memory buildup
  useEffect(() => {
    const cleanupNotifiedEvents = () => {
      const now = new Date();
      const cutoffTime = new Date(now.getTime() - 2 * 60 * 60 * 1000); // 2 hours ago
      
      setNotifiedEvents(prev => {
        const updated = new Set();
        prev.forEach(eventKey => {
          // Extract timestamp from eventKey and keep if recent
          const parts = eventKey.split('_');
          if (parts.length >= 2) {
            const eventTime = new Date(parts.slice(1).join('_'));
            if (eventTime > cutoffTime) {
              updated.add(eventKey);
            }
          }
        });
        return updated;
      });
    };

    // Clean up every hour
    const cleanupInterval = setInterval(cleanupNotifiedEvents, 60 * 60 * 1000);
    return () => clearInterval(cleanupInterval);
  }, []);

  const fetchEvents = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Get events owned by the user
      const allEventsData = await eventService.getAllEvents();
      const ownedEvents = allEventsData.filter(event => event.owner_id === user.id);
      
      // Get events shared with the user
      const userEventRelations = await eventUserService.getUserEvents(user.id);
      const sharedEventIds = userEventRelations
        .filter(relation => relation.user_id === user.id && relation.event_id)
        .map(relation => relation.event_id);
      
      const sharedEventsData = [];
      for (const eventId of sharedEventIds) {
        try {
          const sharedEvent = await eventService.getEventById(eventId);
          sharedEventsData.push({
            ...sharedEvent,
            isShared: true,
            canEdit: userEventRelations.find(rel => rel.event_id === eventId)?.can_edit || false
          });
        } catch (error) {
          console.warn(`Could not fetch shared event ${eventId}:`, error);
        }
      }
      
      // Combine owned and shared events
      const combinedEvents = [
        ...ownedEvents.map(event => ({ ...event, isOwned: true, canEdit: true })),
        ...sharedEventsData
      ];
      
      setEvents(ownedEvents); // Keep original events for generating repeated instances
      setSharedEvents(sharedEventsData);
      setAllEvents(combinedEvents);
    } catch (error) {
      console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Refetch events when user timezone changes
  useEffect(() => {
    if (user?.preferred_timezone) {
      fetchEvents();
    }
  }, [user?.preferred_timezone, fetchEvents]);

  const handleDateClick = (date) => {
    // Create a time string in the user's timezone instead of using local system time
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    
    // For monthly view, default to 9 AM for new events
    const timeString = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T09:00:00`;
    
    setSelectedDate(timeString);
    setSelectedEvent(null);
    setShowEventModal(true);
  };

  const handleEventClick = (event, action = 'edit') => {
    // If it's a repeated instance, find the original event
    const originalEvent = event.isRepeatedInstance 
      ? allEvents.find(e => e.event_id === event.originalEventId)
      : event;
    
    if (action === 'share') {
      setSelectedEvent(originalEvent || event);
      setShowSharingModal(true);
    } else {
      setSelectedEvent(originalEvent || event);
      setSelectedDate(null);
      setShowEventModal(true);
    }
  };

  const handleEventSave = async (eventData) => {
    try {
      if (selectedEvent) {
        // Get the actual event ID (not the repeated instance ID)
        const actualEventId = selectedEvent.originalEventId || selectedEvent.event_id;
        
        // Update existing event - ensure all fields are properly formatted
        const updateData = {
          event_id: actualEventId,
          owner_id: selectedEvent.owner_id,
          title: eventData.title || '',
          description: eventData.description || '',
          start_date: eventData.start_date,
          end_date: eventData.end_date,
          tag: eventData.tag || '',
          location: eventData.location || '',
          repeat: eventData.repeat || 'NONE',
          is_all_day: Boolean(eventData.is_all_day),
          color: eventData.color || '#6b73ff'
        };
        await eventService.updateEvent(actualEventId, updateData);
      } else {
        // Create new event
        const lastEventId = await eventService.getLastEventId();
        const newEvent = {
          ...eventData,
          event_id: lastEventId + 1,
          owner_id: user.id
        };
        await eventService.createEvent(newEvent);
      }
      fetchEvents();
      setShowEventModal(false);
    } catch (error) {
      console.error('Error saving event:', error);
      alert('Failed to save event. Please try again.');
    }
  };

  const handleEventDelete = async (eventId) => {
    try {
      // For repeated instances, we need to get the original event ID
      const actualEventId = selectedEvent?.originalEventId || selectedEvent?.event_id || eventId;
      
      await eventService.deleteEvent(actualEventId);
      fetchEvents();
      setShowEventModal(false);
    } catch (error) {
      console.error('Error deleting event:', error);
      alert('Failed to delete event. Please try again.');
    }
  };

  const navigateDate = (direction) => {
    const newDate = new Date(currentDate);
    
    switch (view) {
      case 'day':
        newDate.setDate(newDate.getDate() + direction);
        break;
      case 'week':
        newDate.setDate(newDate.getDate() + (direction * 7));
        break;
      case 'month':
        newDate.setMonth(newDate.getMonth() + direction);
        break;
      default:
        // Default to month view behavior
        newDate.setMonth(newDate.getMonth() + direction);
        break;
    }
    
    setCurrentDate(newDate);
  };

  const getDateString = () => {
    const options = view === 'month' 
      ? { year: 'numeric', month: 'long' }
      : { year: 'numeric', month: 'long', day: 'numeric' };
    
    if (view === 'week') {
      const startOfWeek = new Date(currentDate);
      startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      
      return `${startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${endOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }
    
    return currentDate.toLocaleDateString('en-US', options);
  };

  const renderDayView = () => {
    // Generate expanded events for the day view including repeated instances
    const startOfDay = new Date(currentDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(currentDate);
    endOfDay.setHours(23, 59, 59, 999);
    
    const expandedEvents = generateRepeatedEvents(allEvents, startOfDay, endOfDay);
    const dayEvents = expandedEvents.filter(event => {
      // Use display dates (converted to user timezone) for filtering
      const eventStart = event.displayStartDate || convertFromUTC(event.start_date, userTimezone);
      const eventEnd = event.displayEndDate || convertFromUTC(event.end_date, userTimezone);
      
      if (event.is_all_day) {
        return eventStart.toDateString() === currentDate.toDateString() ||
               (eventStart <= currentDate && eventEnd >= currentDate);
      }
      
      return eventStart.toDateString() === currentDate.toDateString();
    });
    
    const hours = Array.from({ length: 24 }, (_, i) => i);

    // Process events to calculate their position and height
    const processedEvents = dayEvents.map(event => {
      if (event.is_all_day) {
        return {
          ...event,
          startHour: 0,
          duration: 24,
          isAllDay: true
        };
      }

      // Use display dates (converted to user timezone) for positioning
      const startDate = event.displayStartDate || convertFromUTC(event.start_date, userTimezone);
      const endDate = event.displayEndDate || convertFromUTC(event.end_date, userTimezone);
      
      // Calculate start hour and minutes
      const startHour = startDate.getHours();
      const startMinutes = startDate.getMinutes();
      const endHour = endDate.getHours();
      const endMinutes = endDate.getMinutes();
      
      // Calculate duration in hours
      const durationHours = (endHour - startHour) + (endMinutes - startMinutes) / 60;
      
      return {
        ...event,
        startHour,
        startMinutes,
        endHour: startHour + durationHours,
        duration: Math.max(0.5, durationHours), // Minimum 30 minutes
        isAllDay: false
      };
    });

    // Helper function to get ALL overlapping events across the entire duration
    const getAllOverlappingEvents = (targetEvent) => {
      if (targetEvent.isAllDay) return [targetEvent];
      
      return processedEvents.filter(event => {
        if (event.isAllDay || event.event_id === targetEvent.event_id) return false;
        
        // Check if events overlap at any point
        const aStart = event.startHour;
        const aEnd = event.endHour;
        const bStart = targetEvent.startHour;
        const bEnd = targetEvent.endHour;
        
        return (aStart < bEnd && aEnd > bStart);
      }).concat([targetEvent]);
    };

    // Create layout for overlapping events
    const eventLayout = new Map();
    const processedTimedEvents = processedEvents.filter(e => !e.isAllDay);
    
    processedTimedEvents.forEach(event => {
      if (!eventLayout.has(event.event_id)) {
        const overlappingEvents = getAllOverlappingEvents(event);
        const totalOverlapping = overlappingEvents.length;
        
        overlappingEvents.forEach((e, index) => {
          eventLayout.set(e.event_id, {
            width: 100 / totalOverlapping,
            left: (index * 100) / totalOverlapping,
            totalOverlapping
          });
        });
      }
    });

    return (
      <div className="day-view" data-testid="day-view">
        <div className="time-grid">
          {/* All-day events section */}
          {processedEvents.some(e => e.isAllDay) && (
            <div className="all-day-section">
              <div className="all-day-label">All day</div>
              <div className="all-day-events">
                {processedEvents.filter(e => e.isAllDay).map(event => (
                  <div 
                    key={event.event_id} 
                    className={`event-item all-day-event ${event.isRepeatedInstance ? 'repeated-event' : ''} ${event.isShared ? 'shared-event' : ''}`}
                    style={{ backgroundColor: event.color || '#6b73ff' }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      if (event.isOwned || event.canEdit) {
                        handleEventClick(event, 'share');
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEventClick(event);
                    }}
                    title={`${event.isRepeatedInstance ? `${event.title} (Recurring)` : event.title}${event.isShared ? ' (Shared)' : ''} - Right-click to share`}
                  >
                    <div className="event-title">
                      {event.isShared && <span className="shared-indicator">👥</span>}
                      {event.title}
                      {event.isRepeatedInstance && <span className="repeat-indicator">↻</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Time slots */}
          <div className="time-slots">
            {hours.map(hour => {
              // Get events that start in this hour to render them
              const eventsStartingHere = processedEvents.filter(event => 
                !event.isAllDay && event.startHour === hour
              );
              
              return (
                <div key={hour} className="hour-slot" onClick={() => {
                  // Create a date string in the user's timezone instead of using local system time
                  const year = currentDate.getFullYear();
                  const month = currentDate.getMonth() + 1;
                  const day = currentDate.getDate();
                  
                  // Create time string in user timezone format for the clicked hour
                  const timeString = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:00:00`;
                  
                  // Pass the time string directly instead of a Date object to avoid system timezone interference
                  setSelectedDate(timeString);
                  setSelectedEvent(null);
                  setShowEventModal(true);
                }}>
                  <div className="hour-label">
                    {hour === 0 ? '12 AM' : 
                     hour < 12 ? `${hour} AM` : 
                     hour === 12 ? '12 PM' : 
                     `${hour - 12} PM`}
                  </div>
                  <div className="hour-content">
                    {eventsStartingHere.map((event) => {
                      const layout = eventLayout.get(event.event_id);
                      const topOffset = (event.startMinutes / 60) * 100;
                      const height = (event.duration * 100);
                      
                      return (
                        <div 
                          key={event.event_id} 
                          className={`event-item timed-event ${event.isRepeatedInstance ? 'repeated-event' : ''} ${event.isShared ? 'shared-event' : ''}`}
                          style={{ 
                            backgroundColor: event.color || '#6b73ff',
                            top: `${topOffset}%`,
                            height: `${height}%`,
                            width: `${layout.width}%`,
                            left: `${layout.left}%`,
                            position: 'absolute',
                            zIndex: 10,
                            marginRight: '2px'
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            if (event.isOwned || event.canEdit) {
                              handleEventClick(event, 'share');
                            }
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEventClick(event);
                          }}
                          title={`${event.isRepeatedInstance ? `${event.title} (Recurring)` : event.title}${event.isShared ? ' (Shared)' : ''} - Right-click to share`}
                        >
                          <div className="event-title">
                            {event.isShared && <span className="shared-indicator">👥</span>}
                            {event.title}
                            {event.isRepeatedInstance && <span className="repeat-indicator">↻</span>}
                          </div>
                          <div className="event-time">
                            {(() => {
                              const startDate = event.displayStartDate || convertFromUTC(event.start_date, userTimezone);
                              const endDate = event.displayEndDate || convertFromUTC(event.end_date, userTimezone);
                              return `${startDate.toLocaleTimeString('en-US', { 
                                 hour: 'numeric', 
                                 minute: '2-digit',
                                 hour12: true 
                               })} - ${endDate.toLocaleTimeString('en-US', { 
                                 hour: 'numeric', 
                                 minute: '2-digit',
                                 hour12: true 
                               })}`;
                            })()}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderWeekView = () => {
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
    
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      return date;
    });

    const hours = Array.from({ length: 24 }, (_, i) => i);

    // Process events for each day with improved overlap detection
    const processEventsForDay = (day) => {
      // Generate expanded events for this specific day
      const startOfDay = new Date(day);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(day);
      endOfDay.setHours(23, 59, 59, 999);
      
      const expandedEvents = generateRepeatedEvents(allEvents, startOfDay, endOfDay);
      const dayEvents = expandedEvents.filter(event => {
        // Use display dates (converted to user timezone) for filtering
        const eventStart = event.displayStartDate || convertFromUTC(event.start_date, userTimezone);
        const eventEnd = event.displayEndDate || convertFromUTC(event.end_date, userTimezone);
        
        if (event.is_all_day) {
          return eventStart.toDateString() === day.toDateString() ||
                 (eventStart <= day && eventEnd >= day);
        }
        
        return eventStart.toDateString() === day.toDateString();
      });
      
      const processedEvents = dayEvents.map(event => {
        if (event.is_all_day) {
          return {
            ...event,
            startHour: 0,
            duration: 24,
            isAllDay: true
          };
        }

        // Use display dates (converted to user timezone) for positioning
        const startDate = event.displayStartDate || convertFromUTC(event.start_date, userTimezone);
        const endDate = event.displayEndDate || convertFromUTC(event.end_date, userTimezone);
        
        const startHour = startDate.getHours();
        const startMinutes = startDate.getMinutes();
        const endHour = endDate.getHours();
        const endMinutes = endDate.getMinutes();
        
        const durationHours = (endHour - startHour) + (endMinutes - startMinutes) / 60;
        
        return {
          ...event,
          startHour,
          startMinutes,
          endHour: startHour + durationHours,
          duration: Math.max(0.5, durationHours),
          isAllDay: false
        };
      });

      // Create layout for overlapping events
      const eventLayout = new Map();
      const timedEvents = processedEvents.filter(e => !e.isAllDay);
      
      timedEvents.forEach(event => {
        if (!eventLayout.has(event.event_id)) {
          const overlappingEvents = timedEvents.filter(other => {
            if (other.event_id === event.event_id) return true;
            return (event.startHour < other.endHour && event.endHour > other.startHour);
          });
          
          const totalOverlapping = overlappingEvents.length;
          overlappingEvents.forEach((e, index) => {
            eventLayout.set(e.event_id, {
              width: 100 / totalOverlapping,
              left: (index * 100) / totalOverlapping,
              totalOverlapping
            });
          });
        }
      });

      return { processedEvents, eventLayout };
    };

    return (
      <div className="week-view" data-testid="week-view">
        {/* All-day events section */}
        <div className="week-all-day-section">
          <div className="time-column-header">All day</div>
          <div className="week-all-day-columns">
            {weekDays.map(day => {
              const { processedEvents } = processEventsForDay(day);
              const allDayEvents = processedEvents.filter(e => e.isAllDay);
              
              return (
                <div key={day.toISOString()} className="all-day-column">
                  {allDayEvents.map(event => (
                    <div 
                      key={event.event_id} 
                      className={`week-all-day-event ${event.isRepeatedInstance ? 'repeated-event' : ''} ${event.isShared ? 'shared-event' : ''}`}
                      style={{ backgroundColor: event.color || '#6b73ff' }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (event.isOwned || event.canEdit) {
                          handleEventClick(event, 'share');
                        }
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEventClick(event);
                      }}
                      title={`${event.isRepeatedInstance ? `${event.title} (Recurring)` : event.title}${event.isShared ? ' (Shared)' : ''} - Right-click to share`}
                    >
                      <div className="event-title">
                        {event.isShared && <span className="shared-indicator">👥</span>}
                        {event.title}
                        {event.isRepeatedInstance && <span className="repeat-indicator">↻</span>}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        <div className="week-header">
          <div className="time-column-header"></div>
          <div className="week-days-header">
            {weekDays.map(day => (
              <div key={day.toISOString()} className="day-header">
                <div className="day-name">
                  {day.toLocaleDateString('en-US', { weekday: 'short' })}
                </div>
                <div className="day-number">
                  {day.getDate()}
                </div>
              </div>
            ))}
          </div>
        </div>
        
        <div className="week-grid">
          {hours.map(hour => (
            <div key={hour} className="week-hour-row">
              <div className="time-label">
                {hour === 0 ? '12 AM' : 
                 hour < 12 ? `${hour} AM` : 
                 hour === 12 ? '12 PM' : 
                 `${hour - 12} PM`}
              </div>
              <div className="week-hour-cells">
                {weekDays.map(day => {
                  const { processedEvents, eventLayout } = processEventsForDay(day);
                  const eventsStartingHere = processedEvents.filter(event => 
                    !event.isAllDay && event.startHour === hour
                  );
                  
                  return (
                    <div 
                      key={`${day.toISOString()}-${hour}`}
                      className="week-hour-cell"
                      onClick={() => {
                        // Create a date string in the user's timezone instead of using local system time
                        const year = day.getFullYear();
                        const month = day.getMonth() + 1;
                        const dayOfMonth = day.getDate();
                        
                        // Create time string in user timezone format for the clicked hour
                        const timeString = `${year}-${String(month).padStart(2, '0')}-${String(dayOfMonth).padStart(2, '0')}T${String(hour).padStart(2, '0')}:00:00`;
                        
                        // Pass the time string directly instead of a Date object to avoid system timezone interference
                        setSelectedDate(timeString);
                        setSelectedEvent(null);
                        setShowEventModal(true);
                      }}
                    >
                      {eventsStartingHere.map((event) => {
                        const layout = eventLayout.get(event.event_id);
                        const topOffset = (event.startMinutes / 60) * 100;
                        const height = (event.duration * 100);
                      
                        return (
                          <div 
                            key={event.event_id} 
                            className={`week-event-item ${event.isRepeatedInstance ? 'repeated-event' : ''} ${event.isShared ? 'shared-event' : ''}`}
                            style={{ 
                              backgroundColor: event.color || '#6b73ff',
                              top: `${topOffset}%`,
                              height: `${height}%`,
                              width: `${layout.width}%`,
                              left: `${layout.left}%`,
                              position: 'absolute',
                              zIndex: 10,
                              marginRight: '1px'
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              if (event.isOwned || event.canEdit) {
                                handleEventClick(event, 'share');
                              }
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEventClick(event);
                            }}
                            title={`${event.isRepeatedInstance ? `${event.title} (Recurring)` : event.title}${event.isShared ? ' (Shared)' : ''} - Right-click to share`}
                          >
                            <div className="event-title">
                              {event.isShared && <span className="shared-indicator">👥</span>}
                              {event.title}
                              {event.isRepeatedInstance && <span className="repeat-indicator">↻</span>}
                            </div>
                            <div className="event-time">
                              {(() => {
                                const startDate = event.displayStartDate || convertFromUTC(event.start_date, userTimezone);
                                const endDate = event.displayEndDate || convertFromUTC(event.end_date, userTimezone);
                                return `${startDate.toLocaleTimeString('en-US', { 
                                   hour: 'numeric', 
                                   minute: '2-digit',
                                   hour12: true 
                                 })} - ${endDate.toLocaleTimeString('en-US', { 
                                   hour: 'numeric', 
                                   minute: '2-digit',
                                   hour12: true 
                                 })}`;
                              })()}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                );
              })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderMonthView = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(firstDay.getDate() - firstDay.getDay());
    
    // Generate expanded events for the entire month view
    const monthStartDate = new Date(startDate);
    const monthEndDate = new Date(lastDay);
    monthEndDate.setDate(monthEndDate.getDate() + (6 - lastDay.getDay()));
    
    const expandedEventsForMonth = generateRepeatedEvents(allEvents, monthStartDate, monthEndDate);
    
    const weeks = [];
    const currentWeekDate = new Date(startDate);
    
    while (currentWeekDate <= lastDay || currentWeekDate.getDay() !== 0) {
      const week = [];
      for (let i = 0; i < 7; i++) {
        week.push(new Date(currentWeekDate));
        currentWeekDate.setDate(currentWeekDate.getDate() + 1);
      }
      weeks.push(week);
      
      if (currentWeekDate.getMonth() > month && currentWeekDate.getDay() === 0) {
        break;
      }
    }

    const getEventsForDateInMonth = (date) => {
      const filteredEvents = expandedEventsForMonth.filter(event => {
        // Use display dates (converted to user timezone) for filtering
        const eventStart = event.displayStartDate || convertFromUTC(event.start_date, userTimezone);
        const eventEnd = event.displayEndDate || convertFromUTC(event.end_date, userTimezone);
        
        if (event.is_all_day) {
          return eventStart.toDateString() === date.toDateString() ||
                 (eventStart <= date && eventEnd >= date);
        }
        
        return eventStart.toDateString() === date.toDateString();
      });
      
      return filteredEvents;
    };

    return (
      <div className="month-view" data-testid="month-view">
        <div className="month-header">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="month-day-header">{day}</div>
          ))}
        </div>
        
        <div className="month-grid">
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="month-week">
              {week.map(date => {
                const isCurrentMonth = date.getMonth() === month;
                const isToday = date.toDateString() === new Date().toDateString();
                const dayEvents = getEventsForDateInMonth(date);

                return (
                  <div 
                    key={date.toISOString()}
                    className={`month-day ${!isCurrentMonth ? 'other-month' : ''} ${isToday ? 'today' : ''}`}
                    onClick={() => handleDateClick(date)}
                  >
                    <div className="day-number">{date.getDate()}</div>
                    <div className="day-events">
                      {dayEvents.slice(0, 3).map((event, index) => (
                        <div 
                          key={`${event.event_id}-${event.start_date}-${index}`}
                          className={`month-event-item ${event.isRepeatedInstance ? 'repeated-event' : ''} ${event.isShared ? 'shared-event' : ''}`}
                          style={{ backgroundColor: event.color || '#6b73ff' }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            if (event.isOwned || event.canEdit) {
                              handleEventClick(event, 'share');
                            }
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEventClick(event);
                          }}
                          title={`${event.isRepeatedInstance ? `${event.title} (Recurring)` : event.title}${event.isShared ? ' (Shared)' : ''} - Right-click to share`}
                        >
                          {event.isShared && <span className="shared-indicator">👥</span>}
                          {event.title}
                          {event.isRepeatedInstance && <span className="repeat-indicator">↻</span>}
                        </div>
                      ))}
                      {dayEvents.length > 3 && (
                        <div className="more-events">
                          +{dayEvents.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderView = () => {
    switch (view) {
      case 'day':
        return renderDayView();
      case 'week':
        return renderWeekView();
      case 'month':
        return renderMonthView();
      default:
        return renderMonthView();
    }
  };

  if (loading) {
    return (
      <div className="calendar-loading">
        <div className="loading-spinner" data-testid="loading-spinner"></div>
        <p>Loading your calendar...</p>
      </div>
    );
  }

  return (
    <div className="calendar-container" data-testid="calendar-container">
      <div className="calendar-top-header">
        <h1>Calendar</h1>
        <div className="header-controls">
          {notificationPermission === 'denied' && (
            <div className="notification-warning" title="Enable notifications in your browser settings to receive event reminders">
              🔕 Notifications disabled
            </div>
          )}
          {notificationPermission === 'granted' && (
            <div className="notification-status" title="You'll receive notifications for upcoming events">
              🔔 Notifications enabled
            </div>
          )}
          <UserProfileDropdown />
        </div>
      </div>
      
      <div className="calendar-header">
        <div className="calendar-navigation">
          <button 
            className="nav-btn" 
            onClick={() => navigateDate(-1)}
          >
            ←
          </button>
          
          <h2 className="calendar-title" data-testid="calendar-title">{getDateString()}</h2>
          
          <button 
            className="nav-btn" 
            onClick={() => navigateDate(1)}
          >
            →
          </button>
        </div>
        
        <div className="calendar-actions">
          <button 
            className="btn btn-primary"
            onClick={() => {
              setSelectedDate(new Date());
              setSelectedEvent(null);
              setShowEventModal(true);
            }}
          >
            + New Event
          </button>
          
          <div className="view-switcher">
            {['day', 'week', 'month'].map(viewType => (
              <button
                key={viewType}
                className={`view-btn ${view === viewType ? 'active' : ''}`}
                onClick={() => setView(viewType)}
              >
                {viewType.charAt(0).toUpperCase() + viewType.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>
      
      <div className="calendar-content">
        {renderView()}
      </div>
      
      {showEventModal && (
        <EventModal
          event={selectedEvent}
          date={selectedDate}
          onSave={handleEventSave}
          onDelete={handleEventDelete}
          onShare={(event) => {
            setSelectedEvent(event);
            setShowEventModal(false);
            setShowSharingModal(true);
          }}
          onClose={() => setShowEventModal(false)}
        />
      )}
      
      {showSharingModal && (
        <EventSharingModal
          event={selectedEvent}
          onClose={() => setShowSharingModal(false)}
          onCollaboratorsUpdated={fetchEvents}
        />
      )}
    </div>
  );
};

export default Calendar;