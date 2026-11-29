package com.coffee_shop.backEnd.Service.ImService;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.coffee_shop.backEnd.DTO.LoginRequest;
import com.coffee_shop.backEnd.DTO.SignUpRequest;
import com.coffee_shop.backEnd.DTO.UserResponse;
import com.coffee_shop.backEnd.Entity.User;
import com.coffee_shop.backEnd.Repository.UserRepository;
import com.coffee_shop.backEnd.Service.JwtService;
import com.coffee_shop.backEnd.Service.UserService;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@AllArgsConstructor
@FieldDefaults(makeFinal = true, level = AccessLevel.PRIVATE)
public class ImUserService implements UserService {

    UserRepository userRepository;
    PasswordEncoder passwordEncoder;

    JwtService jwtService; // Thêm dòng này

    @Override
    public UserResponse signUp(SignUpRequest request) {
        if (request.getUsername() == null || request.getUsername().trim().isEmpty()) {
            throw new IllegalArgumentException("Username không được để trống!");
        }
        if (request.getPassword() == null || request.getPassword().trim().isEmpty()) {
            throw new IllegalArgumentException("Mật khẩu không được để trống!");
        }
        if (request.getDisplayName() == null || request.getDisplayName().trim().isEmpty()) {
            throw new IllegalArgumentException("Tên hiển thị không được để trống!");
        }

        String username = request.getUsername().trim();
        if (userRepository.existsByUsername(username)) {
            throw new IllegalArgumentException("Tên đăng nhập đã tồn tại!");
        }

        String avatarId = (request.getAvatarId() != null && !request.getAvatarId().trim().isEmpty())
                ? request.getAvatarId().trim()
                : "avatar_1";

        User user = User.builder()
                .username(username)
                .password(passwordEncoder.encode(request.getPassword()))
                .displayName(request.getDisplayName().trim())
                .avatarId(avatarId)
                .build();

        User savedUser = userRepository.save(user);

        String token = jwtService.generateToken(savedUser.getUsername());
        return UserResponse.builder()
                .id(savedUser.getId())
                .username(savedUser.getUsername())
                .displayName(savedUser.getDisplayName())
                .avatarId(savedUser.getAvatarId())
                .token(token)
                .build();
    }

    @Override
    public UserResponse login(LoginRequest request) {

        if (request.getUsername() == null || request.getUsername().trim().isEmpty()) {
            throw new IllegalArgumentException("Username không được để trống!");
        }
        if (request.getPassword() == null || request.getPassword().trim().isEmpty()) {
            throw new IllegalArgumentException("Mật khẩu không được để trống!");
        }

        String username = request.getUsername().trim();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Tên đăng nhập hoặc mật khẩu không chính xác!"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Tên đăng nhập hoặc mật khẩu không chính xác!");
        }

        String token = jwtService.generateToken(user.getUsername());

        return UserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .displayName(user.getDisplayName())
                .avatarId(user.getAvatarId())
                .token(token)
                .build();
    }
}
