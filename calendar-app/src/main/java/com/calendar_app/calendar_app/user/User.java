package com.calendar_app.calendar_app.user;

public record User(
        Integer id,
        String name,
        String username,
        String password_hash,
        String preferred_timezone) {

    public User {
        if (id < 0 || name == null || username == null || password_hash == null) {
            throw new IllegalArgumentException("All fields must be non-null and id must be non-negative");
        }
    }
}
