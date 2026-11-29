package com.coffee_shop.backEnd.Controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.coffee_shop.backEnd.DTO.TodoRequest;
import com.coffee_shop.backEnd.DTO.TodoResponse;
import com.coffee_shop.backEnd.Exception.GlobalExceptionHandler;
import com.coffee_shop.backEnd.Service.TodoService;

@ExtendWith(MockitoExtension.class)
class TodoControllerTest {

    @Mock
    private TodoService todoService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        TodoController controller = new TodoController(todoService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void getTodos_returns200() throws Exception {
        TodoResponse item = TodoResponse.builder()
                .id(1L)
                .taskName("Buy coffee")
                .isCompleted(false)
                .createdAt(LocalDateTime.now())
                .build();
        when(todoService.getTodos()).thenReturn(List.of(item));

        mockMvc.perform(get("/api/todos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].taskName").value("Buy coffee"))
                .andExpect(jsonPath("$[0].isCompleted").value(false));
    }

    @Test
    void createTodo_returns201_whenValid() throws Exception {
        TodoResponse created = TodoResponse.builder()
                .id(1L)
                .taskName("Study Java")
                .isCompleted(false)
                .createdAt(LocalDateTime.now())
                .build();
        when(todoService.createTodo(any(TodoRequest.class))).thenReturn(created);

        mockMvc.perform(post("/api/todos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"taskName\":\"Study Java\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.taskName").value("Study Java"))
                .andExpect(jsonPath("$.isCompleted").value(false));
    }

    @Test
    void createTodo_returns400_whenTaskNameIsBlank() throws Exception {
        mockMvc.perform(post("/api/todos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"taskName\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.taskName").exists());
    }

    @Test
    void updateTodo_returns200_whenOnlyIsCompletedProvided() throws Exception {
        TodoResponse updated = TodoResponse.builder()
                .id(1L)
                .taskName("Study Java")
                .isCompleted(true)
                .createdAt(LocalDateTime.now())
                .build();
        when(todoService.updateTodo(eq(1L), any(TodoRequest.class))).thenReturn(updated);

        mockMvc.perform(patch("/api/todos/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isCompleted\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isCompleted").value(true));
    }

    @Test
    void updateTodo_returns403_whenNotOwner() throws Exception {
        when(todoService.updateTodo(eq(2L), any(TodoRequest.class)))
                .thenThrow(new AccessDeniedException("Bạn không có quyền truy cập công việc này!"));

        mockMvc.perform(patch("/api/todos/2")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isCompleted\":true}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Bạn không có quyền truy cập công việc này!"));
    }

    @Test
    void deleteTodo_returns204_whenOwner() throws Exception {
        doNothing().when(todoService).deleteTodo(1L);

        mockMvc.perform(delete("/api/todos/1"))
                .andExpect(status().isNoContent());
    }

    @Test
    void deleteTodo_returns403_whenNotOwner() throws Exception {
        doThrow(new AccessDeniedException("Bạn không có quyền truy cập công việc này!"))
                .when(todoService).deleteTodo(2L);

        mockMvc.perform(delete("/api/todos/2"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Bạn không có quyền truy cập công việc này!"));
    }
}
