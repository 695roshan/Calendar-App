package com.calendar_app.calendar_app.event;

import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import java.util.Optional;

import org.springframework.util.Assert;

@Repository
public class EventRepository {

    private final JdbcClient jdbcClient; // Placeholder for JdbcClient, replace with actual initialization

    public EventRepository(JdbcClient jdbcClient) {
        this.jdbcClient = jdbcClient;
    }

    public List<Event> findAll() {
        return jdbcClient.sql("SELECT * FROM event")
                .query(Event.class)
                .list();
    }

    public Optional<Event> findByEventId(Integer event_id) {
        return jdbcClient.sql("SELECT * FROM event WHERE event_id = :event_id")
                .param("event_id", event_id)
                .query(Event.class)
                .optional();
    }

    public void create(Event event) {
        var updated = jdbcClient
                .sql("INSERT INTO event(event_id, title, description, start_date, end_date, tag, repeat) values(?, ?, ?, ?, ?, ?, ?)")
                .params(List.of(
                        event.event_id(),
                        event.title(),
                        event.description(),
                        event.start_date(),
                        event.end_date(),
                        event.tag(),
                        event.repeat().toString()))
                .update();
        Assert.state(updated == 1, "Failed to create event " + event.title());
    }

    public void update(Event event, Integer event_id) {
        var updated = jdbcClient
                .sql("UPDATE event SET title=?, description=?, start_date=?, end_date=?, tag=?, repeat=? WHERE event_id=?")
                .params(List.of(
                        event.title(),
                        event.description(),
                        event.start_date(),
                        event.end_date(),
                        event.tag(),
                        event.repeat().toString(),
                        event_id))
                .update();
        Assert.state(updated == 1, "Failed to update event " + event.title());
    }

    public void delete(Integer event_id) {
        var updated = jdbcClient.sql("DELETE FROM event WHERE event_id= :event_id")
                .param("event_id", event_id)
                .update();
        Assert.state(updated == 1, "Failed to delete event with id " + event_id);
    }

    // public void deleteByListId(Integer event_id) {
    //     var updated = jdbcClient.sql("DELETE FROM task WHERE list_id= :list_id")
    //             .param("list_id", list_id)
    //             .update();
    //     Assert.state(updated >= 1, "Failed to delete task with id " + list_id);
    // }

    public int getLastEventId() {
        return jdbcClient.sql("SELECT event_id FROM event ORDER BY event_id DESC LIMIT 1")
                .query()
                .listOfRows()
                .stream()
                .findFirst()
                .map(row -> ((Number) row.get("event_id")).intValue())
                .orElse(0);
    }

    // public int count() {
    // return jdbcClient.sql("SELECT * FROM task")
    // .query()
    // .listOfRows()
    // .size();
    // }

    // public List<Task> findbyPriority(String priority) {
    // return jdbcClient.sql("SELECT * FROM task WHERE priority = :priority")
    // .param("priority", priority)
    // .query(Task.class)
    // .list();
    // }
}
