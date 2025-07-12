package com.calendar_app.calendar_app.user;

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

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class UserControllerIntTest {
    
    @LocalServerPort
    private int randomServerPort;
    
    @Autowired
    private TestRestTemplate restTemplate;

    private String baseUrl;

    @BeforeEach
    void setUp() {
        baseUrl = "http://localhost:" + randomServerPort + "/api/users";
    }

    //Find all users and delete them (except the test user with id=1 that's needed for events)
    @AfterEach
    void cleanUp() {
        ResponseEntity<User[]> response = restTemplate.getForEntity(baseUrl, User[].class);
        if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
            List<User> users = List.of(response.getBody());
            for (User user : users) {
                // Don't delete the test user with id=1 as it's needed for event foreign key constraints
                if (!user.id().equals(1)) {
                    restTemplate.delete(baseUrl + "/" + user.id());
                }
            }
        }
    }

    void createSomeUsers() {
        // Create some users for testing
        User testUser1 = new User(101,
                "Alice Smith",
                "alice_smith",
                "hashed_password_alice",
                "UTC");
        
        User testUser2 = new User(102,
                "Bob Johnson",
                "bob_johnson",
                "hashed_password_bob",
                "PST");

        ResponseEntity<Void> postResponse1 = restTemplate.postForEntity(baseUrl, testUser1, Void.class);
        ResponseEntity<Void> postResponse2 = restTemplate.postForEntity(baseUrl, testUser2, Void.class);
        
        assertThat(postResponse1.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(postResponse2.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void testCreateUser() {
        User testUser = new User(103,
                "John Doe",
                "john_doe",
                "hashed_password_john",
                "EST");

        ResponseEntity<Void> postResponse = restTemplate.postForEntity(baseUrl, testUser, Void.class);
        assertThat(postResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void testFindAllUsers() {
        // Create some users for testing
        createSomeUsers();
        ResponseEntity<User[]> getResponse = restTemplate.getForEntity(baseUrl, User[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().length).isGreaterThanOrEqualTo(2); // At least our test users
        
        // Check that our test users are included
        List<User> users = List.of(getResponse.getBody());
        assertThat(users).anyMatch(user -> user.username().equals("alice_smith"));
        assertThat(users).anyMatch(user -> user.username().equals("bob_johnson"));
    }

    @Test
    void testFindByUserId() {
        // Create some users for testing
        createSomeUsers();        
        ResponseEntity<User> getResponse = restTemplate.getForEntity(baseUrl + "/101", User.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().name()).isEqualTo("Alice Smith");
        assertThat(getResponse.getBody().username()).isEqualTo("alice_smith");
    }

    @Test
    void testFindByUserIdNotFound() {
        ResponseEntity<String> getResponse = restTemplate.getForEntity(baseUrl + "/999", String.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testGetLastUserId() {
        // Create some users for testing
        createSomeUsers();
        ResponseEntity<Integer> getResponse = restTemplate.getForEntity(baseUrl + "/getlastuserid", Integer.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).isEqualTo(102);
    }

    @Test
    void testGetLastUserIdWhenOnlyDefaultUser() {
        // Only the default test user (id=1) should exist
        ResponseEntity<Integer> getResponse = restTemplate.getForEntity(baseUrl + "/getlastuserid", Integer.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).isEqualTo(1);
    }

    @Test
    void testFindByUsername() {
        // Create some users for testing
        createSomeUsers();
        
        ResponseEntity<User> getResponse = restTemplate.getForEntity(baseUrl + "/getbyusername/alice_smith", User.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().name()).isEqualTo("Alice Smith");
        assertThat(getResponse.getBody().id()).isEqualTo(101);
    }

    @Test
    void testFindByUsernameNotFound() {
        // Create some users for testing
        createSomeUsers();
        
        ResponseEntity<String> getResponse = restTemplate.getForEntity(baseUrl + "/getbyusername/nonexistent_user", String.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testFindByTimezone() {
        // Create some users for testing
        createSomeUsers();
        
        // Create another user with UTC timezone
        User utcUser = new User(104, "Charlie Brown", "charlie_brown", "hashed_password_charlie", "UTC");
        restTemplate.postForEntity(baseUrl, utcUser, Void.class);
        
        ResponseEntity<User[]> getResponse = restTemplate.getForEntity(baseUrl + "/getbytimezone/UTC", User[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSizeGreaterThanOrEqualTo(2); // At least Alice and Charlie
        
        // Verify all returned users have UTC timezone
        List<User> utcUsers = List.of(getResponse.getBody());
        assertThat(utcUsers).allMatch(user -> "UTC".equals(user.preferred_timezone()));
    }

    @Test
    void testFindByTimezoneNotFound() {
        // Create some users for testing
        createSomeUsers();
        
        ResponseEntity<String> getResponse = restTemplate.getForEntity(baseUrl + "/getbytimezone/JST", String.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testUpdateUser() {
        // Create some users for testing
        createSomeUsers();
        
        // Create updated user
        User updatedUser = new User(101,
                "Alice Johnson",  // Changed name
                "alice_johnson",  // Changed username
                "new_hashed_password",  // Changed password
                "EST");  // Changed timezone
        
        // Update the user
        restTemplate.put(baseUrl + "/101", updatedUser);
        
        // Verify the update
        ResponseEntity<User> getResponse = restTemplate.getForEntity(baseUrl + "/101", User.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().name()).isEqualTo("Alice Johnson");
        assertThat(getResponse.getBody().username()).isEqualTo("alice_johnson");
        assertThat(getResponse.getBody().password_hash()).isEqualTo("new_hashed_password");
        assertThat(getResponse.getBody().preferred_timezone()).isEqualTo("EST");
    }

    @Test
    void testDeleteUser() {
        // Create some users for testing
        createSomeUsers();
        // Delete a user
        restTemplate.delete(baseUrl + "/101");
        // Confirm it's deleted
        ResponseEntity<String> afterDelete = restTemplate.getForEntity(baseUrl + "/101", String.class);
        assertThat(afterDelete.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testCreateUserWithDifferentTimezones() {
        User eastCoastUser = new User(201,
                "East Coast User",
                "east_user",
                "hashed_password_east",
                "EST");

        User westCoastUser = new User(202,
                "West Coast User", 
                "west_user",
                "hashed_password_west",
                "PST");

        User europeUser = new User(203,
                "Europe User",
                "europe_user", 
                "hashed_password_europe",
                "CET");

        ResponseEntity<Void> eastResponse = restTemplate.postForEntity(baseUrl, eastCoastUser, Void.class);
        ResponseEntity<Void> westResponse = restTemplate.postForEntity(baseUrl, westCoastUser, Void.class);
        ResponseEntity<Void> europeResponse = restTemplate.postForEntity(baseUrl, europeUser, Void.class);
        
        assertThat(eastResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(westResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(europeResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        
        // Verify users were created with correct timezones
        ResponseEntity<User> eastCheck = restTemplate.getForEntity(baseUrl + "/201", User.class);
        ResponseEntity<User> westCheck = restTemplate.getForEntity(baseUrl + "/202", User.class);
        ResponseEntity<User> europeCheck = restTemplate.getForEntity(baseUrl + "/203", User.class);
        
        assertThat(eastCheck.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(westCheck.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(europeCheck.getStatusCode()).isEqualTo(HttpStatus.OK);
        
        assertThat(eastCheck.getBody().preferred_timezone()).isEqualTo("EST");
        assertThat(westCheck.getBody().preferred_timezone()).isEqualTo("PST");
        assertThat(europeCheck.getBody().preferred_timezone()).isEqualTo("CET");
    }

    @Test
    void testUserWithEmptyTimezoneInstead() {
        User userWithEmptyTimezone = new User(301,
                "No Timezone User",
                "no_timezone",
                "hashed_password_null",
                "");  // Empty timezone instead of null

        ResponseEntity<Void> postResponse = restTemplate.postForEntity(baseUrl, userWithEmptyTimezone, Void.class);
        assertThat(postResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        
        // Verify the user with empty timezone
        ResponseEntity<User> getResponse = restTemplate.getForEntity(baseUrl + "/301", User.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().preferred_timezone()).isEqualTo("");
    }

    @Test
    void testUserValidationWithNullFields() {
        // Test that User creation with null required fields fails at the model level
        assertThatThrownBy(() -> {
            new User(401, null, "username", "password", "UTC");  // null name
        }).isInstanceOf(IllegalArgumentException.class);

        assertThatThrownBy(() -> {
            new User(402, "Name", null, "password", "UTC");  // null username
        }).isInstanceOf(IllegalArgumentException.class);

        assertThatThrownBy(() -> {
            new User(403, "Name", "username", null, "UTC");  // null password
        }).isInstanceOf(IllegalArgumentException.class);

        assertThatThrownBy(() -> {
            new User(-1, "Name", "username", "password", "UTC");  // negative id
        }).isInstanceOf(IllegalArgumentException.class);
        
        // Note: null timezone is technically allowed in model but causes JSON serialization issues
        // so we use empty string instead in integration tests
    }

    @Test
    void testFindAllUsersWhenEmpty() {
        // Only the default test user (id=1) should exist due to data.sql
        ResponseEntity<User[]> getResponse = restTemplate.getForEntity(baseUrl, User[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSize(1);  // Only the default test user
        assertThat(getResponse.getBody()[0].id()).isEqualTo(1);
    }

    @Test
    void testCreateMultipleUsersWithSameTimezone() {
        User utcUser1 = new User(501,
                "UTC User 1",
                "utc_user1",
                "hashed_password_utc1",
                "UTC");

        User utcUser2 = new User(502,
                "UTC User 2",
                "utc_user2", 
                "hashed_password_utc2",
                "UTC");

        User utcUser3 = new User(503,
                "UTC User 3",
                "utc_user3",
                "hashed_password_utc3", 
                "UTC");

        restTemplate.postForEntity(baseUrl, utcUser1, Void.class);
        restTemplate.postForEntity(baseUrl, utcUser2, Void.class);
        restTemplate.postForEntity(baseUrl, utcUser3, Void.class);
        
        // Find all users with UTC timezone
        ResponseEntity<User[]> getResponse = restTemplate.getForEntity(baseUrl + "/getbytimezone/UTC", User[].class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody()).hasSizeGreaterThanOrEqualTo(4); // 3 new + 1 existing test user
        
        List<User> utcUsers = List.of(getResponse.getBody());
        assertThat(utcUsers).allMatch(user -> "UTC".equals(user.preferred_timezone()));
    }

    @Test
    void testUserWithSpecialCharactersInName() {
        User specialNameUser = new User(601,
                "José María González-Smith",  // Special characters in name
                "jose_maria",
                "hashed_password_jose",
                "CET");

        ResponseEntity<Void> postResponse = restTemplate.postForEntity(baseUrl, specialNameUser, Void.class);
        assertThat(postResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        
        // Verify the user with special characters
        ResponseEntity<User> getResponse = restTemplate.getForEntity(baseUrl + "/601", User.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(getResponse.getBody().name()).isEqualTo("José María González-Smith");
    }

    @Test
    void testCreateAndDeleteMultipleUsers() {
        // Create multiple users
        User user1 = new User(701, "User 1", "user1", "password1", "UTC");
        User user2 = new User(702, "User 2", "user2", "password2", "PST");
        User user3 = new User(703, "User 3", "user3", "password3", "EST");

        restTemplate.postForEntity(baseUrl, user1, Void.class);
        restTemplate.postForEntity(baseUrl, user2, Void.class);
        restTemplate.postForEntity(baseUrl, user3, Void.class);
        
        // Verify all users were created
        ResponseEntity<User[]> allUsers = restTemplate.getForEntity(baseUrl, User[].class);
        assertThat(allUsers.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(allUsers.getBody().length).isGreaterThanOrEqualTo(4); // 3 new + 1 existing
        
        // Delete middle user
        restTemplate.delete(baseUrl + "/702");
        
        // Verify deleted user is not found
        ResponseEntity<String> deletedUser = restTemplate.getForEntity(baseUrl + "/702", String.class);
        assertThat(deletedUser.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        
        // Verify other users still exist
        ResponseEntity<User> user1Check = restTemplate.getForEntity(baseUrl + "/701", User.class);
        ResponseEntity<User> user3Check = restTemplate.getForEntity(baseUrl + "/703", User.class);
        assertThat(user1Check.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(user3Check.getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void testUpdateNonExistentUser() {
        User updateUser = new User(9999,
                "Non-existent User",
                "nonexistent",
                "password",
                "UTC");

        // Try to update a non-existent user - this should still return 204 due to current implementation
        restTemplate.put(baseUrl + "/9999", updateUser);
        
        // Verify the user still doesn't exist
        ResponseEntity<String> getResponse = restTemplate.getForEntity(baseUrl + "/9999", String.class);
        assertThat(getResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testConcurrentUserCreation() {
        // Test creating users with consecutive IDs
        User user1 = new User(801, "Concurrent User 1", "concurrent1", "password1", "UTC");
        User user2 = new User(802, "Concurrent User 2", "concurrent2", "password2", "PST");
        User user3 = new User(803, "Concurrent User 3", "concurrent3", "password3", "EST");

        // Create all users
        ResponseEntity<Void> response1 = restTemplate.postForEntity(baseUrl, user1, Void.class);
        ResponseEntity<Void> response2 = restTemplate.postForEntity(baseUrl, user2, Void.class);
        ResponseEntity<Void> response3 = restTemplate.postForEntity(baseUrl, user3, Void.class);
        
        assertThat(response1.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response2.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response3.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        
        // Verify all users exist and get last user ID
        ResponseEntity<User> user1Check = restTemplate.getForEntity(baseUrl + "/801", User.class);
        ResponseEntity<User> user2Check = restTemplate.getForEntity(baseUrl + "/802", User.class);
        ResponseEntity<User> user3Check = restTemplate.getForEntity(baseUrl + "/803", User.class);
        
        assertThat(user1Check.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(user2Check.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(user3Check.getStatusCode()).isEqualTo(HttpStatus.OK);
        
        ResponseEntity<Integer> lastIdResponse = restTemplate.getForEntity(baseUrl + "/getlastuserid", Integer.class);
        assertThat(lastIdResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(lastIdResponse.getBody()).isEqualTo(803);
    }
}