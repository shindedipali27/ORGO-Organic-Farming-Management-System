
package com.orgo.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.orgo.entity.User;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    User findByUsername(String username);

    User findByEmail(String email);

    java.util.List<User> findByRoleIgnoreCase(String role);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);
}
