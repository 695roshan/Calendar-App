@echo off
echo Running Calendar App React Frontend Tests...
echo.

cd react-frontend

if not exist node_modules (
    echo Installing dependencies...
    npm install
    echo.
)

echo Running test suite...
npm test -- --coverage --watchAll=false --silent

echo.
echo Test run complete!
