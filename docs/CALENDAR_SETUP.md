# Calendar Frontend Implementation

## Overview

A full-stack calendar application has been implemented, featuring a Spring Boot backend and a React-based frontend. The system supports user authentication, event management, and seamless integration between client and server. After successful login, users can access a Google Calendar-inspired interface with multiple view modes.

## Features Implemented

### Calendar Views
- **Daily View**: Shows events for a single day
- **Weekly View**: 7-day week view with time slots
- **Monthly View**: Full month grid with all events displayed

### Event Management
- **Create Events**: Click on any date/time to create new events
- **Edit Events**: Click on existing events to modify them
- **Delete Events**: Remove events through the event modal
- **All-day Events**: Support for full-day events
- **Recurring Events**: Daily, weekly, monthly repeat options
- **Color Coding**: Different colors for event categories

### Navigation
- **Date Navigation**: Previous/Next buttons for all views
- **Today Button**: Quick return to current date
- **View Switching**: Easy toggle between daily, weekly, and monthly views
- **Dashboard Integration**: Back button to return to dashboard

## Files Created/Modified

### New Components

#### Frontend (React)
1. **Calendar.js** - Main calendar component with all three view modes
2. **EventModal.js** - Modal for creating and editing events
3. **Calendar.css** - Google Calendar-inspired styling
4. **EventModal.css** - Modal styling with animations

#### Backend (Spring Boot)
1. **EventController.java** - REST API for event CRUD operations
2. **UserController.java** - REST API for user management
3. **EventRepository.java** - JPA repository for event persistence
4. **UserRepository.java** - JPA repository for user persistence
5. **EventUserController.java** - API for event sharing and permissions
6. **application.properties** - Database and server configuration
7. **schema.sql** - Database schema initialization

### Modified Files
1. **App.js** - Added calendar route
2. **Dashboard.js** - Added calendar navigation button
3. **api.js** - Added comprehensive event service functions
4. **App.css** - Added header button styling

## API Integration

The calendar integrates with existing Spring Boot backend APIs:

### Event Service Functions
- `getAllEvents()` - Fetch all events
- `getEventById(id)` - Get specific event
- `createEvent(data)` - Create new event
- `updateEvent(id, data)` - Update existing event
- `deleteEvent(id)` - Remove event
- `getLastEventId()` - Get next available ID

### Backend REST Endpoints
- `/api/events` - CRUD operations for events
- `/api/users` - User registration, login, and profile
- `/api/event-users` - Event sharing and permissions

### Filtering
Events are filtered by owner_id to show only user's events.

## How to Start the Application

### Backend (Spring Boot)
1. Navigate to the calendar-app directory
2. Run: `mvn spring-boot:run`
3. Backend will start on http://localhost:8080

### Frontend (React)
1. Navigate to: `calendar-app/src/main/resources/static/react-frontend`
2. Install dependencies: `npm install`
3. Start development server: `npm start`
4. Frontend will start on http://localhost:3000

### Full Application
1. Open browser to http://localhost:3000
2. Login with existing credentials
3. Click "Calendar" button on dashboard
4. Enjoy the full calendar functionality!

## User Flow

1. **Login** → LoginRegister component
2. **Dashboard** → User profile and navigation
3. **Calendar** → Full calendar interface with:
   - View mode selection (Day/Week/Month)
   - Date navigation
   - Event creation/editing
   - Event display and management

## Architecture Overview

### Backend Overview
- **Framework:** Spring Boot (Java)
- **Database:** H2 (in-memory, file-based)
- **Persistence:** Spring Data JPA, Hibernate
- **API:** RESTful endpoints for events, users, and sharing
- **Authentication:** JWT-based authentication and authorization
- **Testing:** JUnit, integration/system tests
- **Configuration:** `application.properties`, `schema.sql`

### Frontend Overview
- **Framework:** React (JavaScript)
- **State Management:** React hooks, Context API (AuthContext)
- **Routing:** React Router
- **API Integration:** Fetch/Axios for REST calls to backend
- **Styling:** CSS modules, Google Calendar-inspired design
- **Testing:** Jest, React Testing Library

## Design Features

### Google Calendar Inspired
- Clean, modern interface
- Familiar navigation patterns
- Color-coded events
- Responsive design
- Smooth animations

### Responsive Design
- Works on desktop and mobile
- Adaptive layouts for different screen sizes
- Touch-friendly controls

## Technical Details

### Backend
- **Spring Boot** for REST API and business logic
- **Spring Data JPA** for ORM and database access
- **H2 Database** for development and testing (file: `data/calendar.mv.db`)
- **JWT Authentication** for secure user sessions
- **Controllers** for events, users, and sharing logic
- **Repositories** for data persistence
- **System and integration tests** for backend reliability

### Frontend
- **React hooks** for component and global state
- **AuthContext** for authentication state
- **API service layer** for backend communication
- **Native JavaScript Date** for date handling and calculations
- **Timezone-aware** event display
- **Responsive UI** with modern CSS
- **Error handling** with user-friendly messages and loading states

### Integration
- **RESTful API** connects frontend and backend
- **JWT tokens** passed in API requests for authentication
- **Event and user data** synchronized between client and server

The calendar application is now fully functional, with robust backend and frontend integration, and ready for use!
