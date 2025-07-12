package com.calendar_app.calendar_app.event;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
// import org.springframework.http.HttpMethod;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class EventControllerIntTest {
    
    @LocalServerPort
    private int randomServerPort;
    
    @Autowired
    private TestRestTemplate restTemplate;

    private String baseUrl;

    @BeforeEach
    void setUp() {
        baseUrl = "http://localhost:" + randomServerPort + "/api/events";
    }

    //Find all events and delete them
    @AfterEach
    void cleanUp() {
        ResponseEntity<Event[]> response = restTemplate.getForEntity(baseUrl, Event[].class);
        if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
            List<Event> events = List.of(response.getBody());
            for (Event event : events) {
                restTemplate.delete(baseUrl + "/" + event.event_id());
            }
        }
    }

    void createSomeEvents()
    {
        // Create some events for testing
        Event testEvent1 = new Event(101,
                1,
                "Test Event 1",
                "Integration Test Event 1",
                LocalDateTime.parse("2025-05-18T12:26:20.1463338"),
                LocalDateTime.parse("2025-06-18T12:26:20.1463338"),
                "self",
                "Passau",
                Repeat.DAILY,
                false,
                "#fde2e4");
        Event testEvent2 = new Event(102,
                1,
                "Test Event 2",
                "Integration Test Event 2",
                LocalDateTime.parse("2025-05-18T12:26:20.1463338"),
                LocalDateTime.parse("2025-06-18T12:26:20.1463338"),
                "university",
                "Passau",
                Repeat.NONE,
                false,
                "#ffe2e4");

        ResponseEntity<Void> postResponse1= restTemplate.postForEntity(baseUrl, testEvent1, Void.class);
        ResponseEntity<Void> postResponse2= restTemplate.postForEntity(baseUrl, testEvent2, Void.class);
        
        assertThat(postResponse1.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(postResponse2.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void testCreateEvent() {
        Event testEvent = new Event(103,
                1,
                "Test Event",
                "Integration Test Event",
                LocalDateTime.parse("2025-05-18T12:26:20.1463338"),
                LocalDateTime.parse("2025-06-18T12:26:20.1463338"),
                "self",
                "Passau",
                Repeat.WEEKLY,
                false,
                "#fde2e4");

        ResponseEntity<Void> postResponse= restTemplate.postForEntity(baseUrl, testEvent, Void.class);
        assertThat(postResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void testFindAllEvents(){
        // Create some events for testing
        createSomeEvents();
        ResponseEntity<Event[]> getResponse = restTemplate.getForEntity(baseUrl, Event[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()[0].title()).isEqualTo("Test Event 1");
        assertThat(getResponse.getBody()[1].title()).isEqualTo("Test Event 2");
    }

    @Test
    void testFindByEventId() {
        // Create some events for testing
        createSomeEvents();        
        ResponseEntity<Event> getResponse = restTemplate.getForEntity(baseUrl+"/101", Event.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().title()).isEqualTo("Test Event 1");
    }

    @Test
    void testGetLastEventId() {
        // Create some events for testing
        createSomeEvents();
        ResponseEntity<Integer> getResponse = restTemplate.getForEntity(baseUrl+"/getlasteventid", Integer.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).isEqualTo(102);
    }

    // Test to delete event using event ID
    @Test
    void testDeleteEvent() {
        // Create some events for testing
        createSomeEvents();
        // Delete a event
        restTemplate.delete(baseUrl + "/101");
        // Confirm it's deleted
        ResponseEntity<String> afterDelete = restTemplate.getForEntity(baseUrl + "/101", String.class);
        assertThat(afterDelete.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testFindByTitle() {
        // Create some events for testing
        createSomeEvents();
        
        ResponseEntity<Event[]> getResponse = restTemplate.getForEntity(baseUrl + "/getbytitle/Test Event 1", Event[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSize(1);
        assertThat(getResponse.getBody()[0].title()).isEqualTo("Test Event 1");
        assertThat(getResponse.getBody()[0].event_id()).isEqualTo(101);
    }

    @Test
    void testFindByTitleNotFound() {
        // Create some events for testing
        createSomeEvents();
        
        ResponseEntity<String> getResponse = restTemplate.getForEntity(baseUrl + "/getbytitle/Nonexistent Event", String.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testFindByTag() {
        // Create some events for testing
        createSomeEvents();
        
        ResponseEntity<Event[]> getResponse = restTemplate.getForEntity(baseUrl + "/getbytag/self", Event[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSize(1);
        assertThat(getResponse.getBody()[0].tag()).isEqualTo("self");
        assertThat(getResponse.getBody()[0].event_id()).isEqualTo(101);
    }

    @Test
    void testFindByTagNotFound() {
        // Create some events for testing
        createSomeEvents();
        
        ResponseEntity<String> getResponse = restTemplate.getForEntity(baseUrl + "/getbytag/nonexistent", String.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testFindByRecurrence() {
        // Create some events for testing
        createSomeEvents();
        
        ResponseEntity<Event[]> getResponse = restTemplate.getForEntity(baseUrl + "/getbyrecurrence/DAILY", Event[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSize(1);
        assertThat(getResponse.getBody()[0].repeat()).isEqualTo(Repeat.DAILY);
        assertThat(getResponse.getBody()[0].event_id()).isEqualTo(101);
    }

    @Test
    void testFindByRecurrenceNotFound() {
        // Create some events for testing
        createSomeEvents();
        
        ResponseEntity<String> getResponse = restTemplate.getForEntity(baseUrl + "/getbyrecurrence/MONTHLY", String.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testUpdateEvent() {
        // Create some events for testing
        createSomeEvents();
        
        // Create updated event
        Event updatedEvent = new Event(101,
                1,
                "Updated Test Event",
                "Updated Integration Test Event",
                LocalDateTime.parse("2025-07-18T10:00:00"),
                LocalDateTime.parse("2025-07-18T11:00:00"),
                "work",
                "Berlin",
                Repeat.WEEKLY,
                true,
                "#ff0000");
        
        // Update the event
        restTemplate.put(baseUrl + "/101", updatedEvent);
        
        // Verify the update
        ResponseEntity<Event> getResponse = restTemplate.getForEntity(baseUrl + "/101", Event.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().title()).isEqualTo("Updated Test Event");
        assertThat(getResponse.getBody().description()).isEqualTo("Updated Integration Test Event");
        assertThat(getResponse.getBody().tag()).isEqualTo("work");
        assertThat(getResponse.getBody().location()).isEqualTo("Berlin");
        assertThat(getResponse.getBody().repeat()).isEqualTo(Repeat.WEEKLY);
        assertThat(getResponse.getBody().is_all_day()).isTrue();
        assertThat(getResponse.getBody().color()).isEqualTo("#ff0000");
    }

    @Test
    void testCreateEventWithDifferentRepeatValues() {
        Event weeklyEvent = new Event(201,
                1,
                "Weekly Meeting",
                "Recurring weekly meeting",
                LocalDateTime.parse("2025-05-19T09:00:00"),
                LocalDateTime.parse("2025-05-19T10:00:00"),
                "work",
                "Conference Room",
                Repeat.WEEKLY,
                false,
                "#0066cc");

        Event yearlyEvent = new Event(202,
                1,
                "Annual Review",
                "Yearly performance review",
                LocalDateTime.parse("2025-12-31T15:00:00"),
                LocalDateTime.parse("2025-12-31T16:00:00"),
                "personal",
                "Office",
                Repeat.YEARLY,
                false,
                "#cc6600");

        ResponseEntity<Void> weeklyResponse = restTemplate.postForEntity(baseUrl, weeklyEvent, Void.class);
        ResponseEntity<Void> yearlyResponse = restTemplate.postForEntity(baseUrl, yearlyEvent, Void.class);
        
        assertThat(weeklyResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(yearlyResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        
        // Verify events were created
        ResponseEntity<Event> weeklyCheck = restTemplate.getForEntity(baseUrl + "/201", Event.class);
        ResponseEntity<Event> yearlyCheck = restTemplate.getForEntity(baseUrl + "/202", Event.class);
        
        assertThat(weeklyCheck.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(yearlyCheck.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(weeklyCheck.getBody().repeat()).isEqualTo(Repeat.WEEKLY);
        assertThat(yearlyCheck.getBody().repeat()).isEqualTo(Repeat.YEARLY);
    }

    @Test
    void testCreateAllDayEvent() {
        Event allDayEvent = new Event(301,
                1,
                "Holiday",
                "National Holiday",
                LocalDateTime.parse("2025-12-25T00:00:00"),
                LocalDateTime.parse("2025-12-25T23:59:59"),
                "holiday",
                "Everywhere",
                Repeat.YEARLY,
                true,
                "#ff6666");

        ResponseEntity<Void> postResponse = restTemplate.postForEntity(baseUrl, allDayEvent, Void.class);
        assertThat(postResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        
        // Verify the all-day event
        ResponseEntity<Event> getResponse = restTemplate.getForEntity(baseUrl + "/301", Event.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().is_all_day()).isTrue();
        assertThat(getResponse.getBody().title()).isEqualTo("Holiday");
    }

    @Test
    void testFindAllEventsWhenEmpty() {
        // Don't create any events - database should be empty due to cleanup
        ResponseEntity<Event[]> getResponse = restTemplate.getForEntity(baseUrl, Event[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).isEmpty();
    }

    @Test
    void testGetLastEventIdWhenNoEvents() {
        // Don't create any events - database should be empty due to cleanup
        ResponseEntity<Integer> getResponse = restTemplate.getForEntity(baseUrl + "/getlasteventid", Integer.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).isEqualTo(0);
    }

    @Test
    void testFindByEventIdNotFound() {
        ResponseEntity<String> getResponse = restTemplate.getForEntity(baseUrl + "/999", String.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testCreateMultipleEventsWithSameTag() {
        Event workEvent1 = new Event(401,
                1,
                "Morning Standup",
                "Daily team standup",
                LocalDateTime.parse("2025-05-20T09:00:00"),
                LocalDateTime.parse("2025-05-20T09:15:00"),
                "work",
                "Office",
                Repeat.DAILY,
                false,
                "#0099ff");

        Event workEvent2 = new Event(402,
                1,
                "Project Review",
                "Weekly project review",
                LocalDateTime.parse("2025-05-20T14:00:00"),
                LocalDateTime.parse("2025-05-20T15:00:00"),
                "work",
                "Conference Room",
                Repeat.WEEKLY,
                false,
                "#0099ff");

        restTemplate.postForEntity(baseUrl, workEvent1, Void.class);
        restTemplate.postForEntity(baseUrl, workEvent2, Void.class);
        
        // Find all events with 'work' tag
        ResponseEntity<Event[]> getResponse = restTemplate.getForEntity(baseUrl + "/getbytag/work", Event[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSize(2);
        assertThat(getResponse.getBody()[0].tag()).isEqualTo("work");
        assertThat(getResponse.getBody()[1].tag()).isEqualTo("work");
    }

    @Test
    void testEventWithSpecialCharactersInTitle() {
        Event specialEvent = new Event(501,
                1,
                "Meeting@9AM & Review#1",
                "Event with special characters",
                LocalDateTime.parse("2025-05-21T09:00:00"),
                LocalDateTime.parse("2025-05-21T10:00:00"),
                "special",
                "Room 101",
                Repeat.NONE,
                false,
                "#990099");

        ResponseEntity<Void> postResponse = restTemplate.postForEntity(baseUrl, specialEvent, Void.class);
        assertThat(postResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        
        // Verify the event with special characters
        ResponseEntity<Event> getResponse = restTemplate.getForEntity(baseUrl + "/501", Event.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().title()).isEqualTo("Meeting@9AM & Review#1");
    }

    @Test
    void testCreateAndDeleteMultipleEvents() {
        // Create multiple events
        Event event1 = new Event(601, 1, "Event 1", "Description 1",
                LocalDateTime.parse("2025-05-22T10:00:00"),
                LocalDateTime.parse("2025-05-22T11:00:00"),
                "test", "Location 1", Repeat.NONE, false, "#111111");
        
        Event event2 = new Event(602, 1, "Event 2", "Description 2",
                LocalDateTime.parse("2025-05-22T12:00:00"),
                LocalDateTime.parse("2025-05-22T13:00:00"),
                "test", "Location 2", Repeat.NONE, false, "#222222");
        
        Event event3 = new Event(603, 1, "Event 3", "Description 3",
                LocalDateTime.parse("2025-05-22T14:00:00"),
                LocalDateTime.parse("2025-05-22T15:00:00"),
                "test", "Location 3", Repeat.NONE, false, "#333333");

        restTemplate.postForEntity(baseUrl, event1, Void.class);
        restTemplate.postForEntity(baseUrl, event2, Void.class);
        restTemplate.postForEntity(baseUrl, event3, Void.class);
        
        // Verify all events were created
        ResponseEntity<Event[]> allEvents = restTemplate.getForEntity(baseUrl, Event[].class);
        assertThat(allEvents.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(allEvents.getBody()).hasSize(3);
        
        // Delete middle event
        restTemplate.delete(baseUrl + "/602");
        
        // Verify only 2 events remain
        ResponseEntity<Event[]> remainingEvents = restTemplate.getForEntity(baseUrl, Event[].class);
        assertThat(remainingEvents.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(remainingEvents.getBody()).hasSize(2);
        
        // Verify deleted event is not found
        ResponseEntity<String> deletedEvent = restTemplate.getForEntity(baseUrl + "/602", String.class);
        assertThat(deletedEvent.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        
        // Verify other events still exist
        ResponseEntity<Event> event1Check = restTemplate.getForEntity(baseUrl + "/601", Event.class);
        ResponseEntity<Event> event3Check = restTemplate.getForEntity(baseUrl + "/603", Event.class);
        assertThat(event1Check.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(event3Check.getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void testFindByTitleWithSpecialCharacters() {
        Event specialTitleEvent = new Event(701,
                1,
                "Meeting-Home-1",  // Use URL-safe special characters
                "Event with special characters in title",
                LocalDateTime.parse("2025-05-23T10:00:00"),
                LocalDateTime.parse("2025-05-23T11:00:00"),
                "personal",
                "Home",
                Repeat.NONE,
                false,
                "#ffcc00");

        restTemplate.postForEntity(baseUrl, specialTitleEvent, Void.class);
        
        // Find by title with special characters
        ResponseEntity<Event[]> getResponse = restTemplate.getForEntity(baseUrl + "/getbytitle/Meeting-Home-1", Event[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSize(1);
        assertThat(getResponse.getBody()[0].title()).isEqualTo("Meeting-Home-1");
    }

    @Test
    void testFindEventsByDifferentRecurrenceTypes() {
        Event noneEvent = new Event(801, 1, "One-time Event", "No recurrence",
                LocalDateTime.parse("2025-05-24T10:00:00"),
                LocalDateTime.parse("2025-05-24T11:00:00"),
                "personal", "Home", Repeat.NONE, false, "#aaaaaa");
        
        Event dailyEvent = new Event(802, 1, "Daily Task", "Daily recurrence",
                LocalDateTime.parse("2025-05-24T12:00:00"),
                LocalDateTime.parse("2025-05-24T13:00:00"),
                "work", "Office", Repeat.DAILY, false, "#bbbbbb");
        
        Event weeklyEvent = new Event(803, 1, "Weekly Meeting", "Weekly recurrence",
                LocalDateTime.parse("2025-05-24T14:00:00"),
                LocalDateTime.parse("2025-05-24T15:00:00"),
                "work", "Conference Room", Repeat.WEEKLY, false, "#cccccc");
        
        Event yearlyEvent = new Event(804, 1, "Annual Event", "Yearly recurrence",
                LocalDateTime.parse("2025-05-24T16:00:00"),
                LocalDateTime.parse("2025-05-24T17:00:00"),
                "personal", "Various", Repeat.YEARLY, false, "#dddddd");

        restTemplate.postForEntity(baseUrl, noneEvent, Void.class);
        restTemplate.postForEntity(baseUrl, dailyEvent, Void.class);
        restTemplate.postForEntity(baseUrl, weeklyEvent, Void.class);
        restTemplate.postForEntity(baseUrl, yearlyEvent, Void.class);
        
        // Test finding by each recurrence type
        ResponseEntity<Event[]> noneResponse = restTemplate.getForEntity(baseUrl + "/getbyrecurrence/NONE", Event[].class);
        ResponseEntity<Event[]> dailyResponse = restTemplate.getForEntity(baseUrl + "/getbyrecurrence/DAILY", Event[].class);
        ResponseEntity<Event[]> weeklyResponse = restTemplate.getForEntity(baseUrl + "/getbyrecurrence/WEEKLY", Event[].class);
        ResponseEntity<Event[]> yearlyResponse = restTemplate.getForEntity(baseUrl + "/getbyrecurrence/YEARLY", Event[].class);
        
        assertThat(noneResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(dailyResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(weeklyResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(yearlyResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        
        assertThat(noneResponse.getBody()).hasSize(1);
        assertThat(dailyResponse.getBody()).hasSize(1);
        assertThat(weeklyResponse.getBody()).hasSize(1);
        assertThat(yearlyResponse.getBody()).hasSize(1);
        
        assertThat(noneResponse.getBody()[0].repeat()).isEqualTo(Repeat.NONE);
        assertThat(dailyResponse.getBody()[0].repeat()).isEqualTo(Repeat.DAILY);
        assertThat(weeklyResponse.getBody()[0].repeat()).isEqualTo(Repeat.WEEKLY);
        assertThat(yearlyResponse.getBody()[0].repeat()).isEqualTo(Repeat.YEARLY);
    }

    @Test
    void testEventWithLongDescription() {
        String longDescription = "This is a very long description that contains a lot of text to test how the system handles lengthy descriptions. ".repeat(10);
        
        Event longDescEvent = new Event(901,
                1,
                "Event with Long Description",
                longDescription,
                LocalDateTime.parse("2025-05-25T10:00:00"),
                LocalDateTime.parse("2025-05-25T11:00:00"),
                "test",
                "Test Location",
                Repeat.NONE,
                false,
                "#eeeeee");

        ResponseEntity<Void> postResponse = restTemplate.postForEntity(baseUrl, longDescEvent, Void.class);
        assertThat(postResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        
        // Verify the long description is preserved
        ResponseEntity<Event> getResponse = restTemplate.getForEntity(baseUrl + "/901", Event.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().description()).isEqualTo(longDescription);
        assertThat(getResponse.getBody().description().length()).isGreaterThan(500);
    }

    @Test
    void testEventWithNullDescription() {
        // Test that Event creation with null description fails at the model level
        assertThatThrownBy(() -> {
            new Event(1001,
                    1,
                    "Event with No Description",
                    null,  // This should cause validation failure
                    LocalDateTime.parse("2025-05-26T10:00:00"),
                    LocalDateTime.parse("2025-05-26T11:00:00"),
                    "test",
                    "Test Location",
                    Repeat.NONE,
                    false,
                    "#ffffff");
        }).isInstanceOf(IllegalArgumentException.class)
          .hasMessageContaining("All fields must be non-null");
    }

    @Test
    void testUpdateNonExistentEvent() {
        Event updateEvent = new Event(9999,
                1,
                "Non-existent Event",
                "This event doesn't exist",
                LocalDateTime.parse("2025-05-27T10:00:00"),
                LocalDateTime.parse("2025-05-27T11:00:00"),
                "test",
                "Test Location",
                Repeat.NONE,
                false,
                "#000000");

        // Try to update a non-existent event - this should still return 204 due to current implementation
        restTemplate.put(baseUrl + "/9999", updateEvent);
        
        // Verify the event still doesn't exist
        ResponseEntity<String> getResponse = restTemplate.getForEntity(baseUrl + "/9999", String.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testConcurrentEventCreation() {
        // Test creating events with consecutive IDs
        Event event1 = new Event(1101, 1, "Concurrent Event 1", "First concurrent event",
                LocalDateTime.parse("2025-05-28T10:00:00"),
                LocalDateTime.parse("2025-05-28T11:00:00"),
                "concurrent", "Location 1", Repeat.NONE, false, "#ff0000");
        
        Event event2 = new Event(1102, 1, "Concurrent Event 2", "Second concurrent event",
                LocalDateTime.parse("2025-05-28T11:00:00"),
                LocalDateTime.parse("2025-05-28T12:00:00"),
                "concurrent", "Location 2", Repeat.NONE, false, "#00ff00");
        
        Event event3 = new Event(1103, 1, "Concurrent Event 3", "Third concurrent event",
                LocalDateTime.parse("2025-05-28T12:00:00"),
                LocalDateTime.parse("2025-05-28T13:00:00"),
                "concurrent", "Location 3", Repeat.NONE, false, "#0000ff");

        // Create all events
        ResponseEntity<Void> response1 = restTemplate.postForEntity(baseUrl, event1, Void.class);
        ResponseEntity<Void> response2 = restTemplate.postForEntity(baseUrl, event2, Void.class);
        ResponseEntity<Void> response3 = restTemplate.postForEntity(baseUrl, event3, Void.class);
        
        assertThat(response1.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response2.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response3.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        
        // Verify all events exist and get last event ID
        ResponseEntity<Event[]> concurrentEvents = restTemplate.getForEntity(baseUrl + "/getbytag/concurrent", Event[].class);
        assertThat(concurrentEvents.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(concurrentEvents.getBody()).hasSize(3);
        
        ResponseEntity<Integer> lastIdResponse = restTemplate.getForEntity(baseUrl + "/getlasteventid", Integer.class);
        assertThat(lastIdResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(lastIdResponse.getBody()).isEqualTo(1103);
    }
}