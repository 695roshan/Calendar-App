package com.calendar_app.calendar_app.user;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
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

class UserRepositoryTest {

    private JdbcClient jdbcClient;
    private UserRepository repository;

    private User sampleUser;

    @BeforeEach
    void setUp() {
        jdbcClient = mock(JdbcClient.class, RETURNS_DEEP_STUBS); // Deep stubs for chained calls
        repository = new UserRepository(jdbcClient);
        sampleUser = new User(1,
                "John Doe",
                "johndoe",
                "hashed_password_123",
                "UTC");
    }

    @Test
    void testCreateInvalidUserThrows() {
        assertThrows(IllegalArgumentException.class,
                () -> new User(-1,
                        "John Doe",
                        "johndoe",
                        "hashed_password_123",
                        "UTC"));
    }

    @Test
    void testUserWithNullNameThrows() {
        assertThrows(IllegalArgumentException.class,
                () -> new User(1,
                        null,
                        "johndoe",
                        "hashed_password_123",
                        "UTC"));
    }

    @Test
    void testUserWithNullUsernameThrows() {
        assertThrows(IllegalArgumentException.class,
                () -> new User(1,
                        "John Doe",
                        null,
                        "hashed_password_123",
                        "UTC"));
    }

    @Test
    void testUserWithNullPasswordHashThrows() {
        assertThrows(IllegalArgumentException.class,
                () -> new User(1,
                        "John Doe",
                        "johndoe",
                        null,
                        "UTC"));
    }

    @Test
    void testFindAll() {
        when(jdbcClient.sql(anyString()).query(User.class).list())
                .thenReturn(List.of(sampleUser));

        List<User> result = repository.findAll();
        assertEquals(1, result.size());
        assertEquals("John Doe", result.get(0).name());
    }

    @Test
    void testFindByUserId() {
        when(jdbcClient.sql(anyString()).param(anyString(), any()).query(User.class).optional())
                .thenReturn(Optional.of(sampleUser));

        Optional<User> result = repository.findByUserId(1);
        assertTrue(result.isPresent());
        assertEquals("John Doe", result.get().name());
    }

    @Test
    void testFindByUserIdNotFound() {
        when(jdbcClient.sql(anyString()).param(anyString(), any()).query(User.class).optional())
                .thenReturn(Optional.empty());

        Optional<User> result = repository.findByUserId(999);
        assertFalse(result.isPresent());
    }

    @Test
    void testCreate() {
        when(jdbcClient.sql(anyString()).params(anyList()).update())
                .thenReturn(1);

        assertDoesNotThrow(() -> repository.create(sampleUser));
    }

    @Test
    void testUpdateUser() {
        when(jdbcClient.sql(startsWith("UPDATE users")).params(anyList()).update())
                .thenReturn(1);

        assertDoesNotThrow(() -> repository.update(sampleUser, 1));
    }

    @Test
    void testDelete() {
        when(jdbcClient.sql(contains("DELETE FROM users")).param("id", 1).update())
                .thenReturn(1);

        assertDoesNotThrow(() -> repository.delete(1));
    }

    @Test
    void testGetLastUserId() {
        Map<String, Object> row = Map.of("id", 5);
        when(jdbcClient.sql(anyString()).query().listOfRows())
                .thenReturn(List.of(row));

        assertEquals(5, repository.getLastUserId());
    }

    @Test
    void testGetLastUserIdWhenNoUsers() {
        when(jdbcClient.sql(anyString()).query().listOfRows())
                .thenReturn(List.of());

        assertEquals(0, repository.getLastUserId());
    }

    @Test
    void testFindByUsername() {
        when(jdbcClient.sql(anyString()).param(eq("username"), eq("johndoe")).query(User.class).optional())
                .thenReturn(Optional.of(sampleUser));

        Optional<User> result = repository.findByUsername("johndoe");
        assertTrue(result.isPresent());
        assertEquals("johndoe", result.get().username());
    }

    @Test
    void testFindByUsernameNotFound() {
        when(jdbcClient.sql(anyString()).param(eq("username"), eq("nonexistent")).query(User.class).optional())
                .thenReturn(Optional.empty());

        Optional<User> result = repository.findByUsername("nonexistent");
        assertFalse(result.isPresent());
    }

    @Test
    void testFindByTimezone() {
        User utcUser1 = new User(1, "John Doe", "johndoe", "hash1", "UTC");
        User utcUser2 = new User(2, "Jane Smith", "janesmith", "hash2", "UTC");

        when(jdbcClient.sql(anyString()).param(eq("timezone"), eq("UTC")).query(User.class).list())
                .thenReturn(List.of(utcUser1, utcUser2));

        List<User> users = repository.findByTimezone("UTC");
        assertEquals(2, users.size());
        assertTrue(users.stream().allMatch(user -> "UTC".equals(user.preferred_timezone())));
    }

    @Test
    void testFindByTimezoneReturnsEmptyList() {
        when(jdbcClient.sql(anyString()).param(eq("timezone"), eq("PST")).query(User.class).list())
                .thenReturn(List.of());

        List<User> users = repository.findByTimezone("PST");
        assertEquals(0, users.size());
    }
}
