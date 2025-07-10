package com.calendar_app.calendar_app.event;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.CrossOrigin;

@CrossOrigin(origins = "*") // to allow testing from localhost
@RestController
public class EventController {

    private final EventRepository eventRepository;

    // Constructor injection is a way to inject dependencies into a class using its
    // constructor.
    public EventController(EventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    // Get all the events in the table
    @GetMapping("/api/events")
    List<Event> findAll() {
        return eventRepository.findAll();
    }

    // Get the event_id of the last rows in the table (used in setting new event_id
    // for future events)
    @GetMapping("/api/events/getlasteventid")
    int getLastEventId() {
        return eventRepository.getLastEventId();
    }

    // Get the event in the table by event_id
    @GetMapping("/api/events/{event_id}")
    Event findByEventId(@PathVariable Integer event_id) {
        Optional<Event> event = eventRepository.findByEventId(event_id);
        if (event.isEmpty()) {
            throw new EventNotFoundException();
        }
        return event.get();
    }

    // Create a new event
    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/api/events")
    void create(@RequestBody Event event) {
        eventRepository.create(event);
    }

    // Update an event
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PutMapping("/api/events/{event_id}")
    void update(@RequestBody Event event, @PathVariable Integer event_id) {
        eventRepository.update(event, event_id);
    }

    // Delete an event
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @DeleteMapping("/api/events/{event_id}")
    void delete(@PathVariable Integer event_id) {
        eventRepository.delete(event_id);
    }

}
