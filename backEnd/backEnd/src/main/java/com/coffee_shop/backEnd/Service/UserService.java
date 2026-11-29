package com.coffee_shop.backEnd.Service;

import com.coffee_shop.backEnd.DTO.LoginRequest;
import com.coffee_shop.backEnd.DTO.SignUpRequest;
import com.coffee_shop.backEnd.DTO.UserResponse;

public interface UserService {
    UserResponse login(LoginRequest request);
    UserResponse signUp(SignUpRequest request);
}
