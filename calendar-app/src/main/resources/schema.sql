-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    preferred_timezone VARCHAR(50)
);

-- Create events table
CREATE TABLE IF NOT EXISTS events (
    event_id INT PRIMARY KEY,
    owner_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    tag VARCHAR(100),
    location VARCHAR(200),
    repeat VARCHAR(20),
    is_all_day BOOLEAN NOT NULL DEFAULT false,
    color VARCHAR(10),
    FOREIGN KEY (owner_id) REFERENCES users(id)
);

-- Create event_users table for sharing events across multiple users
CREATE TABLE IF NOT EXISTS event_users (
    event_id INT,
    user_id INT,
    can_edit BOOLEAN DEFAULT FALSE, -- permission level
    PRIMARY KEY (event_id, user_id),
    FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
