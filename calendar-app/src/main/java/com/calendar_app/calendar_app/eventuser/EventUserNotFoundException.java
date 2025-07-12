package com.calendar_app.calendar_app.eventuser;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(value = HttpStatus.NOT_FOUND)
public class EventUserNotFoundException extends RuntimeException {
    public EventUserNotFoundException() {
        super("EventUser not found");
    }
    
    public EventUserNotFoundException(String message) {
        super(message);
    }
    
    public EventUserNotFoundException(Integer eventId, Integer userId) {
        super("EventUser not found with eventId: " + eventId + " and userId: " + userId);
    }
}
