package com.coffee_shop.backEnd.DTO;

import jakarta.validation.constraints.NotEmpty;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SignUpRequest {
    @NotEmpty(message = "Tên tài khoảng không được để trống")
    String username;
    @NotEmpty(message = "Mật khẩu không được để trống")
    String password;
    @NotEmpty(message = "Nhân vật phải có tên")
    String displayName;
    String avatarId;
}
