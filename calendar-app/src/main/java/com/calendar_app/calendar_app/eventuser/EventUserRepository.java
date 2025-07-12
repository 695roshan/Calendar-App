package com.calendar_app.calendar_app.eventuser;

import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.util.Assert;

@Repository
public class EventUserRepository {

    private final JdbcClient jdbcClient;

    public EventUserRepository(JdbcClient jdbcClient) {
        this.jdbcClient = jdbcClient;
    }

    public List<EventUser> findAll() {
        return jdbcClient.sql("SELECT * FROM event_users")
                .query(EventUser.class)
                .list();
    }

    public Optional<EventUser> findByEventIdAndUserId(Integer eventId, Integer userId) {
        return jdbcClient.sql("SELECT * FROM event_users WHERE event_id = :eventId AND user_id = :userId")
                .param("eventId", eventId)
                .param("userId", userId)
                .query(EventUser.class)
                .optional();
    }

    public List<EventUser> findByEventId(Integer eventId) {
        return jdbcClient.sql("SELECT * FROM event_users WHERE event_id = :eventId")
                .param("eventId", eventId)
                .query(EventUser.class)
                .list();
    }

    public List<EventUser> findByUserId(Integer userId) {
        return jdbcClient.sql("SELECT * FROM event_users WHERE user_id = :userId")
                .param("userId", userId)
                .query(EventUser.class)
                .list();
    }

    public List<EventUser> findByUserIdWithEditPermission(Integer userId) {
        return jdbcClient.sql("SELECT * FROM event_users WHERE user_id = :userId AND can_edit = true")
                .param("userId", userId)
                .query(EventUser.class)
                .list();
    }

    public List<EventUser> findByEventIdWithEditPermission(Integer eventId) {
        return jdbcClient.sql("SELECT * FROM event_users WHERE event_id = :eventId AND can_edit = true")
                .param("eventId", eventId)
                .query(EventUser.class)
                .list();
    }

    public void create(EventUser eventUser) {
        var updated = jdbcClient
                .sql("INSERT INTO event_users(event_id, user_id, can_edit) values(?, ?, ?)")
                .params(List.of(
                        eventUser.event_id(),
                        eventUser.user_id(),
                        eventUser.can_edit() != null ? eventUser.can_edit() : false
                        ))
                .update();
        Assert.state(updated == 1, "Failed to create event-user relationship for eventId " + eventUser.event_id() + " and userId " + eventUser.user_id());
    }

    public void update(EventUser eventUser, Integer eventId, Integer userId) {
        var updated = jdbcClient
                .sql("UPDATE event_users SET can_edit=? WHERE event_id=? AND user_id=?")
                .params(List.of(
                        eventUser.can_edit() != null ? eventUser.can_edit() : false,
                        eventId,
                        userId))
                .update();
        Assert.state(updated == 1, "Failed to update event-user relationship for eventId " + eventId + " and userId " + userId);
    }

    public void delete(Integer eventId, Integer userId) {
        var updated = jdbcClient.sql("DELETE FROM event_users WHERE event_id = :eventId AND user_id = :userId")
                .param("eventId", eventId)
                .param("userId", userId)
                .update();
        Assert.state(updated == 1, "Failed to delete event-user relationship for eventId " + eventId + " and userId " + userId);
    }

    public void deleteByEventId(Integer eventId) {
        jdbcClient.sql("DELETE FROM event_users WHERE event_id = :eventId")
                .param("eventId", eventId)
                .update();
    }

    public void deleteByUserId(Integer userId) {
        jdbcClient.sql("DELETE FROM event_users WHERE user_id = :userId")
                .param("userId", userId)
                .update();
    }

    public Integer countByEventId(Integer eventId) {
        return jdbcClient.sql("SELECT COUNT(*) FROM event_users WHERE event_id = :eventId")
                .param("eventId", eventId)
                .query()
                .listOfRows()
                .stream()
                .findFirst()
                .map(row -> ((Number) row.get("COUNT(*)")).intValue())
                .orElse(0);
    }

    public Integer countByUserId(Integer userId) {
        return jdbcClient.sql("SELECT COUNT(*) FROM event_users WHERE user_id = :userId")
                .param("userId", userId)
                .query()
                .listOfRows()
                .stream()
                .findFirst()
                .map(row -> ((Number) row.get("COUNT(*)")).intValue())
                .orElse(0);
    }
}
