package com.calendar_app.calendar_app.eventuser;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.core.simple.JdbcClient.StatementSpec;
import org.springframework.jdbc.core.simple.JdbcClient.MappedQuerySpec;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EventUserRepositoryTest {

    @Mock
    private JdbcClient jdbcClient;

    @Mock
    private StatementSpec statementSpec;

    @Mock
    private MappedQuerySpec<EventUser> mappedQuerySpec;

    @Mock
    private JdbcClient.ResultQuerySpec resultQuerySpec;

    private EventUserRepository eventUserRepository;

    @BeforeEach
    void setUp() {
        eventUserRepository = new EventUserRepository(jdbcClient);
    }

    @Test
    void testFindAll() {
        // Arrange
        List<EventUser> expectedEventUsers = List.of(
                new EventUser(1, 1, true),
                new EventUser(1, 2, false),
                new EventUser(2, 1, false)
        );

        when(jdbcClient.sql("SELECT * FROM event_users")).thenReturn(statementSpec);
        when(statementSpec.query(EventUser.class)).thenReturn(mappedQuerySpec);
        when(mappedQuerySpec.list()).thenReturn(expectedEventUsers);

        // Act
        List<EventUser> result = eventUserRepository.findAll();

        // Assert
        assertThat(result).isEqualTo(expectedEventUsers);
        verify(jdbcClient).sql("SELECT * FROM event_users");
    }

    @Test
    void testFindByEventIdAndUserId() {
        // Arrange
        EventUser expectedEventUser = new EventUser(1, 1, true);
        
        when(jdbcClient.sql("SELECT * FROM event_users WHERE event_id = :eventId AND user_id = :userId")).thenReturn(statementSpec);
        when(statementSpec.param("eventId", 1)).thenReturn(statementSpec);
        when(statementSpec.param("userId", 1)).thenReturn(statementSpec);
        when(statementSpec.query(EventUser.class)).thenReturn(mappedQuerySpec);
        when(mappedQuerySpec.optional()).thenReturn(Optional.of(expectedEventUser));

        // Act
        Optional<EventUser> result = eventUserRepository.findByEventIdAndUserId(1, 1);

        // Assert
        assertThat(result).isPresent();
        assertThat(result.get()).isEqualTo(expectedEventUser);
        verify(statementSpec).param("eventId", 1);
        verify(statementSpec).param("userId", 1);
    }

    @Test
    void testFindByEventIdAndUserIdNotFound() {
        // Arrange
        when(jdbcClient.sql("SELECT * FROM event_users WHERE event_id = :eventId AND user_id = :userId")).thenReturn(statementSpec);
        when(statementSpec.param("eventId", 999)).thenReturn(statementSpec);
        when(statementSpec.param("userId", 999)).thenReturn(statementSpec);
        when(statementSpec.query(EventUser.class)).thenReturn(mappedQuerySpec);
        when(mappedQuerySpec.optional()).thenReturn(Optional.empty());

        // Act
        Optional<EventUser> result = eventUserRepository.findByEventIdAndUserId(999, 999);

        // Assert
        assertThat(result).isEmpty();
    }

    @Test
    void testFindByEventId() {
        // Arrange
        List<EventUser> expectedEventUsers = List.of(
                new EventUser(1, 1, true),
                new EventUser(1, 2, false)
        );

        when(jdbcClient.sql("SELECT * FROM event_users WHERE event_id = :eventId")).thenReturn(statementSpec);
        when(statementSpec.param("eventId", 1)).thenReturn(statementSpec);
        when(statementSpec.query(EventUser.class)).thenReturn(mappedQuerySpec);
        when(mappedQuerySpec.list()).thenReturn(expectedEventUsers);

        // Act
        List<EventUser> result = eventUserRepository.findByEventId(1);

        // Assert
        assertThat(result).isEqualTo(expectedEventUsers);
        verify(statementSpec).param("eventId", 1);
    }

    @Test
    void testFindByUserId() {
        // Arrange
        List<EventUser> expectedEventUsers = List.of(
                new EventUser(1, 1, true),
                new EventUser(2, 1, false)
        );

        when(jdbcClient.sql("SELECT * FROM event_users WHERE user_id = :userId")).thenReturn(statementSpec);
        when(statementSpec.param("userId", 1)).thenReturn(statementSpec);
        when(statementSpec.query(EventUser.class)).thenReturn(mappedQuerySpec);
        when(mappedQuerySpec.list()).thenReturn(expectedEventUsers);

        // Act
        List<EventUser> result = eventUserRepository.findByUserId(1);

        // Assert
        assertThat(result).isEqualTo(expectedEventUsers);
        verify(statementSpec).param("userId", 1);
    }

    @Test
    void testFindByUserIdWithEditPermission() {
        // Arrange
        List<EventUser> expectedEventUsers = List.of(
                new EventUser(1, 1, true)
        );

        when(jdbcClient.sql("SELECT * FROM event_users WHERE user_id = :userId AND can_edit = true")).thenReturn(statementSpec);
        when(statementSpec.param("userId", 1)).thenReturn(statementSpec);
        when(statementSpec.query(EventUser.class)).thenReturn(mappedQuerySpec);
        when(mappedQuerySpec.list()).thenReturn(expectedEventUsers);

        // Act
        List<EventUser> result = eventUserRepository.findByUserIdWithEditPermission(1);

        // Assert
        assertThat(result).isEqualTo(expectedEventUsers);
        verify(statementSpec).param("userId", 1);
    }

    @Test
    void testFindByEventIdWithEditPermission() {
        // Arrange
        List<EventUser> expectedEventUsers = List.of(
                new EventUser(1, 1, true)
        );

        when(jdbcClient.sql("SELECT * FROM event_users WHERE event_id = :eventId AND can_edit = true")).thenReturn(statementSpec);
        when(statementSpec.param("eventId", 1)).thenReturn(statementSpec);
        when(statementSpec.query(EventUser.class)).thenReturn(mappedQuerySpec);
        when(mappedQuerySpec.list()).thenReturn(expectedEventUsers);

        // Act
        List<EventUser> result = eventUserRepository.findByEventIdWithEditPermission(1);

        // Assert
        assertThat(result).isEqualTo(expectedEventUsers);
        verify(statementSpec).param("eventId", 1);
    }

    @Test
    void testCreate() {
        // Arrange
        EventUser eventUser = new EventUser(1, 1, true);

        when(jdbcClient.sql("INSERT INTO event_users(event_id, user_id, can_edit) values(?, ?, ?)")).thenReturn(statementSpec);
        when(statementSpec.params(anyList())).thenReturn(statementSpec);
        when(statementSpec.update()).thenReturn(1);

        // Act
        eventUserRepository.create(eventUser);

        // Assert
        verify(jdbcClient).sql("INSERT INTO event_users(event_id, user_id, can_edit) values(?, ?, ?)");
        verify(statementSpec).params(List.of(1, 1, true));
        verify(statementSpec).update();
    }

    @Test
    void testCreateWithNullCanEdit() {
        // Arrange
        EventUser eventUser = new EventUser(1, 1, null);

        when(jdbcClient.sql("INSERT INTO event_users(event_id, user_id, can_edit) values(?, ?, ?)")).thenReturn(statementSpec);
        when(statementSpec.params(anyList())).thenReturn(statementSpec);
        when(statementSpec.update()).thenReturn(1);

        // Act
        eventUserRepository.create(eventUser);

        // Assert
        verify(statementSpec).params(List.of(1, 1, false)); // Should default to false
    }

    @Test
    void testCreateFailure() {
        // Arrange
        EventUser eventUser = new EventUser(1, 1, true);

        when(jdbcClient.sql("INSERT INTO event_users(event_id, user_id, can_edit) values(?, ?, ?)")).thenReturn(statementSpec);
        when(statementSpec.params(anyList())).thenReturn(statementSpec);
        when(statementSpec.update()).thenReturn(0); // Simulate failure

        // Act & Assert
        assertThatThrownBy(() -> eventUserRepository.create(eventUser))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Failed to create event-user relationship");
    }

    @Test
    void testUpdate() {
        // Arrange
        EventUser eventUser = new EventUser(1, 1, false);

        when(jdbcClient.sql("UPDATE event_users SET can_edit=? WHERE event_id=? AND user_id=?")).thenReturn(statementSpec);
        when(statementSpec.params(anyList())).thenReturn(statementSpec);
        when(statementSpec.update()).thenReturn(1);

        // Act
        eventUserRepository.update(eventUser, 1, 1);

        // Assert
        verify(jdbcClient).sql("UPDATE event_users SET can_edit=? WHERE event_id=? AND user_id=?");
        verify(statementSpec).params(List.of(false, 1, 1));
        verify(statementSpec).update();
    }

    @Test
    void testUpdateFailure() {
        // Arrange
        EventUser eventUser = new EventUser(1, 1, false);

        when(jdbcClient.sql("UPDATE event_users SET can_edit=? WHERE event_id=? AND user_id=?")).thenReturn(statementSpec);
        when(statementSpec.params(anyList())).thenReturn(statementSpec);
        when(statementSpec.update()).thenReturn(0); // Simulate failure

        // Act & Assert
        assertThatThrownBy(() -> eventUserRepository.update(eventUser, 1, 1))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Failed to update event-user relationship");
    }

    @Test
    void testDelete() {
        // Arrange
        when(jdbcClient.sql("DELETE FROM event_users WHERE event_id = :eventId AND user_id = :userId")).thenReturn(statementSpec);
        when(statementSpec.param("eventId", 1)).thenReturn(statementSpec);
        when(statementSpec.param("userId", 1)).thenReturn(statementSpec);
        when(statementSpec.update()).thenReturn(1);

        // Act
        eventUserRepository.delete(1, 1);

        // Assert
        verify(statementSpec).param("eventId", 1);
        verify(statementSpec).param("userId", 1);
        verify(statementSpec).update();
    }

    @Test
    void testDeleteFailure() {
        // Arrange
        when(jdbcClient.sql("DELETE FROM event_users WHERE event_id = :eventId AND user_id = :userId")).thenReturn(statementSpec);
        when(statementSpec.param("eventId", 1)).thenReturn(statementSpec);
        when(statementSpec.param("userId", 1)).thenReturn(statementSpec);
        when(statementSpec.update()).thenReturn(0); // Simulate failure

        // Act & Assert
        assertThatThrownBy(() -> eventUserRepository.delete(1, 1))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Failed to delete event-user relationship");
    }

    @Test
    void testDeleteByEventId() {
        // Arrange
        when(jdbcClient.sql("DELETE FROM event_users WHERE event_id = :eventId")).thenReturn(statementSpec);
        when(statementSpec.param("eventId", 1)).thenReturn(statementSpec);
        when(statementSpec.update()).thenReturn(2); // Multiple rows deleted

        // Act
        eventUserRepository.deleteByEventId(1);

        // Assert
        verify(statementSpec).param("eventId", 1);
        verify(statementSpec).update();
    }

    @Test
    void testDeleteByUserId() {
        // Arrange
        when(jdbcClient.sql("DELETE FROM event_users WHERE user_id = :userId")).thenReturn(statementSpec);
        when(statementSpec.param("userId", 1)).thenReturn(statementSpec);
        when(statementSpec.update()).thenReturn(2); // Multiple rows deleted

        // Act
        eventUserRepository.deleteByUserId(1);

        // Assert
        verify(statementSpec).param("userId", 1);
        verify(statementSpec).update();
    }

    @Test
    void testCountByEventId() {
        // Arrange
        Map<String, Object> row = Map.of("COUNT(*)", 3);
        List<Map<String, Object>> rows = List.of(row);

        when(jdbcClient.sql("SELECT COUNT(*) FROM event_users WHERE event_id = :eventId")).thenReturn(statementSpec);
        when(statementSpec.param("eventId", 1)).thenReturn(statementSpec);
        when(statementSpec.query()).thenReturn(resultQuerySpec);
        when(resultQuerySpec.listOfRows()).thenReturn(rows);

        // Act
        Integer result = eventUserRepository.countByEventId(1);

        // Assert
        assertThat(result).isEqualTo(3);
        verify(statementSpec).param("eventId", 1);
    }

    @Test
    void testCountByEventIdEmpty() {
        // Arrange
        when(jdbcClient.sql("SELECT COUNT(*) FROM event_users WHERE event_id = :eventId")).thenReturn(statementSpec);
        when(statementSpec.param("eventId", 999)).thenReturn(statementSpec);
        when(statementSpec.query()).thenReturn(resultQuerySpec);
        when(resultQuerySpec.listOfRows()).thenReturn(List.of());

        // Act
        Integer result = eventUserRepository.countByEventId(999);

        // Assert
        assertThat(result).isEqualTo(0);
    }

    @Test
    void testCountByUserId() {
        // Arrange
        Map<String, Object> row = Map.of("COUNT(*)", 5);
        List<Map<String, Object>> rows = List.of(row);

        when(jdbcClient.sql("SELECT COUNT(*) FROM event_users WHERE user_id = :userId")).thenReturn(statementSpec);
        when(statementSpec.param("userId", 1)).thenReturn(statementSpec);
        when(statementSpec.query()).thenReturn(resultQuerySpec);
        when(resultQuerySpec.listOfRows()).thenReturn(rows);

        // Act
        Integer result = eventUserRepository.countByUserId(1);

        // Assert
        assertThat(result).isEqualTo(5);
        verify(statementSpec).param("userId", 1);
    }

    @Test
    void testCountByUserIdEmpty() {
        // Arrange
        when(jdbcClient.sql("SELECT COUNT(*) FROM event_users WHERE user_id = :userId")).thenReturn(statementSpec);
        when(statementSpec.param("userId", 999)).thenReturn(statementSpec);
        when(statementSpec.query()).thenReturn(resultQuerySpec);
        when(resultQuerySpec.listOfRows()).thenReturn(List.of());

        // Act
        Integer result = eventUserRepository.countByUserId(999);

        // Assert
        assertThat(result).isEqualTo(0);
    }

    @Test
    void testEventUserValidation() {
        // Test valid EventUser creation
        EventUser validEventUser = new EventUser(1, 1, true);
        assertThat(validEventUser.event_id()).isEqualTo(1);
        assertThat(validEventUser.user_id()).isEqualTo(1);
        assertThat(validEventUser.can_edit()).isTrue();

        // Test invalid EventUser creation - negative event_id
        assertThatThrownBy(() -> new EventUser(-1, 1, true))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Event ID and User ID must be non-null and non-negative");

        // Test invalid EventUser creation - negative user_id
        assertThatThrownBy(() -> new EventUser(1, -1, true))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Event ID and User ID must be non-null and non-negative");

        // Test invalid EventUser creation - null event_id
        assertThatThrownBy(() -> new EventUser(null, 1, true))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Event ID and User ID must be non-null and non-negative");

        // Test invalid EventUser creation - null user_id
        assertThatThrownBy(() -> new EventUser(1, null, true))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Event ID and User ID must be non-null and non-negative");
    }

    @Test
    void testEventUserWithNullCanEdit() {
        // Test that null can_edit defaults to false
        EventUser eventUser = new EventUser(1, 1, null);
        assertThat(eventUser.can_edit()).isFalse();
    }
}
