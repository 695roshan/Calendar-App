@echo off
echo Starting Calendar App React Frontend...
echo.

cd react-frontend

if not exist node_modules (
    echo Installing dependencies...
    npm install
    echo.
)

echo Starting development server...
echo The app will open at http://localhost:3000
echo Make sure the backend server is running at http://localhost:8080
echo.

npm start
