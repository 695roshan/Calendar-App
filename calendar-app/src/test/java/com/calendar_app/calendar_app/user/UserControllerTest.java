package com.calendar_app.calendar_app.user;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(UserController.class)
class UserControllerTest {

        @Autowired
        private MockMvc mockMvc;

        @Autowired
        private ObjectMapper mapper;

        @MockitoBean
        private UserRepository userRepository;

        private User sampleUser;

        @BeforeEach
        void setUp() {
                sampleUser = new User(1,
                                "John Doe",
                                "johndoe",
                                "hashed_password_123",
                                "UTC");
        }

        @Test
        void testFindAll() throws Exception {
                when(userRepository.findAll())
                                .thenReturn(List.of(sampleUser));

                mockMvc.perform(get("/api/users"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$[0].name").value("John Doe"))
                                .andExpect(jsonPath("$[0].username").value("johndoe"));
        }

        @Test
        void testGetLastUserId() throws Exception {
                when(userRepository.getLastUserId())
                                .thenReturn(101);

                mockMvc.perform(get("/api/users/getlastuserid"))
                                .andExpect(status().isOk())
                                .andExpect(content().string("101"));
        }

        @Test
        void testFindByUserId() throws Exception {
                when(userRepository.findByUserId(1))
                                .thenReturn(Optional.of(sampleUser));

                mockMvc.perform(get("/api/users/1"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.name").value("John Doe"))
                                .andExpect(jsonPath("$.username").value("johndoe"));
        }

        @Test
        void testFindByUserIdNotFound() throws Exception {
                when(userRepository.findByUserId(999))
                                .thenReturn(Optional.empty());

                mockMvc.perform(get("/api/users/999"))
                                .andExpect(status().isNotFound());
        }

        @Test
        void testFindByUsername() throws Exception {
                when(userRepository.findByUsername("johndoe"))
                                .thenReturn(Optional.of(sampleUser));

                mockMvc.perform(get("/api/users/getbyusername/johndoe"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.name").value("John Doe"))
                                .andExpect(jsonPath("$.username").value("johndoe"));
        }

        @Test
        void testFindByUsernameNotFound() throws Exception {
                when(userRepository.findByUsername("nonexistent"))
                                .thenReturn(Optional.empty());

                mockMvc.perform(get("/api/users/getbyusername/nonexistent"))
                                .andExpect(status().isNotFound());
        }

        @Test
        void testFindByTimezone() throws Exception {
                User utcUser1 = new User(1, "John Doe", "johndoe", "hash1", "UTC");
                User utcUser2 = new User(2, "Jane Smith", "janesmith", "hash2", "UTC");

                when(userRepository.findByTimezone("UTC"))
                                .thenReturn(List.of(utcUser1, utcUser2));

                mockMvc.perform(get("/api/users/getbytimezone/UTC"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$[0].preferred_timezone").value("UTC"))
                                .andExpect(jsonPath("$[1].preferred_timezone").value("UTC"));
        }

        @Test
        void testFindByTimezoneNotFound() throws Exception {
                when(userRepository.findByTimezone("PST"))
                                .thenReturn(List.of());

                mockMvc.perform(get("/api/users/getbytimezone/PST"))
                                .andExpect(status().isNotFound());
        }

        @Test
        void testCreateUser() throws Exception {
                String json = mapper.writeValueAsString(sampleUser);

                mockMvc.perform(post("/api/users")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(json))
                                .andExpect(status().isCreated());

                verify(userRepository).create(any(User.class));
        }

        @Test
        void testUpdateUser() throws Exception {
                String json = mapper.writeValueAsString(sampleUser);

                mockMvc.perform(put("/api/users/1")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(json))
                                .andExpect(status().isNoContent());

                verify(userRepository).update(any(User.class), eq(1));
        }

        @Test
        void testDeleteUser() throws Exception {
                mockMvc.perform(delete("/api/users/1"))
                                .andExpect(status().isNoContent());

                verify(userRepository).delete(1);
        }
}
