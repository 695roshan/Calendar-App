package com.calendar_app.calendar_app.eventuser;

import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class EventUserControllerIntTest {
    
    @LocalServerPort
    private int randomServerPort;
    
    @Autowired
    private TestRestTemplate restTemplate;

    private String baseUrl;

    @BeforeEach
    void setUp() {
        baseUrl = "http://localhost:" + randomServerPort + "/api/eventusers";
        
        // Ensure required test data exists by making API calls to create users and events
        setupTestData();
    }
    
    private void setupTestData() {
        // Create test users if they don't exist
        createTestUser(1, "Test User", "testuser");
        createTestUser(2, "Test User 2", "testuser2");
        createTestUser(3, "Test User 3", "testuser3");
        
        // Create test events if they don't exist
        createTestEvent(1, 1, "Test Event 1");
        createTestEvent(2, 1, "Test Event 2");
        createTestEvent(3, 2, "Test Event 3");
    }
    
    private void createTestUser(int id, String name, String username) {
        String userUrl = "http://localhost:" + randomServerPort + "/api/users";
        // Create a simple user object (adjust based on your User model)
        String userJson = String.format("""
            {
                "id": %d,
                "name": "%s",
                "username": "%s",
                "password_hash": "test_hash",
                "preferred_timezone": "UTC"
            }
            """, id, name, username);
        
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<String> request = new HttpEntity<>(userJson, headers);
            restTemplate.postForEntity(userUrl, request, String.class);
        } catch (Exception e) {
            // User might already exist, ignore
        }
    }
    
    private void createTestEvent(int eventId, int ownerId, String title) {
        String eventUrl = "http://localhost:" + randomServerPort + "/api/events";
        // Create a simple event object (adjust based on your Event model)
        String eventJson = String.format("""
            {
                "event_id": %d,
                "owner_id": %d,
                "title": "%s",
                "description": "Test Description",
                "start_date": "2025-01-01T10:00:00",
                "end_date": "2025-01-01T11:00:00",
                "tag": "test",
                "location": "Test Location",
                "repeat": "NONE",
                "is_all_day": false,
                "color": "#FF0000"
            }
            """, eventId, ownerId, title);
        
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<String> request = new HttpEntity<>(eventJson, headers);
            restTemplate.postForEntity(eventUrl, request, String.class);
        } catch (Exception e) {
            // Event might already exist, ignore
        }
    }

    @AfterEach
    void cleanUp() {
        // Clean up all event-user relationships except any that might be needed for foreign key constraints
        ResponseEntity<EventUser[]> response = restTemplate.getForEntity(baseUrl, EventUser[].class);
        if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
            List<EventUser> eventUsers = List.of(response.getBody());
            for (EventUser eventUser : eventUsers) {
                restTemplate.delete(baseUrl + "/" + eventUser.event_id() + "/" + eventUser.user_id());
            }
        }
    }

    void createSomeEventUsers() {
        // Create some event-user relationships for testing
        EventUser eventUser1 = new EventUser(1, 1, true);  // User 1 can edit Event 1
        EventUser eventUser2 = new EventUser(1, 2, false); // User 2 can view Event 1
        EventUser eventUser3 = new EventUser(2, 1, false); // User 1 can view Event 2

        ResponseEntity<Void> postResponse1 = restTemplate.postForEntity(baseUrl, eventUser1, Void.class);
        ResponseEntity<Void> postResponse2 = restTemplate.postForEntity(baseUrl, eventUser2, Void.class);
        ResponseEntity<Void> postResponse3 = restTemplate.postForEntity(baseUrl, eventUser3, Void.class);
        
        assertThat(postResponse1.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(postResponse2.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(postResponse3.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void testCreateEventUser() {
        EventUser testEventUser = new EventUser(1, 1, true);

        ResponseEntity<Void> postResponse = restTemplate.postForEntity(baseUrl, testEventUser, Void.class);
        assertThat(postResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void testFindAllEventUsers() {
        // Create some event-user relationships for testing
        createSomeEventUsers();
        
        ResponseEntity<EventUser[]> getResponse = restTemplate.getForEntity(baseUrl, EventUser[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().length).isEqualTo(3);
        
        // Check that our test event-user relationships are included
        List<EventUser> eventUsers = List.of(getResponse.getBody());
        assertThat(eventUsers).anyMatch(eu -> eu.event_id().equals(1) && eu.user_id().equals(1) && eu.can_edit());
        assertThat(eventUsers).anyMatch(eu -> eu.event_id().equals(1) && eu.user_id().equals(2) && !eu.can_edit());
        assertThat(eventUsers).anyMatch(eu -> eu.event_id().equals(2) && eu.user_id().equals(1) && !eu.can_edit());
    }

    @Test
    void testFindByEventIdAndUserId() {
        // Create some event-user relationships for testing
        createSomeEventUsers();        
        
        ResponseEntity<EventUser> getResponse = restTemplate.getForEntity(baseUrl + "/1/1", EventUser.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().event_id()).isEqualTo(1);
        assertThat(getResponse.getBody().user_id()).isEqualTo(1);
        assertThat(getResponse.getBody().can_edit()).isTrue();
    }

    @Test
    void testFindByEventIdAndUserIdNotFound() {
        ResponseEntity<String> getResponse = restTemplate.getForEntity(baseUrl + "/999/999", String.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testFindByEventId() {
        // Create some event-user relationships for testing
        createSomeEventUsers();
        
        ResponseEntity<EventUser[]> getResponse = restTemplate.getForEntity(baseUrl + "/event/1", EventUser[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSizeGreaterThanOrEqualTo(2); // At least user 1 and user 2 for event 1
        
        // Verify all returned event-users belong to event 1
        List<EventUser> eventUsers = List.of(getResponse.getBody());
        assertThat(eventUsers).allMatch(eu -> eu.event_id().equals(1));
    }

    @Test
    void testFindByUserId() {
        // Create some event-user relationships for testing
        createSomeEventUsers();
        
        ResponseEntity<EventUser[]> getResponse = restTemplate.getForEntity(baseUrl + "/user/1", EventUser[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSizeGreaterThanOrEqualTo(2); // At least event 1 and event 2 for user 1
        
        // Verify all returned event-users belong to user 1
        List<EventUser> eventUsers = List.of(getResponse.getBody());
        assertThat(eventUsers).allMatch(eu -> eu.user_id().equals(1));
    }

    @Test
    void testFindByUserIdWithEditPermission() {
        // Create some event-user relationships for testing
        createSomeEventUsers();
        
        ResponseEntity<EventUser[]> getResponse = restTemplate.getForEntity(baseUrl + "/user/1/editable", EventUser[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSizeGreaterThanOrEqualTo(1); // At least event 1 where user 1 can edit
        
        // Verify all returned event-users have edit permission and belong to user 1
        List<EventUser> eventUsers = List.of(getResponse.getBody());
        assertThat(eventUsers).allMatch(eu -> eu.user_id().equals(1) && eu.can_edit());
    }

    @Test
    void testFindByEventIdWithEditPermission() {
        // Create some event-user relationships for testing
        createSomeEventUsers();
        
        ResponseEntity<EventUser[]> getResponse = restTemplate.getForEntity(baseUrl + "/event/1/editors", EventUser[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSizeGreaterThanOrEqualTo(1); // At least user 1 who can edit event 1
        
        // Verify all returned event-users have edit permission and belong to event 1
        List<EventUser> eventUsers = List.of(getResponse.getBody());
        assertThat(eventUsers).allMatch(eu -> eu.event_id().equals(1) && eu.can_edit());
    }

    @Test
    void testUpdateEventUser() {
        // Create some event-user relationships for testing
        createSomeEventUsers();
        
        // Create updated event-user (change permission from true to false)
        EventUser updatedEventUser = new EventUser(1, 1, false);
        
        // Update the event-user relationship
        restTemplate.put(baseUrl + "/1/1", updatedEventUser);
        
        // Verify the update
        ResponseEntity<EventUser> getResponse = restTemplate.getForEntity(baseUrl + "/1/1", EventUser.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().can_edit()).isFalse();
    }

    @Test
    void testDeleteEventUser() {
        // Create some event-user relationships for testing
        createSomeEventUsers();
        
        // Delete an event-user relationship
        restTemplate.delete(baseUrl + "/1/1");
        
        // Confirm it's deleted
        ResponseEntity<String> afterDelete = restTemplate.getForEntity(baseUrl + "/1/1", String.class);
        assertThat(afterDelete.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testDeleteByEventId() {
        // Create some event-user relationships for testing
        createSomeEventUsers();
        
        // Delete all relationships for event 1
        restTemplate.delete(baseUrl + "/event/1");
        
        // Verify all relationships for event 1 are deleted
        ResponseEntity<EventUser[]> afterDelete = restTemplate.getForEntity(baseUrl + "/event/1", EventUser[].class);
        assertThat(afterDelete.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(afterDelete.getBody()).hasSize(0);
        
        // Verify relationships for event 2 still exist
        ResponseEntity<EventUser[]> event2Check = restTemplate.getForEntity(baseUrl + "/event/2", EventUser[].class);
        assertThat(event2Check.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(event2Check.getBody()).hasSizeGreaterThan(0);
    }

    @Test
    void testDeleteByUserId() {
        // Create some event-user relationships for testing
        createSomeEventUsers();
        
        // Delete all relationships for user 1
        restTemplate.delete(baseUrl + "/user/1");
        
        // Verify all relationships for user 1 are deleted
        ResponseEntity<EventUser[]> afterDelete = restTemplate.getForEntity(baseUrl + "/user/1", EventUser[].class);
        assertThat(afterDelete.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(afterDelete.getBody()).hasSize(0);
        
        // Verify relationships for user 2 still exist
        ResponseEntity<EventUser[]> user2Check = restTemplate.getForEntity(baseUrl + "/user/2", EventUser[].class);
        assertThat(user2Check.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(user2Check.getBody()).hasSizeGreaterThan(0);
    }

    @Test
    void testCountByEventId() {
        // Create some event-user relationships for testing
        createSomeEventUsers();
        
        ResponseEntity<Integer> getResponse = restTemplate.getForEntity(baseUrl + "/event/1/count", Integer.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).isEqualTo(2); // User 1 and User 2 for Event 1
    }

    @Test
    void testCountByUserId() {
        // Create some event-user relationships for testing
        createSomeEventUsers();
        
        ResponseEntity<Integer> getResponse = restTemplate.getForEntity(baseUrl + "/user/1/count", Integer.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).isEqualTo(2); // Event 1 and Event 2 for User 1
    }

    @Test
    void testCountByEventIdZero() {
        ResponseEntity<Integer> getResponse = restTemplate.getForEntity(baseUrl + "/event/999/count", Integer.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).isEqualTo(0);
    }

    @Test
    void testCountByUserIdZero() {
        ResponseEntity<Integer> getResponse = restTemplate.getForEntity(baseUrl + "/user/999/count", Integer.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).isEqualTo(0);
    }

    @Test
    void testCreateEventUserWithNullCanEdit() {
        EventUser eventUserWithNullCanEdit = new EventUser(1, 1, null);

        ResponseEntity<Void> postResponse = restTemplate.postForEntity(baseUrl, eventUserWithNullCanEdit, Void.class);
        assertThat(postResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        
        // Verify the event-user with default can_edit (should be false)
        ResponseEntity<EventUser> getResponse = restTemplate.getForEntity(baseUrl + "/1/1", EventUser.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().can_edit()).isFalse();
    }

    @Test
    void testFindByEventIdEmpty() {
        ResponseEntity<EventUser[]> getResponse = restTemplate.getForEntity(baseUrl + "/event/999", EventUser[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSize(0);
    }

    @Test
    void testFindByUserIdEmpty() {
        ResponseEntity<EventUser[]> getResponse = restTemplate.getForEntity(baseUrl + "/user/999", EventUser[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSize(0);
    }

    @Test
    void testFindByUserIdWithEditPermissionEmpty() {
        ResponseEntity<EventUser[]> getResponse = restTemplate.getForEntity(baseUrl + "/user/999/editable", EventUser[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSize(0);
    }

    @Test
    void testFindByEventIdWithEditPermissionEmpty() {
        ResponseEntity<EventUser[]> getResponse = restTemplate.getForEntity(baseUrl + "/event/999/editors", EventUser[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSize(0);
    }

    @Test
    void testCreateMultipleEventUsersForSameEvent() {
        EventUser eventUser1 = new EventUser(1, 1, true);  // User 1 can edit
        EventUser eventUser2 = new EventUser(1, 2, false); // User 2 can view
        EventUser eventUser3 = new EventUser(1, 3, false); // User 3 can view

        restTemplate.postForEntity(baseUrl, eventUser1, Void.class);
        restTemplate.postForEntity(baseUrl, eventUser2, Void.class);
        restTemplate.postForEntity(baseUrl, eventUser3, Void.class);
        
        // Find all users for event 1
        ResponseEntity<EventUser[]> getResponse = restTemplate.getForEntity(baseUrl + "/event/1", EventUser[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSizeGreaterThanOrEqualTo(3);
        
        List<EventUser> eventUsers = List.of(getResponse.getBody());
        assertThat(eventUsers).allMatch(eu -> eu.event_id().equals(1));
    }

    @Test
    void testCreateMultipleEventUsersForSameUser() {
        EventUser eventUser1 = new EventUser(1, 1, true);  // User 1 can edit Event 1
        EventUser eventUser2 = new EventUser(2, 1, false); // User 1 can view Event 2
        EventUser eventUser3 = new EventUser(3, 1, true);  // User 1 can edit Event 3

        restTemplate.postForEntity(baseUrl, eventUser1, Void.class);
        restTemplate.postForEntity(baseUrl, eventUser2, Void.class);
        restTemplate.postForEntity(baseUrl, eventUser3, Void.class);
        
        // Find all events for user 1
        ResponseEntity<EventUser[]> getResponse = restTemplate.getForEntity(baseUrl + "/user/1", EventUser[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSizeGreaterThanOrEqualTo(3);
        
        List<EventUser> eventUsers = List.of(getResponse.getBody());
        assertThat(eventUsers).allMatch(eu -> eu.user_id().equals(1));
    }

    @Test
    void testPermissionFiltering() {
        // Create mixed permissions for user 1
        EventUser editableEvent = new EventUser(1, 1, true);   // Can edit
        EventUser viewOnlyEvent1 = new EventUser(2, 1, false); // View only
        EventUser viewOnlyEvent2 = new EventUser(3, 1, false); // View only

        restTemplate.postForEntity(baseUrl, editableEvent, Void.class);
        restTemplate.postForEntity(baseUrl, viewOnlyEvent1, Void.class);
        restTemplate.postForEntity(baseUrl, viewOnlyEvent2, Void.class);
        
        // Get all events for user 1
        ResponseEntity<EventUser[]> allEventsResponse = restTemplate.getForEntity(baseUrl + "/user/1", EventUser[].class);
        assertThat(allEventsResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(allEventsResponse.getBody()).hasSizeGreaterThanOrEqualTo(3);
        
        // Get only editable events for user 1
        ResponseEntity<EventUser[]> editableResponse = restTemplate.getForEntity(baseUrl + "/user/1/editable", EventUser[].class);
        assertThat(editableResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(editableResponse.getBody()).hasSizeGreaterThanOrEqualTo(1);
        
        // Verify only editable events are returned
        List<EventUser> editableEvents = List.of(editableResponse.getBody());
        assertThat(editableEvents).allMatch(EventUser::can_edit);
    }

    @Test
    void testComplexEventUserWorkflow() {
        // 1. Create an event shared with multiple users
        EventUser owner = new EventUser(1, 1, true);      // Owner with edit rights
        EventUser collaborator = new EventUser(1, 2, true); // Collaborator with edit rights
        EventUser viewer = new EventUser(1, 3, false);     // Viewer without edit rights

        restTemplate.postForEntity(baseUrl, owner, Void.class);
        restTemplate.postForEntity(baseUrl, collaborator, Void.class);
        restTemplate.postForEntity(baseUrl, viewer, Void.class);
        
        // 2. Verify initial setup
        ResponseEntity<Integer> countResponse = restTemplate.getForEntity(baseUrl + "/event/1/count", Integer.class);
        assertThat(countResponse.getBody()).isEqualTo(3);
        
        // 3. Update viewer to have edit rights
        EventUser updatedViewer = new EventUser(1, 3, true);
        restTemplate.put(baseUrl + "/1/3", updatedViewer);
        
        // 4. Verify all users now have edit rights
        ResponseEntity<EventUser[]> editorsResponse = restTemplate.getForEntity(baseUrl + "/event/1/editors", EventUser[].class);
        assertThat(editorsResponse.getBody()).hasSize(3);
        
        // 5. Remove one user from the event
        restTemplate.delete(baseUrl + "/1/2");
        
        // 6. Verify count is reduced
        ResponseEntity<Integer> finalCountResponse = restTemplate.getForEntity(baseUrl + "/event/1/count", Integer.class);
        assertThat(finalCountResponse.getBody()).isEqualTo(2);
    }
}
