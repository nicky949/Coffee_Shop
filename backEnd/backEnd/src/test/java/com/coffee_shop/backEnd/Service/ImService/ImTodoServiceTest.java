package com.coffee_shop.backEnd.Service.ImService;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import com.coffee_shop.backEnd.DTO.TodoRequest;
import com.coffee_shop.backEnd.DTO.TodoResponse;
import com.coffee_shop.backEnd.Entity.ToDos;
import com.coffee_shop.backEnd.Entity.User;
import com.coffee_shop.backEnd.Repository.ToDosRepository;
import com.coffee_shop.backEnd.Repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class ImTodoServiceTest {

    @Mock
    private ToDosRepository toDosRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ImTodoService imTodoService;

    private User currentUser;
    private User otherUser;

    @BeforeEach
    void setUp() {
        currentUser = User.builder()
                .id(1L)
                .username("alice")
                .password("secret")
                .displayName("Alice")
                .build();

        otherUser = User.builder()
                .id(2L)
                .username("bob")
                .password("secret")
                .displayName("Bob")
                .build();

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("alice", null, List.of()));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void getTodos_returnsCurrentUserTodosOrderedNewestFirst() {
        LocalDateTime now = LocalDateTime.now();
        ToDos newer = ToDos.builder().id(2L).user(currentUser).taskName("Newer").isCompleted(false).createdAt(now).build();
        ToDos older = ToDos.builder().id(1L).user(currentUser).taskName("Older").isCompleted(true).createdAt(now.minusHours(1)).build();

        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(currentUser));
        when(toDosRepository.findByUserIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(newer, older));

        List<TodoResponse> result = imTodoService.getTodos();

        assertEquals(2, result.size());
        assertEquals("Newer", result.get(0).getTaskName());
        assertEquals("Older", result.get(1).getTaskName());
    }

    @Test
    void createTodo_setsDefaultIsCompletedFalse() {
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(currentUser));
        when(toDosRepository.save(any(ToDos.class))).thenAnswer(invocation -> {
            ToDos saved = invocation.getArgument(0);
            saved.setId(10L);
            saved.setCreatedAt(LocalDateTime.now());
            return saved;
        });

        TodoRequest request = TodoRequest.builder().taskName("  Learn Spring Boot  ").build();
        TodoResponse response = imTodoService.createTodo(request);

        assertEquals(10L, response.getId());
        assertEquals("Learn Spring Boot", response.getTaskName());
        assertFalse(response.getIsCompleted());
    }

    @Test
    void updateTodo_updatesOwnedTodo() {
        ToDos todo = ToDos.builder().id(5L).user(currentUser).taskName("Old task").isCompleted(false).build();
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(currentUser));
        when(toDosRepository.findById(5L)).thenReturn(Optional.of(todo));
        when(toDosRepository.save(any(ToDos.class))).thenAnswer(invocation -> invocation.getArgument(0));

        TodoRequest request = TodoRequest.builder().taskName("Updated task").isCompleted(true).build();
        TodoResponse response = imTodoService.updateTodo(5L, request);

        assertEquals("Updated task", response.getTaskName());
        assertTrue(response.getIsCompleted());
    }

    @Test
    void updateTodo_throwsAccessDenied_whenNotOwner() {
        ToDos todo = ToDos.builder().id(5L).user(otherUser).taskName("Bob's task").isCompleted(false).build();
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(currentUser));
        when(toDosRepository.findById(5L)).thenReturn(Optional.of(todo));

        TodoRequest request = TodoRequest.builder().isCompleted(true).build();

        assertThrows(AccessDeniedException.class, () -> imTodoService.updateTodo(5L, request));
    }

    @Test
    void deleteTodo_deletesOwnedTodo() {
        ToDos todo = ToDos.builder().id(5L).user(currentUser).taskName("My task").isCompleted(false).build();
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(currentUser));
        when(toDosRepository.findById(5L)).thenReturn(Optional.of(todo));

        imTodoService.deleteTodo(5L);

        verify(toDosRepository).delete(todo);
    }

    @Test
    void deleteTodo_throwsAccessDenied_whenNotOwner() {
        ToDos todo = ToDos.builder().id(5L).user(otherUser).taskName("Bob's task").isCompleted(false).build();
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(currentUser));
        when(toDosRepository.findById(5L)).thenReturn(Optional.of(todo));

        assertThrows(AccessDeniedException.class, () -> imTodoService.deleteTodo(5L));
    }

    @Test
    void getTodos_throwsUnauthorized_whenNoAuthentication() {
        SecurityContextHolder.clearContext();

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> imTodoService.getTodos());
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());
    }
}
