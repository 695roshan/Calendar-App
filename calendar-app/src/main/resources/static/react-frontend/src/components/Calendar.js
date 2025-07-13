import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { eventService } from '../services/api';
import EventModal from './EventModal';
import UserProfileDropdown from './UserProfileDropdown';
import './Calendar.css';

const Calendar = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [view, setView] = useState('month'); // 'day', 'week', 'month'
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [showEventModal, setShowEventModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);

  const fetchEvents = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Since there's no endpoint for events by owner, we'll get all events
      // and filter them on the frontend
      const allEvents = await eventService.getAllEvents();
      const userEvents = allEvents.filter(event => event.owner_id === user.id);
      setEvents(userEvents);
    } catch (error) {
      console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleDateClick = (date) => {
    setSelectedDate(date);
    setSelectedEvent(null);
    setShowEventModal(true);
  };

  const handleEventClick = (event) => {
    setSelectedEvent(event);
    setSelectedDate(null);
    setShowEventModal(true);
  };

  const handleEventSave = async (eventData) => {
    try {
      if (selectedEvent) {
        // Update existing event - include the event_id and owner_id
        const updateData = {
          ...eventData,
          event_id: selectedEvent.event_id,
          owner_id: selectedEvent.owner_id
        };
        await eventService.updateEvent(selectedEvent.event_id, updateData);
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
      await eventService.deleteEvent(eventId);
      fetchEvents();
      setShowEventModal(false);
    } catch (error) {
      console.error('Error deleting event:', error);
    }
  };

  const getEventsForDate = (date) => {
    return events.filter(event => {
      const eventStart = new Date(event.start_date);
      const eventEnd = new Date(event.end_date);
      
      if (event.is_all_day) {
        return eventStart.toDateString() === date.toDateString() ||
               (eventStart <= date && eventEnd >= date);
      }
      
      return eventStart.toDateString() === date.toDateString();
    });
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
    const dayEvents = getEventsForDate(currentDate);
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

      const startDate = new Date(event.start_date);
      const endDate = new Date(event.end_date);
      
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
                    className="event-item all-day-event"
                    style={{ backgroundColor: event.color || '#6b73ff' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEventClick(event);
                    }}
                  >
                    <div className="event-title">{event.title}</div>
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
                  const clickDate = new Date(currentDate);
                  clickDate.setHours(hour, 0, 0, 0);
                  handleDateClick(clickDate);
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
                          className="event-item timed-event"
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
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEventClick(event);
                          }}
                        >
                          <div className="event-title">{event.title}</div>
                          <div className="event-time">
                            {`${new Date(event.start_date).toLocaleTimeString('en-US', { 
                               hour: 'numeric', 
                               minute: '2-digit',
                               hour12: true 
                             })} - ${new Date(event.end_date).toLocaleTimeString('en-US', { 
                               hour: 'numeric', 
                               minute: '2-digit',
                               hour12: true 
                             })}`}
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
      const dayEvents = getEventsForDate(day);
      
      const processedEvents = dayEvents.map(event => {
        if (event.is_all_day) {
          return {
            ...event,
            startHour: 0,
            duration: 24,
            isAllDay: true
          };
        }

        const startDate = new Date(event.start_date);
        const endDate = new Date(event.end_date);
        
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
                      className="week-all-day-event"
                      style={{ backgroundColor: event.color || '#6b73ff' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEventClick(event);
                      }}
                    >
                      <div className="event-title">{event.title}</div>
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
                        const clickDate = new Date(day);
                        clickDate.setHours(hour, 0, 0, 0);
                        handleDateClick(clickDate);
                      }}
                    >
                      {eventsStartingHere.map((event) => {
                        const layout = eventLayout.get(event.event_id);
                        const topOffset = (event.startMinutes / 60) * 100;
                        const height = (event.duration * 100);
                      
                        return (
                          <div 
                            key={event.event_id} 
                            className="week-event-item"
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
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEventClick(event);
                            }}
                          >
                            <div className="event-title">{event.title}</div>
                            <div className="event-time">
                              {`${new Date(event.start_date).toLocaleTimeString('en-US', { 
                                 hour: 'numeric', 
                                 minute: '2-digit',
                                 hour12: true 
                               })} - ${new Date(event.end_date).toLocaleTimeString('en-US', { 
                                 hour: 'numeric', 
                                 minute: '2-digit',
                                 hour12: true 
                               })}`}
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
                const dayEvents = getEventsForDate(date);
                
                return (
                  <div 
                    key={date.toISOString()}
                    className={`month-day ${!isCurrentMonth ? 'other-month' : ''} ${isToday ? 'today' : ''}`}
                    onClick={() => handleDateClick(date)}
                  >
                    <div className="day-number">{date.getDate()}</div>
                    <div className="day-events">
                      {dayEvents.slice(0, 3).map(event => (
                        <div 
                          key={event.event_id}
                          className="month-event-item"
                          style={{ backgroundColor: event.color || '#6b73ff' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEventClick(event);
                          }}
                        >
                          {event.title}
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
        <UserProfileDropdown />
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
          onClose={() => setShowEventModal(false)}
        />
      )}
    </div>
  );
};

export default Calendar;
