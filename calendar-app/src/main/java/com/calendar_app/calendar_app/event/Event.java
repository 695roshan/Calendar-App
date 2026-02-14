package com.calendar_app.calendar_app.event;

import java.time.LocalDateTime;

//record is a special type of class in Java that is used to create immutable data classes.
// It has setters and getters for all fields, and it automatically generates equals(), hashCode(), and toString() methods.
public record Event(
        Integer event_id,
        Integer owner_id,
        String title,
        String description,
        LocalDateTime start_date,
        LocalDateTime end_date,
        String tag,
        String location,
        Repeat repeat,
        boolean is_all_day,
        String color) {

    public Event {
        if (event_id < 0 || description == null || title == null) {
            throw new IllegalArgumentException("All fields must be non-null");
        }
    }
}
