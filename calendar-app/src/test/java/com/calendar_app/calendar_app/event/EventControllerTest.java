package com.calendar_app.calendar_app.event;

import com.calendar_app.calendar_app.eventuser.EventUserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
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

@WebMvcTest(EventController.class)
class EventControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper mapper;

    @MockitoBean
    private EventRepository eventRepository;

    @MockitoBean
    private EventUserRepository eventUserRepository;

    private Event sampleEvent;

    @BeforeEach
    void setUp() {
        sampleEvent = new Event(1,
                1,
                "Test Event",
                "Test Event Repository",
                LocalDateTime.parse("2025-05-18T12:26:20.1463338"),
                LocalDateTime.parse("2025-06-18T12:26:20.1463338"),
                "self",
                "Passau",
                Repeat.DAILY,
                false,
                "#fde2e4");
    }

    @Test
    void testFindAll() throws Exception {
        when(eventRepository.findAll())
            .thenReturn(List.of(sampleEvent));

        mockMvc.perform(get("/api/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Test Event"));
    }

    @Test
    void testGetLastEventId() throws Exception {
        when(eventRepository.getLastEventId())
            .thenReturn(101);

        mockMvc.perform(get("/api/events/getlasteventid"))
                .andExpect(status().isOk())
                .andExpect(content().string("101"));
    }

    @Test
    void testFindByEventId() throws Exception {
        when(eventRepository.findByEventId(1))
            .thenReturn(Optional.of(sampleEvent));

        mockMvc.perform(get("/api/events/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Test Event"));
    }

    @Test
    void testFindByTitle() throws Exception {
        when(eventRepository.findByTitle("Test%20Event"))
            .thenReturn(List.of(sampleEvent));

        mockMvc.perform(get("/api/events/getbytitle/Test%20Event"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Test Event"));
    }

    @Test
    void testFindByTag() throws Exception {
        when(eventRepository.findByTag("self"))
            .thenReturn(List.of(sampleEvent));

        mockMvc.perform(get("/api/events/getbytag/self"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Test Event"));
    }
    @Test
    void testFindByRecurrence() throws Exception {
        when(eventRepository.findByRecurrence("DAILY"))
            .thenReturn(List.of(sampleEvent));

        mockMvc.perform(get("/api/events/getbyrecurrence/DAILY"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Test Event"));
    }

    @Test
    void testCreateEvent() throws Exception {
        String json = mapper.writeValueAsString(sampleEvent);
        mockMvc.perform(post("/api/events")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json)
                        )
                .andExpect(status().isCreated());

        verify(eventRepository).create(any(Event.class));
    }

    @Test
    void testUpdateEvent() throws Exception {
        String json = mapper.writeValueAsString(sampleEvent);

        mockMvc.perform(put("/api/events/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isNoContent());

        verify(eventRepository).update(any(Event.class), eq(1));
    }

    @Test
    void testDeleteEvent() throws Exception {
        mockMvc.perform(delete("/api/events/1"))
                .andExpect(status().isNoContent());

        verify(eventRepository).delete(1);
    }

    @Test
    void testGenerateShareableLink() throws Exception {
        when(eventRepository.findByEventId(1))
            .thenReturn(Optional.of(sampleEvent));

        mockMvc.perform(get("/api/events/1/share"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shareToken").exists())
                .andExpect(jsonPath("$.shareableLink").exists())
                .andExpect(jsonPath("$.eventId").value("1"));

        verify(eventRepository).findByEventId(1);
    }

    @Test
    void testGetEventByShareToken() throws Exception {
        // Create a valid base64 encoded token for event ID 1
        String eventData = "1:" + System.currentTimeMillis();
        String shareToken = java.util.Base64.getEncoder().encodeToString(eventData.getBytes());

        when(eventRepository.findByEventId(1))
            .thenReturn(Optional.of(sampleEvent));

        mockMvc.perform(get("/api/events/shared/" + shareToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Test Event"));

        verify(eventRepository).findByEventId(1);
    }
}
