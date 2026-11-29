package com.coffee_shop.backEnd.Service;

import java.util.List;

import com.coffee_shop.backEnd.DTO.TodoRequest;
import com.coffee_shop.backEnd.DTO.TodoResponse;

public interface TodoService {
    List<TodoResponse> getTodos();

    TodoResponse createTodo(TodoRequest request);

    TodoResponse updateTodo(Long id, TodoRequest request);

    void deleteTodo(Long id);
}
