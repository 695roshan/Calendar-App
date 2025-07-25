package com.calendar_app.calendar_app.event;

import java.time.LocalDateTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.startsWith;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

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

        @Test
        void testFindByEventIdNotFound() {
                when(jdbcClient.sql(anyString()).param(anyString(), any()).query(Event.class).optional())
                                .thenReturn(Optional.empty());

                Optional<Event> result = repository.findByEventId(999);
                assertFalse(result.isPresent());
        }

        @Test
        void testFindAllReturnsEmptyList() {
                when(jdbcClient.sql(anyString()).query(Event.class).list())
                                .thenReturn(List.of());

                List<Event> result = repository.findAll();
                assertEquals(0, result.size());
        }

        @Test
        void testFindByTitleReturnsEmptyList() {
                when(jdbcClient.sql(anyString()).param(eq("title"), eq("Nonexistent")).query(Event.class).list())
                                .thenReturn(List.of());

                List<Event> events = repository.findByTitle("Nonexistent");
                assertEquals(0, events.size());
        }

        @Test
        void testFindByTagReturnsEmptyList() {
                when(jdbcClient.sql(anyString()).param(eq("tag"), eq("nonexistent")).query(Event.class).list())
                                .thenReturn(List.of());

                List<Event> events = repository.findByTag("nonexistent");
                assertEquals(0, events.size());
        }

        @Test
        void testFindByRecurrenceReturnsEmptyList() {
                when(jdbcClient.sql(anyString()).param(eq("repeat"), eq("NEVER")).query(Event.class).list())
                                .thenReturn(List.of());

                List<Event> events = repository.findByRecurrence("NEVER");
                assertEquals(0, events.size());
        }

        @Test
        void testGetLastEventIdWhenNoEvents() {
                when(jdbcClient.sql(anyString()).query().listOfRows())
                                .thenReturn(List.of());

                assertEquals(0, repository.getLastEventId());
        }

        @Test
        void testFindByTitleWithMultipleResults() {
                Event event1 = new Event(1, 1, "Meeting", "Daily standup",
                                LocalDateTime.parse("2025-05-18T09:00:00"),
                                LocalDateTime.parse("2025-05-18T09:30:00"),
                                "work", "Office", Repeat.DAILY, false, "#blue");
                Event event2 = new Event(2, 1, "Meeting", "Weekly review",
                                LocalDateTime.parse("2025-05-19T14:00:00"),
                                LocalDateTime.parse("2025-05-19T15:00:00"),
                                "work", "Conference Room", Repeat.WEEKLY, false, "#green");

                when(jdbcClient.sql(anyString()).param(eq("title"), eq("Meeting")).query(Event.class).list())
                                .thenReturn(List.of(event1, event2));

                List<Event> events = repository.findByTitle("Meeting");
                assertEquals(2, events.size());
                assertTrue(events.stream().allMatch(event -> "Meeting".equals(event.title())));
        }

        @Test
        void testFindByTagWithMultipleResults() {
                Event workEvent1 = new Event(1, 1, "Meeting", "Daily standup",
                                LocalDateTime.parse("2025-05-18T09:00:00"),
                                LocalDateTime.parse("2025-05-18T09:30:00"),
                                "work", "Office", Repeat.DAILY, false, "#blue");
                Event workEvent2 = new Event(2, 1, "Presentation", "Project demo",
                                LocalDateTime.parse("2025-05-19T14:00:00"),
                                LocalDateTime.parse("2025-05-19T15:00:00"),
                                "work", "Conference Room", Repeat.NONE, false, "#green");

                when(jdbcClient.sql(anyString()).param(eq("tag"), eq("work")).query(Event.class).list())
                                .thenReturn(List.of(workEvent1, workEvent2));

                List<Event> events = repository.findByTag("work");
                assertEquals(2, events.size());
                assertTrue(events.stream().allMatch(event -> "work".equals(event.tag())));
        }

        @Test
        void testEventWithAllDayTrue() {
                Event allDayEvent = new Event(1, 1, "Holiday", "National Holiday",
                                LocalDateTime.parse("2025-12-25T00:00:00"),
                                LocalDateTime.parse("2025-12-25T23:59:59"),
                                "holiday", "Everywhere", Repeat.YEARLY, true, "#red");

                assertTrue(allDayEvent.is_all_day());
                assertEquals("Holiday", allDayEvent.title());
        }

        @Test
        void testEventWithDifferentRepeatValues() {
                Event noneEvent = new Event(1, 1, "One-time", "Single event",
                                LocalDateTime.parse("2025-05-18T12:00:00"),
                                LocalDateTime.parse("2025-05-18T13:00:00"),
                                "personal", "Home", Repeat.NONE, false, "#purple");

                Event weeklyEvent = new Event(2, 1, "Weekly", "Recurring event",
                                LocalDateTime.parse("2025-05-18T14:00:00"),
                                LocalDateTime.parse("2025-05-18T15:00:00"),
                                "personal", "Gym", Repeat.WEEKLY, false, "#orange");

                assertEquals(Repeat.NONE, noneEvent.repeat());
                assertEquals(Repeat.WEEKLY, weeklyEvent.repeat());
        }

        @Test
        void testEventWithValidColorCode() {
                Event coloredEvent = new Event(1, 1, "Colored Event", "Event with color",
                                LocalDateTime.parse("2025-05-18T12:00:00"),
                                LocalDateTime.parse("2025-05-18T13:00:00"),
                                "personal", "Home", Repeat.NONE, false, "#ff5733");

                assertEquals("#ff5733", coloredEvent.color());
        }

        @Test
        void testCreateWithValidEvent() {
                when(jdbcClient.sql(anyString()).params(anyList()).update())
                                .thenReturn(1);

                assertDoesNotThrow(() -> repository.create(sampleEvent));
                verify(jdbcClient).sql(contains("INSERT INTO events"));
        }

        @Test
        void testUpdateWithValidEvent() {
                when(jdbcClient.sql(startsWith("UPDATE events")).params(anyList()).update())
                                .thenReturn(1);

                assertDoesNotThrow(() -> repository.update(sampleEvent, 1));
                verify(jdbcClient).sql(startsWith("UPDATE events"));
        }

        @Test
        void testDeleteWithValidId() {
                when(jdbcClient.sql(contains("DELETE FROM events")).param("event_id", 1).update())
                                .thenReturn(1);

                assertDoesNotThrow(() -> repository.delete(1));
                verify(jdbcClient).sql(contains("DELETE FROM events"));
        }

        @Test
        void testEventValidationWithDifferentOwnerIds() {
                Event ownerEvent1 = new Event(1, 1, "User 1 Event", "Event for user 1",
                                LocalDateTime.parse("2025-05-18T12:00:00"),
                                LocalDateTime.parse("2025-05-18T13:00:00"),
                                "personal", "Home", Repeat.NONE, false, "#blue");

                Event ownerEvent2 = new Event(2, 2, "User 2 Event", "Event for user 2",
                                LocalDateTime.parse("2025-05-18T14:00:00"),
                                LocalDateTime.parse("2025-05-18T15:00:00"),
                                "work", "Office", Repeat.DAILY, false, "#green");

                assertEquals(1, ownerEvent1.owner_id());
                assertEquals(2, ownerEvent2.owner_id());
        }
}
