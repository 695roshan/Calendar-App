package com.calendar_app.calendar_app.event;

import java.time.LocalDateTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Optional;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;

class EventRepositoryTest {

    private JdbcClient jdbcClient;
    private EventRepository repository;

    private Event sampleEvent;

    @BeforeEach
    void setUp() {
        jdbcClient = mock(JdbcClient.class, RETURNS_DEEP_STUBS); // Deep stubs for chained calls
        repository = new EventRepository(jdbcClient);
        sampleEvent = new Event(1,
                1,
                "Test Event",
                "Test Event Repository",
                LocalDateTime.parse("2025-05-18T12:26:20.1463338"),
                LocalDateTime.parse("2025-06-18T12:26:20.1463338"),
                "self",
                "Passau",
                Repeat.DAILY,
                false,
                "#fde2e4");
    }

    @Test
    void testCreateInvalidEventThrows() {
        assertThrows(IllegalArgumentException.class, 
        () -> new Event(-1,
                0,
                "Test Event",
                "Test Event Repository",
                LocalDateTime.parse("2025-05-18T12:26:20.1463338"),
                LocalDateTime.parse("2025-06-18T12:26:20.1463338"),
                "self",
                "Passau",
                Repeat.DAILY,
                false,
                "#fde2e4"));
    }

    @Test
    void testEventWithNullTitleThrows() {
        assertThrows(IllegalArgumentException.class, 
        () -> new Event(1,
                0,
                null,
                null,
                LocalDateTime.parse("2025-05-18T12:26:20.1463338"),
                LocalDateTime.parse("2025-06-18T12:26:20.1463338"),
                "self",
                "Passau",
                Repeat.DAILY,
                false,
                "#fde2e4"));
    }

    @Test
    void testFindAll() {
        when(jdbcClient.sql(anyString()).query(Event.class).list())
                .thenReturn(List.of(sampleEvent));

        List<Event> result = repository.findAll();
        assertEquals(1, result.size());
    }

    @Test
    void testFindByEventId() {
        when(jdbcClient.sql(anyString()).param(anyString(), any()).query(Event.class).optional())
                .thenReturn(Optional.of(sampleEvent));

        Optional<Event> result = repository.findByEventId(1);
        assertTrue(result.isPresent());
    }

    @Test
    void testCreate() {
        when(jdbcClient.sql(anyString()).params(anyList()).update())
                .thenReturn(1);
        repository.create(sampleEvent); // Should not throw
    }

    @Test
    void testUpdateEvent() {
        when(jdbcClient.sql(startsWith("UPDATE events")).params(anyList()).update())
                .thenReturn(1);

        assertDoesNotThrow(() -> repository.update(sampleEvent, 1));
    }

    @Test
    void testDelete() {
        when(jdbcClient.sql(contains("DELETE FROM events")).param("event_id", 1).update())
                .thenReturn(1);

        assertDoesNotThrow(() -> repository.delete(1));
    }

    @Test
    void testGetLastEventId() {
        Map<String, Object> row = Map.of("event_id", 5);
        when(jdbcClient.sql(anyString()).query().listOfRows())
                .thenReturn(List.of(row));
        assertEquals(5, repository.getLastEventId());
    }

    @Test
    void testFindByTitleReturnsEvents() {
        when(jdbcClient.sql(anyString()).param(eq("title"), eq("Test Event")).query(Event.class).list())
                .thenReturn(List.of(sampleEvent));

        List<Event> events = repository.findByTitle("Test Event");
        assertEquals(1, events.size());
        assertEquals("Test Event", events.get(0).title());
    }
    @Test
    void testFindByTagReturnsEvents() {
        when(jdbcClient.sql(anyString()).param(eq("tag"), eq("self")).query(Event.class).list())
                .thenReturn(List.of(sampleEvent));

        List<Event> events = repository.findByTag("self");
        assertEquals(1, events.size());
        assertEquals("Test Event", events.get(0).title());
    }
    @Test
    void testFindByRecurrenceReturnsEvents() {
        when(jdbcClient.sql(anyString()).param(eq("repeat"), eq("DAILY")).query(Event.class).list())
                .thenReturn(List.of(sampleEvent));

        List<Event> events = repository.findByRecurrence("DAILY");
        assertEquals(1, events.size());
        assertEquals("Test Event", events.get(0).title());
    }
}
