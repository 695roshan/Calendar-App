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
        return jdbcClient.sql("SELECT * FROM events")
                .query(Event.class)
                .list();
    }

    public Optional<Event> findByEventId(Integer event_id) {
        return jdbcClient.sql("SELECT * FROM events WHERE event_id = :event_id")
                .param("event_id", event_id)
                .query(Event.class)
                .optional();
    }

    public void create(Event event) {
        var updated = jdbcClient
                .sql("INSERT INTO events(event_id, owner_id, title, description, start_date, end_date, tag, location, repeat, is_all_day, color) values(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
                .params(List.of(
                        event.event_id(),
                        event.owner_id(),
                        event.title(),
                        event.description(),
                        event.start_date(),
                        event.end_date(),
                        event.tag(),
                        event.location(),
                        event.repeat().toString(),
                        event.is_all_day(),
                        event.color()
                        ))
                .update();
        Assert.state(updated == 1, "Failed to create event " + event.title());
    }

    public void update(Event event, Integer event_id) {
        var updated = jdbcClient
                .sql("UPDATE events SET owner_id=?, title=?, description=?, start_date=?, end_date=?, tag=?, location=?, repeat=?, is_all_day=?, color=? WHERE event_id=?")
                .params(List.of(
                        event.owner_id(),
                        event.title(),
                        event.description(),
                        event.start_date(),
                        event.end_date(),
                        event.tag(),
                        event.location(),
                        event.repeat().toString(),
                        event.is_all_day(),
                        event.color(),
                        event_id))
                .update();
        Assert.state(updated == 1, "Failed to update event " + event.title());
    }

    public void delete(Integer event_id) {
        var updated = jdbcClient.sql("DELETE FROM events WHERE event_id= :event_id")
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
        return jdbcClient.sql("SELECT event_id FROM events ORDER BY event_id DESC LIMIT 1")
                .query()
                .listOfRows()
                .stream()
                .findFirst()
                .map(row -> ((Number) row.get("event_id")).intValue())
                .orElse(0);
    }

    public List<Event> findByTitle(String title) {
        return jdbcClient.sql("SELECT * FROM events WHERE title = :title")
        .param("title", title)
        .query(Event.class)
        .list();
    }

    public List<Event> findByTag(String tag) {
        return jdbcClient.sql("SELECT * FROM events WHERE tag = :tag")
        .param("tag", tag)
        .query(Event.class)
        .list();
    }

    public List<Event> findByRecurrence(String repeat) {
        return jdbcClient.sql("SELECT * FROM events WHERE repeat = :repeat")
        .param("repeat", repeat)
        .query(Event.class)
        .list();
    }
}
