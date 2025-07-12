package com.calendar_app.calendar_app.eventuser;

public record EventUser(
        Integer event_id,
        Integer user_id,
        Boolean can_edit) {

    public EventUser {
        if (event_id == null || event_id < 0 || user_id == null || user_id < 0) {
            throw new IllegalArgumentException("Event ID and User ID must be non-null and non-negative");
        }
        if (can_edit == null) {
            can_edit = false; // Default to false if null
        }
    }
}
