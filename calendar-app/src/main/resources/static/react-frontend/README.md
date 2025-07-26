# Calendar App React Frontend

A responsive React-based frontend for the Calendar App with user authentication functionality.


## Features

- **User Registration & Login**: Create accounts, login securely with username/password
- **Password Management**: Change password functionality from profile dropdown
- **User Profile Management**: Change timezone, view profile, logout
- **Event Management**: Create, edit, delete events in a calendar view
- **Event Sharing & Collaboration**: Share events via invite or link, manage collaborators, set permissions
- **Shared Event View**: Access shared events via unique link, join shared events
- **Timezone Support**: All events and users support timezones
- **Responsive Design**: Works on desktop and mobile devices
- **Pastel UI Theme**: Clean, modern interface with soft colors
- **Form Validation**: Comprehensive client-side validation for all forms
- **Secure Authentication**: Password hashing, token-based auth, secure storage

## Tech Stack

- React 18
- React Router DOM
- Axios for API calls
- CSS3 with responsive design
- Jest and React Testing Library for testing

## Installation and Setup

1. Navigate to the react-frontend directory:
   ```cmd
   cd calendar-app\src\main\resources\static\react-frontend
   ```

2. Install dependencies:
   ```cmd
   npm install
   ```

3. Start the development server:
   ```cmd
   npm start
   ```

4. The app will open at `http://localhost:3000`

## Testing

Run the test suite:
```bash
npm test
```

Run tests with coverage:
```bash
npm test -- --coverage
```

## API Integration

The frontend connects to the Spring Boot backend at `http://localhost:8080/api`.

**Important:**
- Make sure the backend server is running (`cd calendar-app && mvnw spring-boot:run`) before using the frontend.
- In production, the backend will serve the built frontend from the `build/` directory automatically.

## Project Structure

```
src/
├── components/
│   ├── LoginRegister.js        # Login/Registration form
│   ├── Dashboard.js            # User dashboard (profile, timezone, password)
│   ├── Calendar.js             # Main calendar view (month/week/day)
│   ├── EventModal.js           # Create/Edit/Delete event modal
│   ├── EventSharingModal.js    # Share event, invite users, manage permissions
│   ├── SharedEventView.js      # View/join shared events via link
│   └── UserProfileDropdown.js  # Profile dropdown (logout, password, timezone)
├── context/
│   └── AuthContext.js          # Authentication context/provider
├── services/
│   └── api.js                  # API service layer (auth, events, users)
├── utils/
│   ├── timezone.js             # Timezone conversion/formatting utilities
│   └── validation.js           # Form validation utilities
├── __tests__/                  # Unit tests for all major components/utilities
├── App.js                      # Main app component (routing)
├── App.css                     # Styles
└── index.js                    # Entry point
```

## Available Scripts

- `npm start` - Start development server
- `npm test` - Run tests
- `npm run build` - Build for production
- `npm run eject` - Eject from Create React App

## Form Validation

### Registration
- Name: Required, minimum 2 characters
- Username: Required, 3-20 characters, alphanumeric + underscore only
- Password: Required, minimum 8 characters with uppercase, lowercase, and number
- Timezone: Required selection from predefined list

### Login
- Username: Required
- Password: Required

## Security Features

- Client-side password hashing
- Form validation for all user input
- Token-based authentication (JWT)
- Secure password requirements
- XSS protection through React
- Secure event sharing (unique links, permission management)

## Browser Compatibility

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Contributing

1. Follow React best practices
2. Write tests for new components
3. Maintain responsive design
4. Keep the pastel color scheme consistent
