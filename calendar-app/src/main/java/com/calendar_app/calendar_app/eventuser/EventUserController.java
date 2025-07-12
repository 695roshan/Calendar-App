package com.calendar_app.calendar_app.eventuser;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/eventusers")
public class EventUserController {

    private final EventUserRepository eventUserRepository;

    public EventUserController(EventUserRepository eventUserRepository) {
        this.eventUserRepository = eventUserRepository;
    }

    @GetMapping
    public List<EventUser> findAll() {
        return eventUserRepository.findAll();
    }

    @GetMapping("/{eventId}/{userId}")
    public ResponseEntity<EventUser> findByEventIdAndUserId(@PathVariable Integer eventId, @PathVariable Integer userId) {
        Optional<EventUser> eventUser = eventUserRepository.findByEventIdAndUserId(eventId, userId);
        if (eventUser.isPresent()) {
            return ResponseEntity.ok(eventUser.get());
        } else {
            throw new EventUserNotFoundException();
        }
    }

    @GetMapping("/event/{eventId}")
    public List<EventUser> findByEventId(@PathVariable Integer eventId) {
        return eventUserRepository.findByEventId(eventId);
    }

    @GetMapping("/user/{userId}")
    public List<EventUser> findByUserId(@PathVariable Integer userId) {
        return eventUserRepository.findByUserId(userId);
    }

    @GetMapping("/user/{userId}/editable")
    public List<EventUser> findByUserIdWithEditPermission(@PathVariable Integer userId) {
        return eventUserRepository.findByUserIdWithEditPermission(userId);
    }

    @GetMapping("/event/{eventId}/editors")
    public List<EventUser> findByEventIdWithEditPermission(@PathVariable Integer eventId) {
        return eventUserRepository.findByEventIdWithEditPermission(eventId);
    }

    @PostMapping
    public ResponseEntity<Void> create(@RequestBody EventUser eventUser) {
        eventUserRepository.create(eventUser);
        return new ResponseEntity<>(HttpStatus.CREATED);
    }

    @PutMapping("/{eventId}/{userId}")
    public ResponseEntity<Void> update(@RequestBody EventUser eventUser, @PathVariable Integer eventId, @PathVariable Integer userId) {
        eventUserRepository.update(eventUser, eventId, userId);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    @DeleteMapping("/{eventId}/{userId}")
    public ResponseEntity<Void> delete(@PathVariable Integer eventId, @PathVariable Integer userId) {
        eventUserRepository.delete(eventId, userId);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    @DeleteMapping("/event/{eventId}")
    public ResponseEntity<Void> deleteByEventId(@PathVariable Integer eventId) {
        eventUserRepository.deleteByEventId(eventId);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    @DeleteMapping("/user/{userId}")
    public ResponseEntity<Void> deleteByUserId(@PathVariable Integer userId) {
        eventUserRepository.deleteByUserId(userId);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    @GetMapping("/event/{eventId}/count")
    public ResponseEntity<Integer> countByEventId(@PathVariable Integer eventId) {
        Integer count = eventUserRepository.countByEventId(eventId);
        return ResponseEntity.ok(count);
    }

    @GetMapping("/user/{userId}/count")
    public ResponseEntity<Integer> countByUserId(@PathVariable Integer userId) {
        Integer count = eventUserRepository.countByUserId(userId);
        return ResponseEntity.ok(count);
    }
}
