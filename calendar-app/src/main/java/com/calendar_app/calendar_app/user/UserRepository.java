package com.calendar_app.calendar_app.user;

import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import java.util.Optional;

import org.springframework.util.Assert;

@Repository
public class UserRepository {

    private final JdbcClient jdbcClient; // Placeholder for JdbcClient, replace with actual initialization

    public UserRepository(JdbcClient jdbcClient) {
        this.jdbcClient = jdbcClient;
    }

    public List<User> findAll() {
        return jdbcClient.sql("SELECT * FROM users")
                .query(User.class)
                .list();
    }

    public Optional<User> findByUserId(Integer id) {
        return jdbcClient.sql("SELECT * FROM users WHERE id = :id")
                .param("id", id)
                .query(User.class)
                .optional();
    }

    public void create(User user) {
        var updated = jdbcClient
                .sql("INSERT INTO users(id, name, username, password_hash, preferred_timezone) values(?, ?, ?, ?, ?)")
                .params(List.of(
                        user.id(),
                        user.name(),
                        user.username(),
                        user.password_hash(),
                        user.preferred_timezone()
                        ))
                .update();
        Assert.state(updated == 1, "Failed to register user " + user.name());
    }

    public void update(User user, Integer id) {
        var updated = jdbcClient
                .sql("UPDATE users SET name=?, username=?, password_hash=?, preferred_timezone=? WHERE id=?")
                .params(List.of(
                        user.name(),
                        user.username(),
                        user.password_hash(),
                        user.preferred_timezone(),
                        id))
                .update();
        Assert.state(updated == 1, "Failed to update user details " + user.name());
    }

    public void delete(Integer id) {
        var updated = jdbcClient.sql("DELETE FROM users WHERE id= :id")
                .param("id", id)
                .update();
        Assert.state(updated == 1, "Failed to delete user with id " + id);
    }

    public int getLastUserId() {
        return jdbcClient.sql("SELECT id FROM users ORDER BY id DESC LIMIT 1")
                .query()
                .listOfRows()
                .stream()
                .findFirst()
                .map(row -> ((Number) row.get("id")).intValue())
                .orElse(0);
    }

    public Optional<User> findByUsername(String username) {
        return jdbcClient.sql("SELECT * FROM users WHERE username = :username")
                .param("username", username)
                .query(User.class)
                .optional();
    }

    // public List<User> findByName(String name) {
    //     return jdbcClient.sql("SELECT * FROM users WHERE name = :name")
    //             .param("name", name)
    //             .query(User.class)
    //             .list();
    // }

    public List<User> findByTimezone(String timezone) {
        return jdbcClient.sql("SELECT * FROM users WHERE preferred_timezone = :timezone")
                .param("timezone", timezone)
                .query(User.class)
                .list();
    }
}
