-- Insert test user for integration tests
-- Use MERGE for H2 database compatibility
MERGE INTO users (id, name, username, password_hash, preferred_timezone) 
KEY(id) 
VALUES (1, 'Test User', 'testuser', 'hashed_password_test', 'UTC');
