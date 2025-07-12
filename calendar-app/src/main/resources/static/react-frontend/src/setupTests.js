import '@testing-library/jest-dom';

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock;

// Mock window.location
delete window.location;
window.location = {
  href: 'http://localhost:3000/',
  origin: 'http://localhost:3000',
  pathname: '/',
  search: '',
  hash: '',
  reload: jest.fn(),
  assign: jest.fn(),
  replace: jest.fn(),
};

// Comprehensive URL polyfill for Node.js test environment
if (typeof global.URL === 'undefined') {
  const { URL, URLSearchParams } = require('url');
  global.URL = URL;
  global.URLSearchParams = URLSearchParams;
}

// Additional URL constructor mock for window
Object.defineProperty(window, 'URL', {
  value: global.URL,
  writable: true,
});

// Suppress React Router future flag warnings in tests
const originalConsoleWarn = console.warn;
beforeEach(() => {
  console.warn = (...args) => {
    if (args[0]?.includes?.('React Router Future Flag Warning')) return;
    originalConsoleWarn(...args);
  };
});

afterEach(() => {
  console.warn = originalConsoleWarn;
});

// Mock btoa function to match browser behavior exactly
global.btoa = (str) => Buffer.from(str, 'binary').toString('base64');
global.atob = (str) => Buffer.from(str, 'base64').toString('binary');

// Mock additional globals that might be needed
global.TextEncoder = global.TextEncoder || require('util').TextEncoder;
global.TextDecoder = global.TextDecoder || require('util').TextDecoder;

// Mock fetch if needed
global.fetch = global.fetch || jest.fn();
