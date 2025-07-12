# Calendar App React Frontend

A responsive React-based frontend for the Calendar App with user authentication functionality.

## Features

- **User Registration**: Create new accounts with name, username, password, and timezone
- **User Login**: Secure authentication with username/password
- **Password Management**: Change password functionality
- **Responsive Design**: Works on desktop and mobile devices
- **Pastel UI Theme**: Clean, modern interface with soft colors
- **Form Validation**: Comprehensive client-side validation
- **Secure Authentication**: Password hashing and token-based auth

## Tech Stack

- React 18
- React Router DOM
- Axios for API calls
- CSS3 with responsive design
- Jest and React Testing Library for testing

## Installation and Setup

1. Navigate to the react-frontend directory:
   ```bash
   cd react-frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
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

The frontend connects to the Spring Boot backend at `http://localhost:8080/api`. Make sure the backend server is running before using the application.

## Project Structure

```
src/
├── components/
│   ├── LoginRegister.js    # Login/Registration form
│   └── Dashboard.js        # User dashboard
├── context/
│   └── AuthContext.js      # Authentication context
├── services/
│   └── api.js             # API service layer
├── __tests__/             # Test files
├── App.js                 # Main app component
├── App.css               # Styles
└── index.js              # Entry point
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
- Form validation
- Token-based authentication
- Secure password requirements
- XSS protection through React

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
