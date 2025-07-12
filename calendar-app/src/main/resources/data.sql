-- Insert test users for integration tests
-- Use MERGE for H2 database compatibility
MERGE INTO users (id, name, username, password_hash, preferred_timezone) 
KEY(id) 
VALUES (1, 'Test User', 'testuser', 'hashed_password_test', 'UTC');

MERGE INTO users (id, name, username, password_hash, preferred_timezone) 
KEY(id) 
VALUES (2, 'Test User 2', 'testuser2', 'hashed_password_test2', 'PST');

MERGE INTO users (id, name, username, password_hash, preferred_timezone) 
KEY(id) 
VALUES (3, 'Test User 3', 'testuser3', 'hashed_password_test3', 'EST');

-- Insert test events for integration tests
MERGE INTO events (event_id, owner_id, title, description, start_date, end_date, tag, location, repeat, is_all_day, color) 
KEY(event_id) 
VALUES (1, 1, 'Test Event 1', 'Test Description 1', '2025-01-01 10:00:00', '2025-01-01 11:00:00', 'work', 'Office', 'NONE', false, '#FF0000');

MERGE INTO events (event_id, owner_id, title, description, start_date, end_date, tag, location, repeat, is_all_day, color) 
KEY(event_id) 
VALUES (2, 1, 'Test Event 2', 'Test Description 2', '2025-01-02 14:00:00', '2025-01-02 15:00:00', 'personal', 'Home', 'NONE', false, '#00FF00');

MERGE INTO events (event_id, owner_id, title, description, start_date, end_date, tag, location, repeat, is_all_day, color) 
KEY(event_id) 
VALUES (3, 2, 'Test Event 3', 'Test Description 3', '2025-01-03 09:00:00', '2025-01-03 10:00:00', 'meeting', 'Conference Room', 'NONE', false, '#0000FF');
