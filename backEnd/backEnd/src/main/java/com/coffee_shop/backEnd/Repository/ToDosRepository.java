package com.coffee_shop.backEnd.Repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.coffee_shop.backEnd.Entity.ToDos;

@Repository
public interface ToDosRepository extends JpaRepository<ToDos, Long> {
    List<ToDos> findByUserIdOrderByCreatedAtDesc(Long userId);
}
