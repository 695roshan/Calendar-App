package com.calendar_app.calendar_app.user;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RestController;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.CrossOrigin;

@CrossOrigin(origins = "*") // to allow testing from localhost
@RestController
public class UserController {

    private final UserRepository userRepository;

    // Constructor injection is a way to inject dependencies into a class using its
    // constructor.
    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    // Create a new user
    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/api/users")
    void create(@RequestBody User user) {
        userRepository.create(user);
    }

    // Get all the users in the table
    @GetMapping("/api/users")
    List<User> findAll() {
        return userRepository.findAll();
    }

    // Get the user in the table by id
    @GetMapping("/api/users/{id}")
    User findByUserId(@PathVariable Integer id) {
        Optional<User> user = userRepository.findByUserId(id);
        if (user.isEmpty()) {
            throw new UserNotFoundException();
        }
        return user.get();
    }

    // Get the user id of the last rows in the table (used in setting new user id
    // for future users)
    @GetMapping("/api/users/getlastuserid")
    int getLastUserId() {
        return userRepository.getLastUserId();
    }

    // Get the user in the table having a specific username
    @GetMapping("/api/users/getbyusername/{username}")
    User findByUsername(@PathVariable String username) {
        Optional<User> user = userRepository.findByUsername(username);
        if (user.isEmpty()) {
            throw new UserNotFoundException();
        }
        return user.get();
    }

    // // Get all the users in the table having a specific name
    // @GetMapping("/api/users/getbyname/{name}")
    // List<User> findByName(@PathVariable String name) {
    //     List<User> users = userRepository.findByName(name);
    //     if (users.isEmpty()) {
    //         throw new UserNotFoundException();
    //     }
    //     return users;
    // }

    // Get all the users in the table having a specific preferred timezone
    @GetMapping("/api/users/getbytimezone/{preferred_timezone}")
    List<User> findByTimezone(@PathVariable String preferred_timezone) {
        List<User> users = userRepository.findByTimezone(preferred_timezone);
        if (users.isEmpty()) {
            throw new UserNotFoundException();
        }
        return users;
    }
    
    // Update an user
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PutMapping("/api/users/{id}")
    void update(@RequestBody User user, @PathVariable Integer id) {
        userRepository.update(user, id);
    }

    // Delete an user
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @DeleteMapping("/api/users/{id}")
    void delete(@PathVariable Integer id) {
        userRepository.delete(id);
    }
}
