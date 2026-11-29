package com.coffee_shop.backEnd.Service.ImService;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.coffee_shop.backEnd.DTO.TodoRequest;
import com.coffee_shop.backEnd.DTO.TodoResponse;
import com.coffee_shop.backEnd.Entity.ToDos;
import com.coffee_shop.backEnd.Entity.User;
import com.coffee_shop.backEnd.Repository.ToDosRepository;
import com.coffee_shop.backEnd.Repository.UserRepository;
import com.coffee_shop.backEnd.Service.TodoService;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@AllArgsConstructor
@FieldDefaults(makeFinal = true, level = AccessLevel.PRIVATE)
public class ImTodoService implements TodoService {

    ToDosRepository toDosRepository;
    UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public List<TodoResponse> getTodos() {
        User currentUser = getCurrentUser();
        return toDosRepository.findByUserIdOrderByCreatedAtDesc(currentUser.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public TodoResponse createTodo(TodoRequest request) {
        User currentUser = getCurrentUser();

        ToDos todo = ToDos.builder()
                .user(currentUser)
                .taskName(request.getTaskName().trim())
                .isCompleted(false)
                .build();

        ToDos savedTodo = toDosRepository.save(todo);
        return toResponse(savedTodo);
    }

    @Override
    @Transactional
    public TodoResponse updateTodo(Long id, TodoRequest request) {
        User currentUser = getCurrentUser();
        ToDos todo = getOwnedTodo(id, currentUser);

        if (request.getTaskName() != null) {
            String trimmedTaskName = request.getTaskName().trim();
            if (trimmedTaskName.isEmpty()) {
                throw new IllegalArgumentException("Tên công việc không được để trống!");
            }
            todo.setTaskName(trimmedTaskName);
        }

        if (request.getIsCompleted() != null) {
            todo.setIsCompleted(request.getIsCompleted());
        }

        ToDos updatedTodo = toDosRepository.save(todo);
        return toResponse(updatedTodo);
    }

    @Override
    @Transactional
    public void deleteTodo(Long id) {
        User currentUser = getCurrentUser();
        ToDos todo = getOwnedTodo(id, currentUser);
        toDosRepository.delete(todo);
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Người dùng chưa được xác thực!");
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof User userPrincipal) {
            return userPrincipal;
        }

        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Không tìm thấy người dùng!"));
    }

    private ToDos getOwnedTodo(Long id, User currentUser) {
        ToDos todo = toDosRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Không tìm thấy công việc với id: " + id));

        if (!todo.getUser().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("Bạn không có quyền truy cập công việc này!");
        }

        return todo;
    }

    private TodoResponse toResponse(ToDos todo) {
        return TodoResponse.builder()
                .id(todo.getId())
                .taskName(todo.getTaskName())
                .isCompleted(todo.getIsCompleted())
                .createdAt(todo.getCreatedAt())
                .build();
    }
}
